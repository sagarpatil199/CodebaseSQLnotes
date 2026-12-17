---
title: "Triggers"
order: 8
summary: "BEFORE, AFTER and INSTEAD OF triggers for auditing and validation, with 12 interview questions."
difficulty: advanced
minutes: 8
tags: ["trigger", "audit"]
takeaways:
  - "Triggers run automatically inside the same transaction."
  - "SQL Server triggers fire once per statement — always handle many rows."
  - "Prefer constraints when a constraint can express the rule."
  - "Oracle row triggers cannot query their own table (mutating table)."
---
A **trigger** is code that runs **automatically** when an event happens on a table — INSERT, UPDATE or DELETE (and in some databases DDL or logon events). Nobody calls it directly.

**Common uses**

- Audit trail: record who changed what and when.
- Complex validation that a CHECK constraint cannot express.
- Keeping derived or denormalized data in sync (for example an account balance).
- Blocking forbidden changes (for example deleting a closed account).

## Trigger types

| Type | Meaning |
|---|---|
| BEFORE | Runs before the change — can validate or modify the new values (PostgreSQL, Oracle; not SQL Server) |
| AFTER | Runs after the change succeeds — used for auditing and follow-up actions |
| INSTEAD OF | Replaces the change — mainly used to make complex views updatable |
| Row-level (FOR EACH ROW) | Runs once per affected row (PostgreSQL, Oracle) |
| Statement-level | Runs once per statement, however many rows changed (SQL Server triggers are always statement-level) |
| DDL / logon triggers | Fire on CREATE / ALTER / DROP or on login (SQL Server, Oracle; PostgreSQL uses event triggers) |

## Old and new values

| | PostgreSQL | SQL Server | Oracle |
|---|---|---|---|
| Value before the change | OLD.column | deleted table | :OLD.column |
| Value after the change | NEW.column | inserted table | :NEW.column |
| INSERT | only NEW | only inserted | only :NEW |
| DELETE | only OLD | only deleted | only :OLD |

## Example 1 — Audit every salary change

Audit table (same idea in all three databases):

```sql
CREATE TABLE salary_audit (
    audit_id    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,  -- SQL Server: BIGINT IDENTITY(1,1)
    emp_id      INT           NOT NULL,
    old_salary  DECIMAL(10,2),
    new_salary  DECIMAL(10,2),
    changed_by  VARCHAR(128)  NOT NULL,
    changed_at  TIMESTAMP     NOT NULL                            -- SQL Server: DATETIME2
);
```

```sql db=postgres
-- a trigger function + the trigger
CREATE OR REPLACE FUNCTION trg_salary_audit()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    INSERT INTO salary_audit (emp_id, old_salary, new_salary, changed_by, changed_at)
    VALUES (OLD.emp_id, OLD.salary, NEW.salary, CURRENT_USER, CURRENT_TIMESTAMP);
    RETURN NEW;
END;
$$;

CREATE TRIGGER salary_audit_trg
AFTER UPDATE OF salary ON employees
FOR EACH ROW
WHEN (OLD.salary IS DISTINCT FROM NEW.salary)      -- only when the value really changed
EXECUTE FUNCTION trg_salary_audit();

CALL give_raise('IT', 10);
SELECT emp_id, old_salary, new_salary FROM salary_audit;
-- 1 | 52000.00 | 57200.00
-- 3 | 60000.00 | 66000.00
```

```sql db=sqlserver
-- one execution per statement — always join inserted and deleted
CREATE OR ALTER TRIGGER dbo.trg_salary_audit
ON dbo.employees
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    IF NOT UPDATE(salary) RETURN;

    INSERT INTO dbo.salary_audit (emp_id, old_salary, new_salary, changed_by, changed_at)
    SELECT d.emp_id, d.salary, i.salary, SUSER_SNAME(), SYSDATETIME()
    FROM   inserted i
    JOIN   deleted  d ON d.emp_id = i.emp_id
    WHERE  i.salary <> d.salary
       OR (i.salary IS NULL AND d.salary IS NOT NULL)
       OR (i.salary IS NOT NULL AND d.salary IS NULL);
END;
```

```sql db=oracle
-- row-level trigger
CREATE OR REPLACE TRIGGER trg_salary_audit
AFTER UPDATE OF salary ON employees
FOR EACH ROW
BEGIN
    IF :OLD.salary <> :NEW.salary
       OR (:OLD.salary IS NULL AND :NEW.salary IS NOT NULL)
       OR (:OLD.salary IS NOT NULL AND :NEW.salary IS NULL) THEN
        INSERT INTO salary_audit (emp_id, old_salary, new_salary, changed_by, changed_at)
        VALUES (:OLD.emp_id, :OLD.salary, :NEW.salary, USER, SYSTIMESTAMP);
    END IF;
END;
/
```

:::warning
SQL Server triggers fire once per statement. Never write SELECT @id = emp_id FROM inserted — an UPDATE of 100 rows would audit only one of them. Always treat inserted and deleted as tables.
:::

## Example 2 — BEFORE trigger: clean data before it is saved

Store emails trimmed and in lower case, whatever the application sends.

```sql db=postgres
CREATE OR REPLACE FUNCTION trg_lower_email()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.email := LOWER(TRIM(NEW.email));
    RETURN NEW;                       -- returning NULL here would cancel the row
END;
$$;

CREATE TRIGGER lower_email_trg
BEFORE INSERT OR UPDATE OF email ON employees
FOR EACH ROW
EXECUTE FUNCTION trg_lower_email();

UPDATE employees SET email = '  Priya@X.COM ' WHERE emp_id = 2;   -- stored as priya@x.com
```

