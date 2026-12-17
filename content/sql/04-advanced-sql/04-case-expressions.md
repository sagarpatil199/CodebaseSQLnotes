---
title: "CASE Expressions"
order: 4
summary: "If/else logic in SQL and conditional aggregation (pivot)."
difficulty: intermediate
minutes: 3
tags: ["case", "pivot"]
takeaways:
  - "The first TRUE condition wins."
  - "Without ELSE, unmatched rows get NULL."
  - "SUM(CASE WHEN ... THEN 1 ELSE 0 END) turns rows into columns."
---
CASE returns a value based on conditions (the SQL version of if / else).

```sql
-- Searched CASE
SELECT name, salary,
       CASE
           WHEN salary >= 58000 THEN 'High'
           WHEN salary >= 48000 THEN 'Medium'
           ELSE 'Low'
       END AS salary_band
FROM   employees;

-- Simple CASE
SELECT name,
       CASE department
           WHEN 'IT' THEN 'Technology'
           WHEN 'HR' THEN 'People'
           ELSE 'Other'
       END AS dept_group
FROM   employees;
```

- Conditions are checked top to bottom; the first TRUE one wins.
- Without ELSE, unmatched rows get NULL.
- All THEN values should have the same data type.
- CASE can be used in SELECT, WHERE, ORDER BY, GROUP BY and inside aggregates.

## Conditional aggregation (pivot)

```sql
SELECT department,
       COUNT(*)                                          AS total,
       SUM(CASE WHEN salary >= 50000 THEN 1 ELSE 0 END)   AS earning_50k_plus,
       SUM(CASE WHEN hire_date >= DATE '2024-01-01'
                THEN 1 ELSE 0 END)                       AS hired_since_2024
FROM   employees
GROUP  BY department;
```

```sql runnable title="Try it — male and female count per department"
SELECT department,
       SUM(CASE WHEN gender = 'M' THEN 1 ELSE 0 END) AS male,
       SUM(CASE WHEN gender = 'F' THEN 1 ELSE 0 END) AS female
FROM   emp
GROUP  BY department
ORDER  BY department;
```

This portable pattern turns rows into columns. SQL Server and Oracle also offer a PIVOT operator; PostgreSQL also offers COUNT(*) FILTER (WHERE ...).
