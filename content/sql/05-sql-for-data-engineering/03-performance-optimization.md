---
title: "Performance Optimization"
order: 3
summary: "Indexes, SARGable conditions, execution plans, partitioning and caching."
difficulty: advanced
minutes: 5
tags: ["index", "execution plan", "partitioning"]
takeaways:
  - "Composite index: equality columns first, then range columns."
  - "Functions on indexed columns prevent index seeks."
  - "Compare estimated and actual rows in the execution plan."
  - "Partitioning helps very large tables, not missing indexes."
---
## Indexes

An index is a sorted structure (usually a B-tree) that lets the database find rows without reading the whole table — like the index at the back of a book.

```diagram
{"name": "index-search", "props": {}}
```

| Term | Meaning |
|---|---|
| Index seek | Jump directly to the matching rows using the index (fast) |
| Scan | Read every row or page (slow on large tables) |
| Clustered index (SQL Server) | The table itself is stored in index order; one per table; the primary key is clustered by default |
| Non-clustered index | A separate structure with the key columns and a pointer to the row |
| Heap | A table without a clustered index (PostgreSQL and Oracle tables are heaps by default) |
| Composite index | Index on several columns, e.g. (customer_id, order_date) |
| Covering index | Contains every column the query needs, so the table is not visited (INCLUDE in SQL Server and PostgreSQL 11+; in Oracle add the columns to the key) |
| Unique index | Also enforces uniqueness |
| Filtered / partial index | Indexes only some rows (SQL Server: WHERE clause; PostgreSQL: partial index; Oracle: function-based index) |

```sql
CREATE INDEX ix_orders_customer_date ON orders (customer_id, order_date);

-- Covering (SQL Server, PostgreSQL 11+)
CREATE INDEX ix_orders_customer_date ON orders (customer_id, order_date) INCLUDE (amount);
```

Index design rules:

- Index foreign key columns and columns used often in WHERE, JOIN and ORDER BY.
- Composite index order: equality columns first, then range columns. (customer_id, order_date) helps WHERE customer_id = 5 AND order_date >= '2026-01-01', but not WHERE order_date >= '2026-01-01' alone.
- Every index slows INSERT, UPDATE and DELETE and uses storage — do not index every column.
- Small tables and columns with very few distinct values (like gender) rarely benefit from their own index.

Write index-friendly (SARGable) conditions — no functions or calculations on the indexed column:

| Not index-friendly | Index-friendly |
|---|---|
| WHERE YEAR(order_date) = 2026 | WHERE order_date >= '2026-01-01' AND order_date < '2027-01-01' |
| WHERE UPPER(email) = 'A@X.COM' | Store emails in lower case, or create a function-based / computed-column index |
| WHERE salary * 12 > 600000 | WHERE salary > 50000 |
| WHERE name LIKE '%ar%' | WHERE name LIKE 'Ar%' (or use full-text search) |
| WHERE CAST(emp_id AS VARCHAR(10)) = '5' | WHERE emp_id = 5 |

## Execution plans

The execution plan shows how the database runs a query: which indexes, join methods and sort operations it uses, and how many rows flow through each step.

| Database | How to see the actual plan |
|---|---|
| PostgreSQL | EXPLAIN (ANALYZE, BUFFERS) SELECT ...; |
| SQL Server | "Include Actual Execution Plan" (Ctrl+M) in SSMS, plus SET STATISTICS IO, TIME ON; |
| Oracle | EXPLAIN PLAN FOR SELECT ...; then SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY); (actual statistics: DBMS_XPLAN.DISPLAY_CURSOR) |

What to look for:

- Full table scans on large tables (Seq Scan / Table Scan / TABLE ACCESS FULL).
- Key lookups (SQL Server) repeated thousands of times — consider a covering index.
- A big difference between estimated and actual row counts — statistics are stale; update them (ANALYZE in PostgreSQL, UPDATE STATISTICS in SQL Server, DBMS_STATS.GATHER_TABLE_STATS in Oracle).
- Sorts or hashes that spill to disk.

## Partitioning

Partitioning splits a very large table into smaller pieces (for example one partition per month) while it still looks like one table.

- **Partition pruning**: a query with WHERE txn_date >= '2026-11-01' AND txn_date < '2026-12-01' reads only the November partition. As with indexes, a function on the partition column prevents pruning.
- **Fast archiving**: an old month can be detached, switched out or dropped in seconds instead of running a huge DELETE.
- Syntax: PostgreSQL PARTITION BY RANGE; SQL Server partition function + partition scheme; Oracle PARTITION BY RANGE (with INTERVAL for automatic monthly partitions).
- Partitioning is not a replacement for indexes; it helps mainly with very large tables (tens of millions of rows and more).

## Caching

- The database keeps frequently used data pages in memory (buffer pool / buffer cache) — the second run of a query is often faster because data is already in memory.
- Execution plans are cached and reused. Use parameterized queries so the same plan can be reused (and to prevent SQL injection).
- The application can cache results that rarely change (for example in Redis), and materialized views can store expensive results.

## Quick tuning checklist

1. Select only the columns you need.
2. Filter early, with index-friendly conditions.
3. Index foreign keys and frequent filter / join columns.
4. Use EXISTS instead of IN for large correlated checks; UNION ALL instead of UNION when duplicates are impossible.
5. Avoid row-by-row processing (cursors, loops) — use set-based statements.
6. Check the actual execution plan before and after each change.