```sql db=oracle
CREATE OR REPLACE TRIGGER trg_lower_email
BEFORE INSERT OR UPDATE OF email ON employees
FOR EACH ROW
BEGIN
    :NEW.email := LOWER(TRIM(:NEW.email));
END;
/
```

SQL Server has no BEFORE triggers: use an AFTER trigger that updates the inserted rows, an INSTEAD OF trigger, or (better) clean the value in the procedure that inserts it.

## Example 3 — Block a forbidden change

```sql db=sqlserver
-- do not allow deleting employees from the Finance department
CREATE OR ALTER TRIGGER dbo.trg_block_finance_delete
ON dbo.employees
AFTER DELETE
AS
BEGIN
    IF EXISTS (SELECT 1 FROM deleted WHERE department = 'Finance')
    BEGIN
        ROLLBACK;
        THROW 50002, 'Finance employees cannot be deleted', 1;
    END;
END;
```

## Managing triggers

| Task | PostgreSQL | SQL Server | Oracle |
|---|---|---|---|
| Disable | ALTER TABLE employees DISABLE TRIGGER salary_audit_trg; | DISABLE TRIGGER dbo.trg_salary_audit ON dbo.employees; | ALTER TRIGGER trg_salary_audit DISABLE; |
| Enable | ALTER TABLE employees ENABLE TRIGGER salary_audit_trg; | ENABLE TRIGGER dbo.trg_salary_audit ON dbo.employees; | ALTER TRIGGER trg_salary_audit ENABLE; |
| Drop | DROP TRIGGER salary_audit_trg ON employees; | DROP TRIGGER dbo.trg_salary_audit; | DROP TRIGGER trg_salary_audit; |

## Trigger best practices and pitfalls

- Keep triggers short and fast — they run inside the same transaction and slow down every INSERT, UPDATE or DELETE on the table.
- Triggers are "hidden" logic: developers may not know they exist. Document them, and prefer constraints (CHECK, FOREIGN KEY) when a constraint can do the job.
- If a trigger fails, the whole statement is rolled back.
- Avoid triggers that change other tables with their own triggers (cascading or recursive triggers become hard to debug).
- Oracle: a row-level trigger cannot query or change the same table it is defined on ("mutating table" error ORA-04091). Use a compound trigger or move the logic.
- TRUNCATE does not fire DELETE triggers; bulk-load options in SQL Server (BULK INSERT, bcp) skip triggers unless FIRE_TRIGGERS is specified.

## Interview questions — stored procedures, functions and triggers

:::qa Q1. What is the difference between a stored procedure and a function?

A function always returns a value or a table and can be used inside SELECT, WHERE or JOIN; it cannot manage transactions and (in SQL Server) cannot modify data. A procedure is called with EXEC/CALL, can modify data, manage transactions, return OUT parameters and result sets, and has full error handling.
:::

:::qa Q2. What are the advantages of stored procedures?

Reusable business logic, security (grant EXECUTE instead of table access), protection from SQL injection through parameters, less network traffic and cached execution plans.
:::

:::qa Q3. Can a stored procedure return multiple values?

Yes — through several OUTPUT / OUT parameters, or by returning one or more result sets (a SELECT in SQL Server, SYS_REFCURSOR in Oracle).
:::

:::qa Q4. Why should you not prefix SQL Server procedure names with sp_?

SQL Server first looks for sp_ procedures in the master database, which adds overhead and can call a system procedure with the same name by mistake.
:::

:::qa Q5. What is SET NOCOUNT ON and why use it?

It stops SQL Server sending "n rows affected" messages after every statement, reducing network traffic and avoiding problems in client libraries that read those messages as results.
:::

:::qa Q6. Why can scalar functions make a query slow?

They run once per row, hide their cost from the optimizer, and when applied to a column in WHERE they prevent index use. Prefer inline table-valued functions or put the logic directly in the query.
:::

:::qa Q7. What is a trigger? Name the types.

Code that runs automatically on INSERT, UPDATE or DELETE (and DDL or logon events). Types: BEFORE, AFTER and INSTEAD OF; row-level and statement-level; DDL and logon triggers.
:::

:::qa Q8. What are the inserted and deleted tables in SQL Server?

Temporary tables available inside a trigger. inserted holds the new rows (INSERT, UPDATE); deleted holds the old rows (DELETE, UPDATE). An UPDATE has both. The PostgreSQL / Oracle equivalents are NEW / :NEW and OLD / :OLD.
:::

:::qa Q9. What is the common mistake when writing a SQL Server trigger?

Assuming one row: SELECT @id = emp_id FROM inserted only handles one row. SQL Server triggers fire once per statement, so the code must be set-based and handle any number of rows.
:::

:::qa Q10. What is the mutating table error in Oracle?

ORA-04091: a row-level trigger tries to read or modify the table that fired it. Fix it with a compound trigger, a statement-level trigger, or by moving the logic into a procedure.
:::

:::qa Q11. Trigger or constraint — which should you prefer?

A constraint (CHECK, FOREIGN KEY, UNIQUE, NOT NULL) whenever it can express the rule: it is declarative, faster and visible in the table definition. Use triggers only for rules a constraint cannot handle, such as auditing or cross-table logic.
:::

:::qa Q12. Write a procedure that transfers money between two accounts safely.

Validate the amount, start a transaction, debit one account and credit the other, commit; on any error roll back and re-raise the error (see the transfer_funds example). Mention SET XACT_ABORT ON in SQL Server, and in a real system check the balance and lock the rows (UPDLOCK or SELECT ... FOR UPDATE) to prevent concurrent overdrafts.
:::
