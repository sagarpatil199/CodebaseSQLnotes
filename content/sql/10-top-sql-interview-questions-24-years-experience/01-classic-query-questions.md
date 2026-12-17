---
title: "Classic Query Questions"
order: 1
summary: "17 classic interview queries — Nth highest salary, duplicates, hierarchies — with real results."
difficulty: intermediate
minutes: 6
tags: ["interview", "nth highest salary", "duplicates"]
takeaways:
  - "Use DENSE_RANK for Nth highest so ties share a position."
  - "Delete duplicates with ROW_NUMBER() OVER (PARTITION BY ...)."
  - "COUNT(child_column) shows 0 for empty groups after a LEFT JOIN."
---
## Q1. Find the second highest salary (and the Nth highest)

The most-asked SQL question in India. Know at least three methods and explain ties (Aarav and Sneha both earn 90000).

```sql runnable title="Try it — change 2 to any N"
SELECT DISTINCT salary
FROM  (SELECT salary,
              DENSE_RANK() OVER (ORDER BY salary DESC) AS dr
       FROM   emp) x
WHERE  dr = 2;
```

```sql
-- Method 1: DENSE_RANK — best answer; change 2 to N for the Nth highest
SELECT DISTINCT salary
FROM  (SELECT salary,
              DENSE_RANK() OVER (ORDER BY salary DESC) AS dr
       FROM   emp) x
WHERE  dr = 2;                                   -- 95000

-- Method 2: subquery with MAX (only for the 2nd highest)
SELECT MAX(salary)
FROM   emp
WHERE  salary < (SELECT MAX(salary) FROM emp);   -- 95000

-- Method 3: OFFSET / FETCH on distinct salaries
SELECT DISTINCT salary
FROM   emp
ORDER  BY salary DESC
OFFSET 1 ROWS FETCH NEXT 1 ROWS ONLY;           -- 95000 (SQL Server/Oracle: same syntax)

-- Method 4: correlated subquery (works on very old databases)
SELECT DISTINCT e1.salary
FROM   emp e1
WHERE  2 - 1 = (SELECT COUNT(DISTINCT e2.salary)
                FROM   emp e2
                WHERE  e2.salary > e1.salary);   -- 95000
```

Follow-ups: use DENSE_RANK (not RANK or ROW_NUMBER) so duplicate salaries do not skip or split a position; if no Nth salary exists the query returns no rows (wrap in MAX(...) to return NULL instead).

## Q2. Highest-paid employee in each department

```sql
SELECT department, name, salary
FROM  (SELECT e.*,
              DENSE_RANK() OVER (PARTITION BY department ORDER BY salary DESC) AS rnk
       FROM   emp e) x
WHERE  rnk = 1
ORDER  BY department;
```

:::output
| department | name | salary |
|---|---|---|
| Finance | Imran | 95000 |
| HR | Priya | 60000 |
| IT | Sneha | 90000 |
| IT | Aarav | 90000 |
| Management | Ravi | 150000 |
:::

Both IT employees are returned because of the tie. With ROW_NUMBER only one would be returned (arbitrarily). For the second highest per department use rnk = 2 (Kavya, Neha, Rohan).

## Q3. Find and delete duplicate rows (keep one)

```sql
-- customers: (1 Amit amit@x.com), (2 Amit amit@x.com), (3 Riya riya@x.com),
--            (4 Amit amit@x.com), (5 Riya riya@x.com), (6 Karan karan@x.com)

-- Find duplicates
SELECT email, COUNT(*) AS cnt
FROM   cust
GROUP  BY email
HAVING COUNT(*) > 1;                  -- amit@x.com 3, riya@x.com 2

-- Delete duplicates, keep the lowest id (PostgreSQL / Oracle / SQL Server)
WITH d AS (
    SELECT id, ROW_NUMBER() OVER (PARTITION BY email ORDER BY id) AS rn
    FROM   cust
)
DELETE FROM cust
WHERE  id IN (SELECT id FROM d WHERE rn > 1);          -- 3 rows deleted; 1, 3, 6 remain

-- SQL Server shortcut: delete directly through the CTE
WITH d AS (SELECT ROW_NUMBER() OVER (PARTITION BY email ORDER BY id) AS rn FROM cust)
DELETE FROM d WHERE rn > 1;

-- Oracle alternative without a key: use ROWID
DELETE FROM cust a
WHERE  a.ROWID > (SELECT MIN(b.ROWID) FROM cust b WHERE b.email = a.email);
```

Afterwards add a UNIQUE constraint on email so duplicates cannot come back.

## Q4. Employees who earn more than their manager

```sql
SELECT e.name, e.salary, m.name AS manager, m.salary AS manager_salary
FROM   emp e
JOIN   emp m ON m.emp_id = e.manager_id
WHERE  e.salary > m.salary;            -- Imran (95000) > Kavya (70000)
```

## Q5. Employees earning more than their department's average

```sql
SELECT name, department, salary
FROM   emp e
WHERE  salary > (SELECT AVG(salary) FROM emp x WHERE x.department = e.department)
ORDER  BY department;                  -- Imran, Priya, Aarav, Sneha
```

The same with a window function (reads the table once):

```sql
SELECT name, department, salary
FROM  (SELECT e.*, AVG(salary) OVER (PARTITION BY department) AS dept_avg FROM emp e) x
WHERE  salary > dept_avg;
```

