---
title: "Window Functions"
order: 3
summary: "Ranking, LAG/LEAD, running totals and moving averages without collapsing rows."
difficulty: advanced
minutes: 4
tags: ["window functions", "row_number", "rank", "lag"]
takeaways:
  - "Window functions keep every row, unlike GROUP BY."
  - "ROW_NUMBER is unique; RANK skips after ties; DENSE_RANK does not."
  - "Always write ROWS BETWEEN ... explicitly — the default RANGE frame merges ties."
  - "Filter on a window result in an outer query or CTE."
---
A window function calculates a value across a set of related rows (the "window") **without collapsing the rows** — unlike GROUP BY, every row stays in the result.

```sql
function_name(...) OVER (
    PARTITION BY column     -- restart the calculation for each group (optional)
    ORDER BY column         -- order of rows inside each group
    ROWS BETWEEN ...        -- which neighbouring rows to include (frame, optional)
)
```

## Aggregate window functions

```sql
SELECT name, department, salary,
       SUM(salary) OVER (PARTITION BY department) AS dept_total,
       AVG(salary) OVER (PARTITION BY department) AS dept_avg,
       salary - AVG(salary) OVER (PARTITION BY department) AS diff_from_dept_avg,
       ROUND(100.0 * salary / SUM(salary) OVER (), 1)       AS pct_of_company
FROM   employees;
```

OVER () with nothing inside means the window is the whole result.

## Ranking functions

```sql
SELECT name, department, salary,
       ROW_NUMBER() OVER (PARTITION BY department ORDER BY salary DESC) AS row_num,
       RANK()       OVER (PARTITION BY department ORDER BY salary DESC) AS rnk,
       DENSE_RANK() OVER (PARTITION BY department ORDER BY salary DESC) AS dense_rnk
FROM   employees;
```

```sql runnable title="Try it — rank salaries within each department"
SELECT name, department, salary,
       ROW_NUMBER() OVER (PARTITION BY department ORDER BY salary DESC) AS row_num,
       RANK()       OVER (PARTITION BY department ORDER BY salary DESC) AS rnk,
       DENSE_RANK() OVER (PARTITION BY department ORDER BY salary DESC) AS dense_rnk
FROM   emp
ORDER  BY department, salary DESC;
```

:::output
| salary | ROW_NUMBER | RANK | DENSE_RANK |
|---|---|---|---|
| 9000 | 1 | 1 | 1 |
| 7000 | 2 | 2 | 2 |
| 7000 | 3 | 2 | 2 |
| 5000 | 4 | 4 | 3 |
:::

- ROW_NUMBER: always unique; the order between ties is arbitrary, so add a tie-breaker column to ORDER BY (for example emp_id).
- RANK: ties get the same rank, then numbers are skipped.
- DENSE_RANK: ties get the same rank, no numbers are skipped.
- NTILE(n): divides the rows into n roughly equal buckets (quartiles, deciles).

Top-N per group (window functions cannot be used in WHERE, so filter in an outer query):

```sql
WITH ranked AS (
    SELECT name, department, salary,
           DENSE_RANK() OVER (PARTITION BY department ORDER BY salary DESC) AS rnk
    FROM   employees
)
SELECT * FROM ranked WHERE rnk <= 2;
```

Remove duplicate rows, keeping the latest:

```sql
WITH d AS (
    SELECT t.*,
           ROW_NUMBER() OVER (PARTITION BY email ORDER BY created_at DESC) AS rn
    FROM   staging_customers t
)
SELECT * FROM d WHERE rn = 1;
```

## LAG and LEAD

LAG reads a value from a previous row, LEAD from a following row, in the window order.

```sql
SELECT month, revenue,
       LAG(revenue)  OVER (ORDER BY month) AS prev_month,
       LEAD(revenue) OVER (ORDER BY month) AS next_month,
       revenue - LAG(revenue) OVER (ORDER BY month) AS change_vs_prev
FROM   monthly_revenue;
```

- LAG(col, n, default): n rows back (default 1), with a default value instead of NULL for the first row.
- FIRST_VALUE / LAST_VALUE return the first / last value in the frame.

## Running totals and moving averages (frames)

```sql
SELECT txn_date, amount,
       SUM(amount) OVER (ORDER BY txn_date
                         ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_total,
       AVG(amount) OVER (ORDER BY txn_date
                         ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)         AS moving_avg_3
FROM   daily_sales;
```

```diagram
{"name": "window-frame", "props": {}}
```

:::output
| Frame keyword | Meaning |
|---|---|
| UNBOUNDED PRECEDING | From the first row of the partition |
| n PRECEDING | n rows before the current row |
| CURRENT ROW | The current row |
| n FOLLOWING | n rows after the current row |
| UNBOUNDED FOLLOWING | To the last row of the partition |
:::

:::warning
Default frame: when ORDER BY is given without a frame, the default is RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW. Rows with the same ORDER BY value (ties) are then added together, and LAST_VALUE returns the current row instead of the last row. Always write ROWS BETWEEN ... explicitly.
:::

For a "last 3 months" moving value, make sure months with no data still exist as rows (join to a calendar), otherwise "2 preceding rows" is not "2 preceding months".

| Feature | PostgreSQL | SQL Server | Oracle |
|---|---|---|---|
| ROWS frames | Yes | Yes | Yes |
| RANGE with an interval (RANGE BETWEEN INTERVAL '30' DAY PRECEDING ...) | Yes | No | Yes |
| Named WINDOW clause | Yes | 2022+ | 21c+ |
