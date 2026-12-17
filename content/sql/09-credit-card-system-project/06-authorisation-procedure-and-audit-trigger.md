---
title: "Card Authorisation Procedure and Audit Trigger"
order: 6
summary: "A stored procedure that approves or declines a purchase safely under concurrency, and a trigger that records every credit-limit change — in PostgreSQL, SQL Server and Oracle."
difficulty: advanced
minutes: 15
tags: ["project", "banking", "stored procedure", "trigger", "transactions", "locking"]
takeaways:
  - "Lock the card row (FOR UPDATE / UPDLOCK, HOLDLOCK) before reading the balance, or two swipes can spend the same limit."
  - "Record declined attempts too — they are evidence for fraud analysis and customer support."
  - "SQL Server triggers fire once per statement: always read the inserted and deleted tables as sets."
  - "Use a trigger for audit trails that must never be skipped; keep business decisions in procedures."
related: ["sql/advanced-sql/stored-procedures", "sql/advanced-sql/triggers", "sql/advanced-sql/transactions"]
---

## Part 1 — Authorising a purchase

When a card is swiped, the bank has a few hundred milliseconds to answer **approve or decline**. The rules in this project:

1. The amount must be positive.
2. The card must exist and be ACTIVE.
3. The available limit (credit limit − outstanding) must cover the amount.
4. Every attempt is recorded in `transactions`, with status APPROVED or DECLINED.

### The race condition

Rohan has ₹43,494 available. Two terminals send a ₹30,000 purchase at the same moment. Without locking:

| Time | Session A | Session B |
|---|---|---|
| t1 | reads available = 43,494 | |
| t2 | | reads available = 43,494 |
| t3 | 30,000 ≤ 43,494 → APPROVED, insert | |
| t4 | | 30,000 ≤ 43,494 → APPROVED, insert |
| Result | **₹60,000 approved on ₹43,494 available** | |

The fix is to **lock the card row first**. Session B then waits at its first step until A commits, and then reads the new balance and declines.

### The procedure

```sql db=postgres
-- Authorise a card purchase: lock the card, check status and available limit,
-- record the attempt as APPROVED or DECLINED. Needs PostgreSQL 14+ (OUT in procedures).
CREATE OR REPLACE PROCEDURE authorize_purchase(
    p_card_id   INT,
    p_amount    NUMERIC(12,2),
    p_merchant  VARCHAR(100),
    p_category  VARCHAR(20),
    p_channel   VARCHAR(10),
    p_city      VARCHAR(60),
    OUT p_status VARCHAR(10)
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_card_status VARCHAR(10);
    v_limit       NUMERIC(12,2);
    v_used        NUMERIC(12,2);
BEGIN
    IF p_amount IS NULL OR p_amount <= 0 THEN
        RAISE EXCEPTION 'Amount must be positive, got %', p_amount;
    END IF;

    -- FOR UPDATE: a second purchase on the same card waits here,
    -- so two swipes can never both spend the same available limit.
    SELECT card_status, credit_limit
    INTO   v_card_status, v_limit
    FROM   credit_cards
    WHERE  card_id = p_card_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Card % does not exist', p_card_id;
    END IF;

    SELECT outstanding INTO v_used FROM v_card_balance WHERE card_id = p_card_id;

    p_status := CASE WHEN v_card_status = 'ACTIVE'
                      AND v_limit - COALESCE(v_used, 0) >= p_amount
                     THEN 'APPROVED' ELSE 'DECLINED' END;

    INSERT INTO transactions (card_id, txn_ts, amount, txn_type, merchant_name,
                              merchant_category, channel, txn_city, txn_status)
    VALUES (p_card_id, CURRENT_TIMESTAMP, p_amount, 'PURCHASE', p_merchant,
            p_category, p_channel, p_city, p_status);
END;
$$;

-- Usage
CALL authorize_purchase(3, 12000, 'Reliance Digital', 'ELECTRONICS', 'POS', 'Pune', NULL);
CALL authorize_purchase(4, 500, 'Café Coffee Day', 'DINING', 'POS', 'Belagavi', NULL);  -- blocked card
```

