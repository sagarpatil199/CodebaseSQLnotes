---
title: "Aggregation"
order: 3
summary: "COUNT, SUM, AVG, MIN, MAX with GROUP BY and HAVING."
difficulty: intermediate
minutes: 3
tags: ["group by", "having", "aggregate"]
takeaways:
  - "Aggregates ignore NULLs, except COUNT(*)."
  - "Every selected column must be grouped or aggregated."
  - "WHERE filters rows before grouping; HAVING filters groups after."
  - "AVG of an INT column truncates in SQL Server."
---
Aggregate functions compute one value from many rows.

| Function | Returns | NULL handling |
|---|---|---|
| COUNT(*) | Number of rows | Counts every row |
| COUNT(column) | Number of non-NULL values | Ignores NULL |
| COUNT(DISTINCT column) | Number of different non-NULL values | Ignores NULL |
| SUM(column) | Total | Ignores NULL; returns NULL if every value is NULL |
| AVG(column) | Average of non-NULL values | Ignores NULL (NULLs are not counted as 0) |
| MIN / MAX(column) | Smallest / largest value | Ignores NULL; also works on text and dates |

Example table (orders):

| order_id | customer | product | amount |
|---|---|---|---|
| 101 | Alice | Laptop | 1000 |
| 102 | Bob | Phone | 500 |
| 103 | Alice | Mouse | NULL |

```sql
SELECT COUNT(*)      AS total_orders,     -- 3
       COUNT(amount) AS priced_orders,    -- 2
       SUM(amount)   AS total_sales,      -- 1500
       AVG(amount)   AS avg_sale,         -- 750  = (1000 + 500) / 2
       MIN(amount)   AS min_sale,         -- 500
       MAX(amount)   AS max_sale          -- 1000
FROM   orders;
```

:::warning
Average of an INT column: SQL Server returns an INT (AVG of 1 and 2 = 1). PostgreSQL and Oracle return a decimal (1.5). In SQL Server use AVG(amount * 1.0) or AVG(CAST(amount AS DECIMAL(12,2))).
:::

To treat NULL as 0 in an average: AVG(COALESCE(amount, 0)).

## GROUP BY

GROUP BY puts rows with the same value(s) into groups, and aggregate functions are then calculated per group.

```diagram
{"name": "group-by", "props": {}}
```

```sql
SELECT customer, SUM(amount) AS total_amount, COUNT(*) AS order_count
FROM   orders
GROUP  BY customer;
```

:::output
| customer | total_amount | order_count |
|---|---|---|
| Alice | 1000 | 2 |
| Bob | 500 | 1 |
:::

- Every column in SELECT must either be in GROUP BY or be inside an aggregate function.
- Grouping by several columns creates one group per unique combination: GROUP BY customer, product.
- All NULLs form one group.

## HAVING

HAVING filters groups after aggregation; WHERE filters rows before aggregation.

```sql runnable title="Try it — department totals with HAVING"
SELECT department, COUNT(*) AS headcount, AVG(salary) AS avg_salary
FROM   emp
GROUP  BY department
HAVING COUNT(*) >= 2
ORDER  BY avg_salary DESC;
```

```sql
SELECT customer, SUM(amount) AS total_amount
FROM   orders
WHERE  amount IS NOT NULL          -- row filter (optional here, SUM already ignores NULL)
GROUP  BY customer
HAVING SUM(amount) > 500;          -- group filter
```

:::output
| | WHERE | HAVING |
|---|---|---|
| Filters | Individual rows | Groups |
| Runs | Before GROUP BY | After GROUP BY |
| Aggregate functions allowed | No | Yes |
:::

```sql
-- Wrong: aggregates are not allowed in WHERE
SELECT department, AVG(salary) FROM employees WHERE AVG(salary) > 50000 GROUP BY department;

-- Correct
SELECT department, AVG(salary) AS avg_salary
FROM   employees
GROUP  BY department
HAVING AVG(salary) > 50000;
```

HAVING is normally used with GROUP BY, but it is also allowed without it — the whole table is then treated as one group: SELECT COUNT(*) FROM orders HAVING COUNT(*) > 100;

Put conditions that do not need aggregates in WHERE, not HAVING — rows are removed earlier and the query is faster.
