---
title: "Subqueries"
order: 1
summary: "Scalar, multi-row, correlated and derived-table subqueries, and EXISTS."
difficulty: advanced
minutes: 3
tags: ["subquery", "exists", "correlated"]
takeaways:
  - "A scalar subquery must return one row and one column."
  - "Correlated subqueries refer to the outer row."
  - "Use NOT EXISTS rather than NOT IN when NULLs are possible."
---
A subquery is a query inside another query.

```sql runnable title="Try it — earns more than the department average"
SELECT e.name, e.department, e.salary
FROM   emp e
WHERE  e.salary > (SELECT AVG(x.salary)
                   FROM   emp x
                   WHERE  x.department = e.department);
```

| Type | Returns | Example |
|---|---|---|
| Scalar | One value (one row, one column) | Salary compared with the overall average |
| Multi-row | A list of values | Used with IN, EXISTS, ANY, ALL |
| Correlated | Refers to a column of the outer query; logically runs once per outer row | Salary compared with the employee's own department average |
| Derived table / inline view | A table, used in FROM | Pre-aggregated data to join |

```sql
-- Scalar subquery in WHERE
SELECT name, salary
FROM   employees
WHERE  salary > (SELECT AVG(salary) FROM employees);

-- Scalar subquery in SELECT
SELECT name, salary,
       salary - (SELECT AVG(salary) FROM employees) AS diff_from_avg
FROM   employees;

-- Correlated subquery: earns more than the average of their own department
SELECT e.name, e.department, e.salary
FROM   employees e
WHERE  e.salary > (SELECT AVG(x.salary)
                   FROM   employees x
                   WHERE  x.department = e.department);

-- Derived table in FROM (an alias is required in PostgreSQL and SQL Server)
SELECT d.department, d.avg_salary
FROM   (SELECT department, AVG(salary) AS avg_salary
        FROM   employees
        GROUP  BY department) d
WHERE  d.avg_salary > 50000;

-- EXISTS: customers with at least one order (each customer once, no duplicates)
SELECT c.name
FROM   customers c
WHERE  EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id);
```

- A scalar subquery that returns more than one row raises an error; one that returns no rows gives NULL.
- IN vs EXISTS: both work for "has a match". Use NOT EXISTS rather than NOT IN when the subquery column can be NULL.
- The optimizer often turns subqueries into joins, so choose the form that is easiest to read.