```sql db=sqlserver
CREATE OR ALTER PROCEDURE dbo.authorize_purchase
    @card_id   INT,
    @amount    DECIMAL(12,2),
    @merchant  VARCHAR(100),
    @category  VARCHAR(20),
    @channel   VARCHAR(10),
    @city      VARCHAR(60),
    @status    VARCHAR(10) OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;                      -- any error rolls back the whole transaction

    IF @amount IS NULL OR @amount <= 0
        THROW 50001, 'Amount must be positive.', 1;

    DECLARE @card_status VARCHAR(10), @limit DECIMAL(12,2), @used DECIMAL(12,2);

    BEGIN TRANSACTION;

        -- UPDLOCK + HOLDLOCK: a second purchase on the same card waits here
        SELECT @card_status = card_status, @limit = credit_limit
        FROM   dbo.credit_cards WITH (UPDLOCK, HOLDLOCK)
        WHERE  card_id = @card_id;

        IF @@ROWCOUNT = 0
            THROW 50002, 'Card does not exist.', 1;

        SELECT @used = outstanding FROM dbo.v_card_balance WHERE card_id = @card_id;

        SET @status = CASE WHEN @card_status = 'ACTIVE'
                            AND @limit - ISNULL(@used, 0) >= @amount
                           THEN 'APPROVED' ELSE 'DECLINED' END;

        INSERT INTO dbo.transactions (card_id, txn_ts, amount, txn_type, merchant_name,
                                      merchant_category, channel, txn_city, txn_status)
        VALUES (@card_id, SYSDATETIME(), @amount, 'PURCHASE', @merchant,
                @category, @channel, @city, @status);

    COMMIT;
END;
GO

-- Usage
DECLARE @result VARCHAR(10);
EXEC dbo.authorize_purchase @card_id = 3, @amount = 12000, @merchant = 'Reliance Digital',
     @category = 'ELECTRONICS', @channel = 'POS', @city = 'Pune', @status = @result OUTPUT;
SELECT @result AS authorization_status;
```

```sql db=oracle
CREATE OR REPLACE PROCEDURE authorize_purchase (
    p_card_id   IN  NUMBER,
    p_amount    IN  NUMBER,
    p_merchant  IN  VARCHAR2,
    p_category  IN  VARCHAR2,
    p_channel   IN  VARCHAR2,
    p_city      IN  VARCHAR2,
    p_status    OUT VARCHAR2
)
AS
    v_card_status credit_cards.card_status%TYPE;
    v_limit       credit_cards.credit_limit%TYPE;
    v_used        NUMBER;
BEGIN
    IF p_amount IS NULL OR p_amount <= 0 THEN
        RAISE_APPLICATION_ERROR(-20001, 'Amount must be positive');
    END IF;

    -- FOR UPDATE: a second purchase on the same card waits here
    SELECT card_status, credit_limit
    INTO   v_card_status, v_limit
    FROM   credit_cards
    WHERE  card_id = p_card_id
    FOR UPDATE;                               -- raises NO_DATA_FOUND if the card is missing

    SELECT NVL(MAX(outstanding), 0) INTO v_used
    FROM   v_card_balance
    WHERE  card_id = p_card_id;

    p_status := CASE WHEN v_card_status = 'ACTIVE' AND v_limit - v_used >= p_amount
                     THEN 'APPROVED' ELSE 'DECLINED' END;

    INSERT INTO transactions (card_id, txn_ts, amount, txn_type, merchant_name,
                              merchant_category, channel, txn_city, txn_status)
    VALUES (p_card_id, SYSTIMESTAMP, p_amount, 'PURCHASE', p_merchant,
            p_category, p_channel, p_city, p_status);

    COMMIT;
EXCEPTION
    WHEN NO_DATA_FOUND THEN
        ROLLBACK;
        RAISE_APPLICATION_ERROR(-20002, 'Card ' || p_card_id || ' does not exist');
    WHEN OTHERS THEN
        ROLLBACK;
        RAISE;
END authorize_purchase;
/

-- Usage (SQL*Plus / SQL Developer)
VARIABLE v_status VARCHAR2(10)
EXEC authorize_purchase(3, 12000, 'Reliance Digital', 'ELECTRONICS', 'POS', 'Pune', :v_status);
PRINT v_status
```