## Q6. Number of employees in every department, including empty ones

```sql
SELECT d.dept_name, COUNT(e.emp_id) AS headcount
FROM   dept d
LEFT JOIN emp e ON e.department = d.dept_name
GROUP  BY d.dept_name
ORDER  BY headcount DESC;              -- Legal shows 0
```

COUNT(e.emp_id) (not COUNT(*)) is what makes Legal show 0 instead of 1.

## Q7. Managers and how many people report to them

```sql
SELECT m.name AS manager, COUNT(e.emp_id) AS direct_reports
FROM   emp m
JOIN   emp e ON e.manager_id = m.emp_id
GROUP  BY m.name
ORDER  BY direct_reports DESC;         -- Ravi 3, Aarav 2, Priya 1, Kavya 1
```

## Q8. Swap M and F in the gender column with one UPDATE

```sql
UPDATE emp
SET    gender = CASE gender WHEN 'M' THEN 'F' WHEN 'F' THEN 'M' END;
```

A single statement sees the old values for every row, so no temporary value is needed.

## Q9. Employees who joined in the last 6 months

```sql db=postgres
SELECT name, hire_date FROM emp WHERE hire_date >= CURRENT_DATE - INTERVAL '6 months';
-- SQL Server
SELECT name, hire_date FROM emp WHERE hire_date >= DATEADD(MONTH, -6, CAST(GETDATE() AS DATE));
-- Oracle
SELECT name, hire_date FROM emp WHERE hire_date >= ADD_MONTHS(TRUNC(SYSDATE), -6);
```

(On 16-Dec-2026 this returns Imran and Neha.)

## Q10. Show odd-numbered (or even) rows

```sql
SELECT *
FROM  (SELECT e.*, ROW_NUMBER() OVER (ORDER BY emp_id) AS rn FROM emp e) x
WHERE  rn % 2 = 1;                     -- Oracle: MOD(rn, 2) = 1
```

Use ROW_NUMBER rather than emp_id, because ids can have gaps.

## Q11. Last 3 records (by id)

```sql db=postgres
SELECT * FROM (SELECT * FROM emp ORDER BY emp_id DESC LIMIT 3) t ORDER BY emp_id;
-- SQL Server
SELECT * FROM (SELECT TOP (3) * FROM emp ORDER BY emp_id DESC) t ORDER BY emp_id;
-- Oracle 12c+
SELECT * FROM (SELECT * FROM emp ORDER BY emp_id DESC FETCH FIRST 3 ROWS ONLY) ORDER BY emp_id;
```

## Q12. Running total of salary in joining order

```sql
SELECT name, hire_date, salary,
       SUM(salary) OVER (ORDER BY hire_date
                         ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_total
FROM   emp;                            -- last row: 685000
```

## Q13. Count male and female employees per department in one row (pivot)

```sql
SELECT department,
       SUM(CASE WHEN gender = 'M' THEN 1 ELSE 0 END) AS male,
       SUM(CASE WHEN gender = 'F' THEN 1 ELSE 0 END) AS female
FROM   emp
GROUP  BY department
ORDER  BY department;
```

:::output
| department | male | female |
|---|---|---|
| Finance | 1 | 1 |
| HR | 0 | 2 |
| IT | 2 | 1 |
| Management | 1 | 0 |
:::

## Q14. Names starting with a vowel

```sql
SELECT name FROM emp
WHERE  UPPER(SUBSTRING(name, 1, 1)) IN ('A', 'E', 'I', 'O', 'U');   -- Oracle: SUBSTR
-- Aarav, Imran
```

## Q15. Full organisation hierarchy under a manager

```sql
-- Everyone who reports to Ravi directly or indirectly (PostgreSQL: WITH RECURSIVE)
WITH RECURSIVE team AS (
    SELECT emp_id, name, manager_id, 1 AS lvl FROM emp WHERE emp_id = 1
    UNION ALL
    SELECT e.emp_id, e.name, e.manager_id, t.lvl + 1
    FROM   emp e JOIN team t ON e.manager_id = t.emp_id
)
SELECT * FROM team ORDER BY lvl, name;
```

## Q16. Consecutive days / gaps and islands

"Find users who logged in on 3 or more consecutive days": subtract ROW_NUMBER() (in days) from the login date — consecutive dates give the same result, so GROUP BY that value and keep groups with COUNT(*) >= 3.

```sql
WITH d AS (
    SELECT user_id, login_date,
           login_date - CAST(ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY login_date) AS INT) AS grp
    FROM  (SELECT DISTINCT user_id, login_date FROM logins) x
)
SELECT user_id, MIN(login_date) AS streak_start, COUNT(*) AS days
FROM   d
GROUP  BY user_id, grp
HAVING COUNT(*) >= 3;
-- SQL Server: DATEADD(DAY, -ROW_NUMBER() OVER (...), login_date)
```

## Q17. Month-over-month growth

```sql
SELECT month, revenue,
       LAG(revenue) OVER (ORDER BY month) AS prev_revenue,
       ROUND(100.0 * (revenue - LAG(revenue) OVER (ORDER BY month))
             / NULLIF(LAG(revenue) OVER (ORDER BY month), 0), 1) AS growth_pct
FROM   monthly_revenue;
```
