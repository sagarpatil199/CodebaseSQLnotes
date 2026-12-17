---
title: "Joins"
order: 1
summary: "Every join type with interactive diagrams, real results, common pitfalls and 12 interview questions."
difficulty: intermediate
minutes: 13
tags: ["joins", "inner join", "left join", "self join"]
takeaways:
  - "INNER keeps matches; LEFT keeps every left row; FULL keeps everything."
  - "In an outer join, filter the optional table in ON, not WHERE."
  - "One-to-many joins multiply rows — aggregate child tables before joining."
  - "Prefer NOT EXISTS over NOT IN for \"no match\" queries."
---
A **JOIN** combines rows from two or more tables using a related column — usually a foreign key that points to a primary key. Normalization splits data into several tables to avoid duplication (see Module 5, Data Modeling); joins bring it back together.

```diagram
{"name": "join-visualizer", "props": {}}
```

| Join | Returns |
|---|---|
| INNER JOIN | Only rows that match in both tables |
| LEFT (OUTER) JOIN | All rows of the left table + matching rows of the right table (NULL where no match) |
| RIGHT (OUTER) JOIN | All rows of the right table + matching rows of the left table |
| FULL (OUTER) JOIN | All rows of both tables, matched where possible |
| LEFT / RIGHT ANTI JOIN | Rows of one table that have no match in the other |
| CROSS JOIN | Every row of the left table combined with every row of the right table |
| SELF JOIN | A table joined to itself |

:::tip
How to read the diagrams: the left circle is **customers**, the right circle is **orders**, and the **shaded area is what the join returns**. John (3) has no order; order 103 belongs to customer 4, who does not exist.
:::

## INNER JOIN — only matching rows

```diagram
{"name": "join-venn", "props": {"type": "inner"}}
```

```sql
SELECT c.name, o.product
FROM   customers c
INNER JOIN orders o ON o.customer_id = c.customer_id;
```

:::output
| name | product |
|---|---|
| Alice | Laptop |
| Bob | Phone |
:::

- John is missing (no order). Order 103 is missing (no customer).
- INNER is optional: JOIN alone means INNER JOIN.
- One-to-many: a customer with two orders appears twice — once per order.
- In PostgreSQL, SQL Server and Oracle a JOIN without ON is a syntax error. An accidental Cartesian product comes from the old comma style (FROM customers, orders with no WHERE). Always use explicit JOIN ... ON.

**INNER JOIN with three tables** — each join needs its own ON condition, and a row survives only if it matches in every table:

```sql
SELECT c.name, o.order_id, p.product_name
FROM   customers c
JOIN   orders    o ON o.customer_id = c.customer_id
JOIN   products  p ON p.product_id  = o.product_id;
```

## LEFT JOIN — all rows from the left table

```diagram
{"name": "join-venn", "props": {"type": "left"}}
```

```sql
SELECT c.name, o.product
FROM   customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id;
```

:::output
| name | product |
|---|---|
| Alice | Laptop |
| Bob | Phone |
| John | NULL |
:::

John is kept; the order columns are NULL because there is no matching order.

**Filtering the right table of a LEFT JOIN — put the condition in ON.** Goal: all customers, plus their Laptop order if they have one.

```sql
-- Wrong: WHERE removes the NULL rows, so it behaves like an INNER JOIN
SELECT c.name, o.product
FROM   customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
WHERE  o.product = 'Laptop';          -- only Alice

-- Correct: right-table filter inside ON
SELECT c.name, o.product
FROM   customers c
LEFT JOIN orders o
       ON  o.customer_id = c.customer_id
       AND o.product = 'Laptop';      -- Alice Laptop, Bob NULL, John NULL
```

Adding OR o.product IS NULL to the WHERE does not fix it either: Bob has an order (a Phone), so his row is not NULL and he disappears.

:::tip
Rule: in an outer join, a filter on the optional (right) table belongs in ON; a filter on the preserved (left) table belongs in WHERE.
:::

**LEFT JOIN with three tables:** only the first (left-most) table is guaranteed to keep all its rows. If the middle table has no match, the third table's columns are NULL too. Do not follow a LEFT JOIN with an INNER JOIN on the optional table — that removes the rows the LEFT JOIN kept.