Tested on PostgreSQL 16 with the sample data: the first call returns **APPROVED** (₹12,000 on Rohan's card, ₹43,494 available) and the second returns **DECLINED** because Sneha's card is BLOCKED. Both attempts are saved as new rows in transactions.

:::note Who commits?
PostgreSQL commits automatically when a CALL made outside a transaction finishes. The SQL Server version opens and commits its own transaction, and XACT_ABORT rolls it back on any error. The Oracle version commits at the end and rolls back in its exception handler. If the caller (for example a .NET service) manages the transaction itself, remove the COMMIT from the procedure.
:::

### The same decision as one SQL statement

SQLite has no stored procedures, but the core decision can be written as a single `INSERT … SELECT` with a CASE. Run it: the purchase is inserted as APPROVED or DECLINED, and the available limit drops by ₹12,000. Run it a few more times and watch the status flip to DECLINED once the limit runs out.

```sql runnable title="Try it — approve or decline in one statement" dataset=bank
-- Authorise a ₹12,000 purchase on card 3 in ONE set-based statement:
-- the row is inserted as APPROVED or DECLINED depending on card status and available limit.
INSERT INTO transactions (card_id, txn_ts, amount, txn_type, merchant_name,
                          merchant_category, channel, txn_city, txn_status)
SELECT b.card_id, '2026-12-16 11:30:00', 12000, 'PURCHASE', 'Reliance Digital',
       'ELECTRONICS', 'POS', 'Pune',
       CASE WHEN cc.card_status = 'ACTIVE' AND b.available_limit >= 12000
            THEN 'APPROVED' ELSE 'DECLINED' END
FROM   v_card_balance b
JOIN   credit_cards cc ON cc.card_id = b.card_id
WHERE  b.card_id = 3;

-- Check the result and the new available limit
SELECT t.txn_id, t.amount, t.txn_status, b.available_limit
FROM   transactions t
JOIN   v_card_balance b ON b.card_id = t.card_id
WHERE  t.txn_id = last_insert_rowid();
```

:::tip Experiment
Change `WHERE b.card_id = 3` to card 4 (blocked) or raise the amount to 50000, and run again.
:::

## Part 2 — Auditing credit-limit changes

Regulators and internal audit ask: *who changed this customer's limit, from what to what, and when?* An application can forget to write that log; a trigger cannot.

```sql db=postgres
CREATE TABLE card_limit_audit (
    audit_id   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    card_id    INT           NOT NULL,
    old_limit  NUMERIC(12,2) NOT NULL,
    new_limit  NUMERIC(12,2) NOT NULL,
    changed_by VARCHAR(128)  NOT NULL DEFAULT CURRENT_USER,
    changed_at TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE OR REPLACE FUNCTION fn_card_limit_audit()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    INSERT INTO card_limit_audit (card_id, old_limit, new_limit)
    VALUES (OLD.card_id, OLD.credit_limit, NEW.credit_limit);
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_card_limit_audit
AFTER UPDATE OF credit_limit ON credit_cards
FOR EACH ROW
WHEN (OLD.credit_limit IS DISTINCT FROM NEW.credit_limit)
EXECUTE FUNCTION fn_card_limit_audit();

UPDATE credit_cards SET credit_limit = 250000 WHERE card_id = 2;
UPDATE credit_cards SET credit_limit = 50000  WHERE card_id = 3;
UPDATE credit_cards SET credit_limit = 50000  WHERE card_id = 3;   -- no change: no audit row
SELECT card_id, old_limit, new_limit, changed_by FROM card_limit_audit ORDER BY audit_id;
```

```sql db=sqlserver
CREATE TABLE dbo.card_limit_audit (
    audit_id   BIGINT IDENTITY(1,1) PRIMARY KEY,
    card_id    INT           NOT NULL,
    old_limit  DECIMAL(12,2) NOT NULL,
    new_limit  DECIMAL(12,2) NOT NULL,
    changed_by SYSNAME       NOT NULL DEFAULT SUSER_SNAME(),
    changed_at DATETIME2(0)  NOT NULL DEFAULT SYSDATETIME()
);
GO

-- SQL Server triggers fire ONCE PER STATEMENT: read all changed rows from
-- the inserted / deleted pseudo-tables, never assume a single row.
CREATE OR ALTER TRIGGER dbo.trg_card_limit_audit
ON dbo.credit_cards
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    IF NOT UPDATE(credit_limit) RETURN;

    INSERT INTO dbo.card_limit_audit (card_id, old_limit, new_limit)
    SELECT d.card_id, d.credit_limit, i.credit_limit
    FROM   deleted  d
    JOIN   inserted i ON i.card_id = d.card_id
    WHERE  d.credit_limit <> i.credit_limit;
END;
GO
```

```sql db=oracle
CREATE TABLE card_limit_audit (
    audit_id   NUMBER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    card_id    NUMBER(10)    NOT NULL,
    old_limit  NUMBER(12,2)  NOT NULL,
    new_limit  NUMBER(12,2)  NOT NULL,
    changed_by VARCHAR2(128) DEFAULT USER         NOT NULL,
    changed_at TIMESTAMP     DEFAULT SYSTIMESTAMP NOT NULL
);

CREATE OR REPLACE TRIGGER trg_card_limit_audit
AFTER UPDATE OF credit_limit ON credit_cards
FOR EACH ROW
WHEN (OLD.credit_limit <> NEW.credit_limit)     -- no colon inside WHEN
BEGIN
    INSERT INTO card_limit_audit (card_id, old_limit, new_limit)
    VALUES (:OLD.card_id, :OLD.credit_limit, :NEW.credit_limit);
END;
/
```

:::output
| card_id | old_limit | new_limit | changed_by |
|---|---|---|---|
| 2 | 200000.00 | 250000.00 | postgres |
| 3 | 75000.00 | 50000.00 | postgres |
:::

The third UPDATE sets the same value again, so the `WHEN` condition skips it and no audit row is written.

### Try the trigger in SQLite

SQLite supports triggers with almost the same syntax as Oracle (but without the colon before OLD and NEW). The script creates the audit table and trigger, changes two limits, and shows the audit rows:

```sql runnable title="Try it — audit trigger on credit_limit" dataset=bank
-- Audit every credit-limit change with a trigger (SQLite syntax)
CREATE TABLE IF NOT EXISTS card_limit_audit (
  audit_id   INTEGER PRIMARY KEY,
  card_id    INTEGER NOT NULL,
  old_limit  NUMERIC NOT NULL,
  new_limit  NUMERIC NOT NULL,
  changed_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

DROP TRIGGER IF EXISTS trg_card_limit_audit;
CREATE TRIGGER trg_card_limit_audit
AFTER UPDATE OF credit_limit ON credit_cards
WHEN OLD.credit_limit <> NEW.credit_limit
BEGIN
  INSERT INTO card_limit_audit (card_id, old_limit, new_limit)
  VALUES (OLD.card_id, OLD.credit_limit, NEW.credit_limit);
END;

-- Priya gets a limit increase; Rohan's limit is cut after missed payments
UPDATE credit_cards SET credit_limit = 250000 WHERE card_id = 2;
UPDATE credit_cards SET credit_limit = 50000  WHERE card_id = 3;

SELECT card_id, old_limit, new_limit,
       new_limit - old_limit AS change
FROM   card_limit_audit
ORDER  BY audit_id;
```

## Interview questions

:::qa What is the difference between FOR UPDATE and a normal SELECT inside a transaction?
A normal SELECT under READ COMMITTED takes no lasting lock, so another session can read and change the same row before you commit. SELECT … FOR UPDATE (Oracle, PostgreSQL) or WITH (UPDLOCK, HOLDLOCK) (SQL Server) locks the selected rows until your transaction ends, so a second session trying to lock the same card waits. That makes "check the balance, then insert" safe.
:::

:::qa Why does the SQL Server trigger join inserted and deleted instead of using variables?
A SQL Server trigger fires once per statement, not once per row. If someone runs UPDATE credit_cards SET credit_limit = credit_limit * 1.1 WHERE card_variant = 'GOLD', the trigger fires once with many rows in inserted and deleted. Assigning a column to a variable would audit only one of them.
:::

:::qa Why save declined attempts in the transactions table?
Declines are evidence. A burst of declined attempts is a strong fraud signal, support staff need to tell a customer why the card failed, and disputes and regulators may ask for the full authorisation history.
:::

:::qa Would you put the approval logic in a trigger instead?
No. A trigger runs silently on every insert, is hard to test and to see in the call flow, and cannot easily return a decision to the caller. Approval is a business operation with inputs and an output, which is what a procedure (or application code) is for. Triggers suit rules that must always happen regardless of who changes the data, such as audit logs.
:::
