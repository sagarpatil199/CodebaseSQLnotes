---
title: "Common Table Expressions (CTE)"
order: 2
summary: "Readable step-by-step queries with WITH, and recursive CTEs for hierarchies."
difficulty: advanced
minutes: 3
tags: ["cte", "recursive"]
takeaways:
  - "A CTE exists only for the statement that follows it."
  - "A CTE is not a cache — it may be re-run each time it is referenced."
  - "Recursive CTEs walk hierarchies and generate series."
---
A CTE is a named, temporary result defined with WITH and used by the query that follows. It makes long queries readable, step by step.

```sql
WITH dept_avg AS (
    SELECT department, AVG(salary) AS avg_salary
    FROM   employees
    GROUP  BY department
)
SELECT e.name, e.department, e.salary, d.avg_salary
FROM   employees e
JOIN   dept_avg  d ON d.department = e.department
WHERE  e.salary > d.avg_salary;
```

- Several CTEs are separated by commas: WITH a AS (...), b AS (...) SELECT ...
- A CTE exists only for the single statement that follows it.
- A CTE is not a stored result or cache. SQL Server re-runs a CTE every time it is referenced; PostgreSQL 12+ may inline it (use AS MATERIALIZED to compute it once); Oracle decides automatically.
- In SQL Server the statement before WITH must end with a semicolon.

## Recursive CTE

A recursive CTE refers to itself. It is used for hierarchies (employee → manager) and for generating series (dates, numbers).

```sql runnable title="Try it — organisation chart with a recursive CTE"
WITH RECURSIVE team (emp_id, name, manager_id, lvl) AS (
    SELECT emp_id, name, manager_id, 1 FROM emp WHERE manager_id IS NULL
    UNION ALL
    SELECT e.emp_id, e.name, e.manager_id, t.lvl + 1
    FROM   emp e JOIN team t ON e.manager_id = t.emp_id
)
SELECT * FROM team ORDER BY lvl, name;
```

```sql
-- Organisation chart: every employee with their level under the CEO
-- PostgreSQL needs WITH RECURSIVE; SQL Server and Oracle use WITH
WITH RECURSIVE org (emp_id, name, manager_id, lvl) AS (
    SELECT emp_id, name, manager_id, 1
    FROM   employees
    WHERE  manager_id IS NULL                 -- anchor: the top of the tree
    UNION ALL
    SELECT e.emp_id, e.name, e.manager_id, o.lvl + 1
    FROM   employees e
    JOIN   org o ON e.manager_id = o.emp_id   -- recursive step
)
SELECT * FROM org ORDER BY lvl, name;
```

- Oracle requires the column list after the CTE name; Oracle also has its own CONNECT BY syntax.
- SQL Server stops after 100 recursion levels by default; change with OPTION (MAXRECURSION n) (0 = no limit).
