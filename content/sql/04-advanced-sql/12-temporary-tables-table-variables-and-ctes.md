---
title: "Temporary Tables, Table Variables and CTEs"
order: 12
summary: "Temp tables vs table variables vs CTEs — the classic SQL Server interview comparison."
difficulty: advanced
minutes: 3
tags: ["temp table", "table variable"]
takeaways:
  - "Temp tables have statistics and indexes — best for large intermediate results."
  - "Table variables suit small sets and are not affected by ROLLBACK."
  - "CTEs are for readability and recursion, not storage."
---
All three hold an intermediate result while you work, but they behave differently. "Temp table vs table variable vs CTE" is one of the most common SQL Server interview questions in Indian service companies.

```sql db=sqlserver
-- local temp table (visible to this session only, dropped when the session ends)
CREATE TABLE #it_staff (emp_id INT PRIMARY KEY, name VARCHAR(50), salary DECIMAL(10,2));
INSERT INTO #it_staff SELECT emp_id, name, salary FROM dbo.employees WHERE department = 'IT';
CREATE INDEX ix_it_staff_salary ON #it_staff (salary);       -- temp tables can be indexed
SELECT * FROM #it_staff WHERE salary > 55000;
DROP TABLE #it_staff;

-- SQL Server: table variable (scope = the batch / procedure)
DECLARE @it_staff TABLE (emp_id INT PRIMARY KEY, name VARCHAR(50), salary DECIMAL(10,2));
INSERT INTO @it_staff SELECT emp_id, name, salary FROM dbo.employees WHERE department = 'IT';
SELECT * FROM @it_staff;

-- PostgreSQL: temporary table (dropped at end of session, or at commit with ON COMMIT DROP)
CREATE TEMP TABLE it_staff AS
SELECT emp_id, name, salary FROM employees WHERE department = 'IT';

-- Oracle: global temporary table (definition is permanent, data is private to each session)
CREATE GLOBAL TEMPORARY TABLE it_staff (
    emp_id NUMBER, name VARCHAR2(50), salary NUMBER(10,2)
) ON COMMIT PRESERVE ROWS;          -- or ON COMMIT DELETE ROWS
-- Oracle 18c+: CREATE PRIVATE TEMPORARY TABLE ora$ptt_it_staff ... (definition also temporary)
```

:::output
| | Temp table (#t) | Table variable (@t) | CTE (WITH) |
|---|---|---|---|
| Stored in | tempdb | tempdb | Not stored — part of one query |
| Scope | Session (## = global, all sessions) | Batch / procedure | The single statement that follows |
| Indexes | Yes, any | Only via PRIMARY KEY / UNIQUE (and inline INDEX from 2014) | No |
| Statistics | Yes — good plans for large data | Very limited (2019+ improved estimates) | Uses the base tables' statistics |
| Affected by ROLLBACK | Yes | No — data stays after a rollback | Not applicable |
| Best for | Large intermediate results reused several times | Small sets (a few hundred rows), function parameters | Readability, recursion, one-time use |
:::