## RIGHT JOIN — all rows from the right table

```diagram
{"name": "join-venn", "props": {"type": "right"}}
```

```sql
SELECT c.name, o.order_id, o.product
FROM   customers c
RIGHT JOIN orders o ON o.customer_id = c.customer_id;
```

:::output
| name | order_id | product |
|---|---|---|
| Alice | 101 | Laptop |
| Bob | 102 | Phone |
| NULL | 103 | Tablet |
:::

A RIGHT JOIN B is the same as B LEFT JOIN A. Most teams write only LEFT JOINs because they are easier to read. In a chain of RIGHT JOINs only the last (right-most) table keeps all its rows; a WHERE condition on the left table turns it into an inner join.

## FULL OUTER JOIN — all rows from both tables

```diagram
{"name": "join-venn", "props": {"type": "full"}}
```

```sql
SELECT c.name, o.order_id, o.product
FROM   customers c
FULL JOIN orders o ON o.customer_id = c.customer_id;
```

:::output
| name | order_id | product |
|---|---|---|
| Alice | 101 | Laptop |
| Bob | 102 | Phone |
| John | NULL | NULL |
| NULL | 103 | Tablet |
:::

Supported by PostgreSQL, SQL Server and Oracle. MySQL does not support it; it is emulated with LEFT JOIN, UNION ALL, and a RIGHT JOIN that keeps only unmatched rows. Useful for reconciliation: comparing two data sources and finding rows that exist on only one side.

## LEFT ANTI JOIN — left rows with no match

```diagram
{"name": "join-venn", "props": {"type": "left-anti"}}
```

```sql
SELECT c.name
FROM   customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
WHERE  o.order_id IS NULL;                -- John

-- Same result, clearer and NULL-safe:
SELECT c.name
FROM   customers c
WHERE  NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id);
```

## RIGHT ANTI JOIN — right rows with no match

```diagram
{"name": "join-venn", "props": {"type": "right-anti"}}
```

```sql
SELECT o.order_id, o.product
FROM   customers c
RIGHT JOIN orders o ON o.customer_id = c.customer_id
WHERE  c.customer_id IS NULL;             -- 103 Tablet
```

This finds "orphan" orders — a useful data-quality check.

## CROSS JOIN — every combination

```diagram
{"name": "join-venn", "props": {"type": "cross"}}
```

```sql
SELECT c.name, o.product
FROM   customers c
CROSS JOIN orders o;
```

- If the left table has m rows and the right table n rows, the result has **m × n** rows (here 3 × 3 = 9).
- No ON clause.
- Used to generate combinations: every customer × every month for a report, schedules, test data. Be careful with large tables.

## SELF JOIN — a table joined to itself

| emp_id | name | manager_id |
|---|---|---|
| 1 | Ravi | NULL |
| 2 | Aarav | 1 |
| 3 | Priya | 1 |
| 4 | Rohan | 2 |

```sql
SELECT e.name AS employee, m.name AS manager
FROM   employees e
LEFT JOIN employees m ON m.emp_id = e.manager_id;
```

:::output
| employee | manager |
|---|---|
| Ravi | NULL |
| Aarav | Ravi |
| Priya | Ravi |
| Rohan | Aarav |
:::

The aliases e (employee copy) and m (manager copy) let the same table play two roles.

## Summary of join types

| Join | Returns | Unmatched left rows | Unmatched right rows |
|---|---|---|---|
| INNER | Only matches | Removed | Removed |
| LEFT | All left + matches | Kept (NULLs on right) | Removed |
| RIGHT | All right + matches | Removed | Kept (NULLs on left) |
| FULL | Everything | Kept | Kept |
| LEFT ANTI | Left rows without a match | Only these | Removed |
| CROSS | Every combination (m × n) | Not applicable | Not applicable |
| SELF | Table joined to itself | Depends on join type used | Depends on join type used |

## Join pitfalls

**Row multiplication (fan-out).** If a customer has 2 orders and 3 payments, joining customers to both orders and payments produces 2 × 3 = 6 rows, so SUM(order amount) is counted 3 times and SUM(payment amount) 2 times. Aggregate each child table first, then join:

```sql runnable title="Try it — change LEFT to INNER and compare"
SELECT c.name, o.product, o.amount
FROM   customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
ORDER  BY c.customer_id;
```

```sql
WITH o AS (SELECT customer_id, SUM(amount) AS order_total
           FROM orders GROUP BY customer_id),
     p AS (SELECT customer_id, SUM(amount) AS payment_total
           FROM payments GROUP BY customer_id)
SELECT c.name, o.order_total, p.payment_total
FROM   customers c
LEFT JOIN o ON o.customer_id = c.customer_id
LEFT JOIN p ON p.customer_id = c.customer_id;
```

**NOT IN with a NULL returns nothing.** If orders.customer_id contains a NULL, WHERE customer_id NOT IN (SELECT customer_id FROM orders) returns zero rows. Use NOT EXISTS (see Working with NULL).

## Making joins fast

- Index foreign-key and join columns — no database does this automatically.
- Join on columns of the same data type (a type mismatch causes implicit conversion and can prevent index use).
- Filter early and select only the columns you need.
- Check the execution plan: look for full scans and the join method used (nested loop, hash join, merge join).

## Interview questions — joins

:::qa Q1. What is the difference between INNER JOIN and LEFT JOIN?

INNER JOIN returns only rows that match in both tables. LEFT JOIN returns every row of the left table, with NULLs in the right-table columns where there is no match.
:::

:::qa Q2. How do you find customers who never placed an order?

Use LEFT JOIN orders ... WHERE o.order_id IS NULL, or (preferred) NOT EXISTS. Avoid NOT IN, because a single NULL in the subquery makes it return no rows.
:::

:::qa Q3. Why did my LEFT JOIN behave like an INNER JOIN?

A WHERE condition on the right table removed the NULL rows. Move that condition into the ON clause.
:::

:::qa Q4. Table A has 5 rows and table B has 4. How many rows can each join return?

CROSS JOIN: exactly 20. INNER JOIN: 0 to 20 (duplicate keys multiply rows). LEFT JOIN: at least 5, up to 20. FULL JOIN: at least 5 and at most 20 (with no matches at all, 5 + 4 = 9).
:::

:::qa Q5. What is a self join? Give a real example.

A table joined to itself using two aliases. Examples: employee and manager, two transactions on the same card within two hours, comparing a row with the previous month's row.
:::

:::qa Q6. Is there a difference between putting a condition in ON or in WHERE?

For INNER JOIN the result is the same. For OUTER JOIN it is different: a condition on the optional table in WHERE removes the unmatched rows. Best practice: join conditions in ON, row filters in WHERE.
:::

:::qa Q7. How do you emulate a FULL JOIN in MySQL?

LEFT JOIN, then UNION ALL, then a RIGHT JOIN that keeps only rows where the left key IS NULL. Plain UNION would also remove genuine duplicate rows.
:::

:::qa Q8. What is the difference between JOIN and UNION?

JOIN combines columns side by side using a matching condition. UNION stacks the rows of two queries vertically; both queries must have the same number of columns with compatible data types.
:::

:::qa Q9. My SUM doubled after adding a join. Why?

Fan-out: a one-to-many join repeated the parent rows. Aggregate the child table in a subquery or CTE before joining, and check the join keys.
:::

:::qa Q10. How do you make joins fast on large tables?

Index the foreign-key and join columns, join on matching data types, filter early, select only needed columns, and read the execution plan for scans and the join algorithm (nested loop, hash, merge).
:::

:::qa Q11. Show each customer's total order amount, including customers with no orders as 0.

```sql
SELECT c.name, COALESCE(SUM(o.amount), 0) AS total_amount
FROM   customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
GROUP  BY c.customer_id, c.name;
```

LEFT JOIN keeps customers without orders; COALESCE turns their NULL sum into 0.
:::

:::qa Q12. Find employees who earn more than their manager.

```sql
SELECT e.name, e.salary, m.name AS manager, m.salary AS manager_salary
FROM   employees e
JOIN   employees m ON m.emp_id = e.manager_id
WHERE  e.salary > m.salary;
```
:::
