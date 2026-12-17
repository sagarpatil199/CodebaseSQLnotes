---
title: "Statements, Dues and Missed Payments"
order: 4
summary: "Collections-team queries: what is due this week, each card's payment behaviour, and customers with three missed payments in a row (gaps and islands)."
difficulty: advanced
minutes: 12
tags: ["project", "banking", "window functions", "gaps and islands", "conditional aggregation"]
takeaways:
  - "Days until due: julianday difference in SQLite, DATE − DATE in PostgreSQL and Oracle, DATEDIFF in SQL Server."
  - "Conditional aggregation (SUM(CASE WHEN … THEN 1 ELSE 0 END)) turns rows into a one-line summary per card."
  - "Gaps and islands: row_number over all rows minus row_number over the filtered rows is constant inside a consecutive run."
  - "LAG and LEAD compare a row with the one before or after it without a self-join."
related: ["sql/advanced-sql/window-functions", "sql/top-sql-interview-questions-24-years-experience/classic-query-questions"]
---

## How a billing cycle works

Each card has a **billing day** (for example the 12th). On that day the statement is generated: `closing_balance` is the total due and `minimum_due` is usually 5% of it (at least ₹200). The customer then has the card's `grace_days` (20 here) until the `due_date`.

- Pay the **full amount** by the due date → no interest (PAID_FULL).
- Pay at least the **minimum** → no late fee, but interest is charged on the rest (MIN_PAID).
- Pay **less than the minimum** or **nothing** → late fee and interest (UNDERPAID / MISSED).

## 1. What is due, and how many days are left?

```sql runnable title="Try it — statements awaiting payment" dataset=bank
-- Statements waiting for payment, as of 16 Dec 2026
SELECT c.full_name, '•••• ' || cc.card_last4 AS card,
       s.cycle_end AS statement_date, s.due_date,
       s.closing_balance AS total_due, s.minimum_due,
       CAST(julianday(s.due_date) - julianday('2026-12-16') AS INTEGER) AS days_left
FROM   billing_statements s
JOIN   credit_cards cc ON cc.card_id = s.card_id
JOIN   customers    c  ON c.customer_id = cc.customer_id
WHERE  s.statement_status = 'DUE'
ORDER  BY s.due_date;
```

The "days left" calculation is written differently in each database:

```sql db=postgres
SELECT card_id, due_date, closing_balance, minimum_due,
       due_date - DATE '2026-12-16' AS days_left      -- DATE − DATE = whole days
FROM   billing_statements
WHERE  statement_status = 'DUE'
ORDER  BY due_date;
```

```sql db=sqlserver
SELECT card_id, due_date, closing_balance, minimum_due,
       DATEDIFF(DAY, '2026-12-16', due_date) AS days_left
FROM   dbo.billing_statements
WHERE  statement_status = 'DUE'
ORDER  BY due_date;
```

```sql db=oracle
SELECT card_id, due_date, closing_balance, minimum_due,
       due_date - DATE '2026-12-16' AS days_left      -- DATE − DATE = days (may be fractional)
FROM   billing_statements
WHERE  statement_status = 'DUE'
ORDER  BY due_date;
```

:::tip In production
Replace the fixed date with `CURRENT_DATE` (PostgreSQL, Oracle), `CAST(GETDATE() AS DATE)` (SQL Server) or `date('now')` (SQLite). This project fixes "today" at 16 Dec 2026 so the results stay the same for everyone.
:::

## 2. Payment behaviour per card

One summary row per card: how many cycles ended in each status, and the total interest and fees paid. This is **conditional aggregation**.

```sql runnable title="Try it — payment behaviour" dataset=bank
-- Payment behaviour per card (conditional aggregation)
SELECT cc.card_id, c.full_name,
       SUM(s.statement_status = 'PAID_FULL') AS paid_full,
       SUM(s.statement_status = 'MIN_PAID')  AS min_paid,
       SUM(s.statement_status = 'UNDERPAID') AS underpaid,
       SUM(s.statement_status = 'MISSED')    AS missed,
       ROUND(SUM(COALESCE(s.interest_charged, 0) + COALESCE(s.fees_charged, 0)), 2) AS interest_and_fees
FROM   billing_statements s
JOIN   credit_cards cc ON cc.card_id = s.card_id
JOIN   customers    c  ON c.customer_id = cc.customer_id
GROUP  BY cc.card_id, c.full_name
ORDER  BY missed DESC, interest_and_fees DESC;
```

:::output
| card_id | full_name | paid_full | min_paid | underpaid | missed | interest_and_fees |
|---|---|---|---|---|---|---|
| 3 | Rohan Kulkarni | 0 | 1 | 0 | 4 | 3076.98 |
| 2 | Priya Nair | 2 | 3 | 0 | 0 | 773.22 |
| 8 | Vikram Joshi | 5 | 0 | 1 | 0 | 432.41 |
| 7 | Kavya Reddy | 0 | 1 | 0 | 0 | 59.15 |
| 1 | Aarav Mehta | 6 | 0 | 0 | 0 | 0 |
| 4 | Sneha Patil | 5 | 0 | 0 | 0 | 0 |
| 5 | Imran Shaikh | 5 | 0 | 0 | 0 | 0 |
| 6 | Imran Shaikh | 5 | 0 | 0 | 0 | 0 |
:::

