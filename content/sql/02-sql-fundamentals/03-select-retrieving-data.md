---
title: "SELECT — Retrieving Data"
order: 3
summary: "SELECT, aliases, DISTINCT, WHERE, ORDER BY and TOP / LIMIT / FETCH pagination."
difficulty: beginner
minutes: 5
tags: ["select", "order by", "pagination"]
takeaways:
  - "Avoid SELECT * in application code."
  - "Aliases work in ORDER BY but not in WHERE."
  - "A table has no guaranteed order — always use ORDER BY with TOP/LIMIT/FETCH."
  - "Use keyset pagination for deep pages on large tables."
---
SELECT reads data; it never changes it.

```sql
SELECT * FROM employees;                    -- all columns
SELECT name, salary FROM employees;         -- specific columns
```

:::warning
Avoid SELECT * in application code: it returns unused data, breaks when columns are added or reordered, and prevents the database from answering the query from a smaller index.
:::

## Column aliases

An alias is a temporary name for a column or expression in the result. It does not change the table.

```sql
SELECT name AS employee_name,
       salary * 12 AS annual_salary
FROM   employees;
```

- AS is optional (salary * 12 annual_salary) but recommended for readability.
- Calculated columns should always get an alias; otherwise SQL Server shows "(No column name)" and other databases show a generated name.
- Aliases with spaces: "Annual Salary" (PostgreSQL, Oracle, and SQL Server) or [Annual Salary] (SQL Server only). Better: annual_salary.

Where can an alias be used?

| Clause | PostgreSQL | SQL Server | Oracle |
|---|---|---|---|
| WHERE | No | No | No |
| GROUP BY | Yes | No | No (yes from 23ai) |
| ORDER BY | Yes | Yes | Yes |

An alias cannot be used in WHERE because WHERE is processed before SELECT. Repeat the expression instead:

```sql
SELECT salary * 12 AS annual_salary
FROM   employees
WHERE  salary * 12 > 600000;
```

## Table aliases

```sql
SELECT e.name, e.salary
FROM   employees AS e;   -- Oracle: FROM employees e (no AS for table aliases)
```

## DISTINCT

DISTINCT removes duplicate rows from the result (the table itself is not changed).

```sql
SELECT DISTINCT department FROM employees;              -- IT, HR, Finance, NULL
SELECT DISTINCT department, name FROM employees;       -- unique combinations
SELECT COUNT(DISTINCT department) FROM employees;       -- 3 (COUNT ignores NULL)
```

- DISTINCT comes immediately after SELECT and applies to the whole row, not to one column.
- All NULLs are treated as one value by DISTINCT.
- DISTINCT needs a sort or hash, so it costs time on large results.
- Do not use DISTINCT to hide duplicate rows caused by a wrong JOIN — fix the join.

DISTINCT vs GROUP BY: SELECT DISTINCT department and SELECT department ... GROUP BY department return the same rows. Use DISTINCT to remove duplicates; use GROUP BY when you also need aggregates (COUNT, SUM…).

## WHERE

WHERE filters rows. Only rows for which the condition is TRUE are returned (FALSE and UNKNOWN rows are removed).

```sql
SELECT * FROM employees WHERE department = 'IT';
```

## ORDER BY

ORDER BY sorts the result; it does not change how data is stored.

```sql runnable title="Try it — sort and alias"
SELECT name, department, salary * 12 AS annual_salary
FROM   employees
ORDER  BY annual_salary DESC;
```

```sql
SELECT * FROM employees ORDER BY salary;                         -- ascending (default)
SELECT * FROM employees ORDER BY salary DESC;                    -- highest first
SELECT * FROM employees ORDER BY department ASC, salary DESC;   -- two levels
SELECT name, salary * 12 AS annual FROM employees ORDER BY annual DESC;  -- alias allowed
```

- Numbers sort numerically, text alphabetically (according to the collation), dates chronologically.
- Where NULLs appear: PostgreSQL and Oracle put NULLs last in ascending order; SQL Server puts them first. PostgreSQL and Oracle support NULLS FIRST / NULLS LAST.
- ORDER BY 2 (sort by column position) works but is hard to read — use column names.
- A table has no guaranteed order. Without ORDER BY, rows may come back in any order.

## Limiting rows: TOP / LIMIT / FETCH

| Database | First 5 rows | Rows 11–15 (pagination) |
|---|---|---|
| PostgreSQL | ORDER BY salary DESC LIMIT 5 | ORDER BY salary DESC LIMIT 5 OFFSET 10 |
| SQL Server | SELECT TOP (5) ... ORDER BY salary DESC | ORDER BY salary DESC OFFSET 10 ROWS FETCH NEXT 5 ROWS ONLY |
| Oracle 12c+ | ORDER BY salary DESC FETCH FIRST 5 ROWS ONLY | ORDER BY salary DESC OFFSET 10 ROWS FETCH NEXT 5 ROWS ONLY |

The ANSI form OFFSET ... FETCH works in all three databases (in PostgreSQL as well).

```sql
-- Top 2 highest-paid IT employees
-- SQL Server
SELECT TOP (2) * FROM employees WHERE department = 'IT' ORDER BY salary DESC;
-- PostgreSQL
SELECT * FROM employees WHERE department = 'IT' ORDER BY salary DESC LIMIT 2;
-- Oracle
SELECT * FROM employees WHERE department = 'IT' ORDER BY salary DESC
FETCH FIRST 2 ROWS ONLY;

-- Include ties (everyone with the same salary as the last row)
-- SQL Server
SELECT TOP (2) WITH TIES * FROM employees ORDER BY salary DESC;
-- PostgreSQL 13+ and Oracle
SELECT * FROM employees ORDER BY salary DESC FETCH FIRST 2 ROWS WITH TIES;
```

- Always use ORDER BY with TOP / LIMIT / FETCH; otherwise "the first 5" is random.
- In old Oracle code, WHERE ROWNUM <= 5 is applied before ORDER BY, so it picks 5 arbitrary rows and then sorts them. Use FETCH FIRST, or put the ORDER BY in a subquery and apply ROWNUM outside it.
- Clause order: SELECT … FROM … WHERE … GROUP BY … HAVING … ORDER BY … LIMIT/OFFSET/FETCH.
- OFFSET pagination gets slow for deep pages (page 10,000 must read and skip all earlier rows). For large tables use keyset pagination: remember the last value of the previous page and continue with WHERE sort_column < last_value ORDER BY sort_column DESC.
