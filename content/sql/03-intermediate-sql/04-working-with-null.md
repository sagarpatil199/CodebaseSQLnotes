---
title: "Working with NULL"
order: 4
summary: "IS NULL, three-valued logic, the NOT IN trap, COALESCE and NULLIF."
difficulty: intermediate
minutes: 4
tags: ["null", "coalesce", "nullif"]
takeaways:
  - "Never compare with = NULL — use IS NULL."
  - "WHERE keeps only TRUE rows; UNKNOWN is dropped."
  - "NOT IN with a NULL in the list returns no rows."
  - "COALESCE is the portable way to replace NULLs."
---
NULL means missing or unknown. It is not 0 and not an empty string (except in Oracle, where '' is stored as NULL).

## IS NULL / IS NOT NULL

```sql
SELECT * FROM orders WHERE amount IS NULL;
SELECT * FROM orders WHERE amount IS NOT NULL;
SELECT COUNT(*) AS missing_amounts FROM orders WHERE amount IS NULL;
```

Never write amount = NULL or amount <> NULL — the result is UNKNOWN for every row, so nothing is returned.

## Three-valued logic

| AND | TRUE | FALSE | UNKNOWN |
|---|---|---|---|
| TRUE | TRUE | FALSE | UNKNOWN |
| FALSE | FALSE | FALSE | FALSE |
| UNKNOWN | UNKNOWN | FALSE | UNKNOWN |

```diagram
{"name": "null-logic", "props": {}}
```

| OR | TRUE | FALSE | UNKNOWN |
|---|---|---|---|
| TRUE | TRUE | TRUE | TRUE |
| FALSE | TRUE | FALSE | UNKNOWN |
| UNKNOWN | TRUE | UNKNOWN | UNKNOWN |

NOT UNKNOWN = UNKNOWN. WHERE keeps only TRUE rows.

## The NOT IN trap

```sql
-- Customers who never ordered. If orders.customer_id contains even one NULL,
-- this returns NO rows: x NOT IN (1, 2, NULL) means x<>1 AND x<>2 AND x<>NULL → UNKNOWN.
SELECT * FROM customers
WHERE  customer_id NOT IN (SELECT customer_id FROM orders);

-- Safe version
SELECT * FROM customers c
WHERE  NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id);
```

## COALESCE

COALESCE returns the first non-NULL value in its list.

```sql runnable title="Try it — COALESCE fills the missing department"
SELECT name, COALESCE(department, 'Unassigned') AS department
FROM   employees;
```

```sql
SELECT order_id, COALESCE(amount, 0) AS amount_filled FROM orders;

SELECT customer_id,
       COALESCE(first_name, middle_name, last_name, 'Unknown') AS name_to_use
FROM   customers;
```

- Takes two or more arguments; all must have compatible data types (COALESCE(amount, 'N/A') fails because a number and text are mixed — convert the number to text first).
- Does not change the stored data; it only changes the output.
- Oracle needs FROM dual for a SELECT without a table: SELECT COALESCE(NULL, NULL, 'Default') FROM dual; (not needed from 23ai).

Database-specific alternatives:

| Function | Database | Note |
|---|---|---|
| ISNULL(a, b) | SQL Server | Two arguments only; the result takes the data type of a, so a longer b can be cut off |
| NVL(a, b) | Oracle | Two arguments only; evaluates both arguments |
| NVL2(a, x, y) | Oracle | x if a is not NULL, otherwise y |

Prefer COALESCE: it is standard SQL and works everywhere.

## NULLIF

NULLIF(a, b) returns NULL if a = b; otherwise it returns a.

```sql
SELECT NULLIF(10, 10) AS r1,    -- NULL
       NULLIF(5, 10)  AS r2;    -- 5        (Oracle: add FROM dual)

-- Avoid division by zero: the result is NULL instead of an error
SELECT order_id, amount / NULLIF(quantity, 0) AS price_per_unit
FROM   orders;

-- Treat 0 as "no value", so AVG ignores it
SELECT AVG(NULLIF(amount, 0)) FROM orders;
```

:::warning
Integer division: if both columns are INT, PostgreSQL and SQL Server return a whole number (5 / 2 = 2). Oracle returns 2.5. Multiply by 1.0 or use DECIMAL columns: amount * 1.0 / NULLIF(quantity, 0).
:::

## NULL summary

| Situation | Behaviour |
|---|---|
| col = NULL | Always UNKNOWN — use IS NULL |
| Arithmetic with NULL | 5 + NULL = NULL |
| Text concatenation | 'a' || NULL = NULL (PostgreSQL); 'a' + NULL = NULL (SQL Server); 'a' || NULL = 'a' (Oracle); CONCAT ignores NULL in all three |
| Aggregates | Ignore NULL, except COUNT(*) |
| GROUP BY, DISTINCT, UNION | All NULLs are treated as one value |
| ORDER BY | NULLs last in ascending order (PostgreSQL, Oracle); first (SQL Server) |