:::warning Portable syntax
`SUM(statement_status = 'MISSED')` works in SQLite and MySQL because a comparison returns 1 or 0. In PostgreSQL, SQL Server and Oracle write `SUM(CASE WHEN statement_status = 'MISSED' THEN 1 ELSE 0 END)`, or `COUNT(*) FILTER (WHERE statement_status = 'MISSED')` in PostgreSQL.
:::

## 3. Three missed payments in a row (gaps and islands)

Rohan has 4 missed payments, but the collections policy is about **consecutive** misses. Looking at his history first, with LAG and LEAD:

```sql runnable title="Try it — Rohan's history with LAG / LEAD" dataset=bank
-- Rohan's payment history, with the previous and next outcome on each row
SELECT cycle_end, due_date, minimum_due, amount_paid, statement_status,
       LAG(statement_status)  OVER (ORDER BY cycle_end) AS previous_status,
       LEAD(statement_status) OVER (ORDER BY cycle_end) AS next_status
FROM   billing_statements
WHERE  card_id = 3
  AND  statement_status IN ('PAID_FULL','MIN_PAID','UNDERPAID','MISSED')
ORDER  BY cycle_end;
```

His statements go MISSED → MIN_PAID → MISSED → MISSED → MISSED. Counting only misses would say 4; the real streak is 3.

**The trick:** number all closed statements per card (`rn_all`), then number only the missed ones. Inside a consecutive run, both counters go up by 1 each row, so `rn_all − rn_missed` stays the same. That constant is the "island" ID.

| cycle_end | status | rn_all | rn_missed | island_id |
|---|---|---|---|---|
| 2026-07-20 | MISSED | 1 | 1 | 0 |
| 2026-08-20 | MIN_PAID | 2 | — | — |
| 2026-09-20 | MISSED | 3 | 2 | 1 |
| 2026-10-20 | MISSED | 4 | 3 | 1 |
| 2026-11-20 | MISSED | 5 | 4 | 1 |

```sql runnable title="Try it — 3+ consecutive missed payments" dataset=bank
-- Cards with 3 or more missed payments IN A ROW (gaps and islands)
WITH closed AS (
  SELECT card_id, cycle_end, statement_status,
         ROW_NUMBER() OVER (PARTITION BY card_id ORDER BY cycle_end) AS rn_all
  FROM   billing_statements
  WHERE  statement_status IN ('PAID_FULL','MIN_PAID','UNDERPAID','MISSED')
),
missed AS (
  SELECT card_id, cycle_end,
         rn_all - ROW_NUMBER() OVER (PARTITION BY card_id ORDER BY cycle_end) AS island_id
  FROM   closed
  WHERE  statement_status = 'MISSED'
)
SELECT c.full_name, m.card_id,
       MIN(m.cycle_end) AS streak_from,
       MAX(m.cycle_end) AS streak_to,
       COUNT(*)         AS missed_in_a_row
FROM   missed m
JOIN   credit_cards cc ON cc.card_id = m.card_id
JOIN   customers    c  ON c.customer_id = cc.customer_id
GROUP  BY c.full_name, m.card_id, m.island_id
HAVING COUNT(*) >= 3;
```

:::output
| full_name | card_id | streak_from | streak_to | missed_in_a_row |
|---|---|---|---|---|
| Rohan Kulkarni | 3 | 2026-09-20 | 2026-11-20 | 3 |
:::

This query uses only standard window functions, so it runs unchanged on PostgreSQL, SQL Server and Oracle. (Oracle needs no `AS` before table aliases, and does not accept it there; the query above uses none.)

## Interview questions

:::qa Explain the gaps and islands technique.
Number every row in order (rn_all), then number only the rows that meet the condition (rn_filtered). For rows in an unbroken run, both numbers increase together, so rn_all − rn_filtered is constant within the run and changes when a gap appears. GROUP BY that difference to get one row per run with MIN, MAX and COUNT.
:::

:::qa How is the minimum due usually calculated on an Indian credit card?
Typically 5% of the total amount due with a floor (₹200 in this project), plus any EMI instalments and overlimit amount. The exact rule is in the card's terms; in a database it belongs in a function or the statement job, not repeated in reports.
:::

:::qa A report counts 4 missed payments for Rohan and collections says 3. Who is right?
Both, for different questions. Total misses over the period is 4. The consecutive-miss policy looks for unbroken runs, and his longest run is 3 because a minimum payment in August broke the sequence. Always confirm whether the business rule means total or consecutive.
:::
