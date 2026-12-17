---
title: "Rapid-Fire Theory Questions"
order: 2
summary: "26 short answers to the most common SQL theory questions."
difficulty: beginner
minutes: 3
tags: ["interview", "theory"]
---
| Question | Short answer |
|---|---|
| WHERE vs HAVING | WHERE filters rows before grouping and cannot use aggregates; HAVING filters groups after GROUP BY and can |
| DELETE vs TRUNCATE vs DROP | DELETE removes chosen rows (logged, WHERE allowed, triggers fire); TRUNCATE removes all rows fast and keeps the table; DROP removes the table itself |
| UNION vs UNION ALL | UNION removes duplicates (extra work); UNION ALL keeps them and is faster |
| Primary key vs unique key | Primary key: one per table, no NULLs, usually the clustered index in SQL Server. Unique key: many per table, NULLs allowed (SQL Server: only one NULL) |
| Super key, candidate key, alternate key | Super key: any column set that identifies a row uniquely. Candidate key: a minimal super key. The chosen candidate key is the primary key; the others are alternate keys |
| Clustered vs non-clustered index | Clustered: the table rows themselves are stored in key order, one per table. Non-clustered: a separate structure pointing to the rows, many per table |
| CHAR vs VARCHAR vs NVARCHAR | CHAR is fixed length (padded with spaces); VARCHAR is variable length; NVARCHAR stores Unicode (Hindi, Marathi, other languages) in SQL Server |
| Procedure vs function | Function returns a value/table and is used inside SQL; procedure is called with EXEC/CALL, can change data and manage transactions |
| View vs materialized view | A view stores only the query; a materialized view stores the result and must be refreshed |
| Temp table vs table variable vs CTE | See Module 4, section 12 |
| RANK vs DENSE_RANK vs ROW_NUMBER | RANK skips numbers after ties, DENSE_RANK does not, ROW_NUMBER is always unique |
| IN vs EXISTS | Both test for a match; EXISTS stops at the first match and is NULL-safe in its NOT form; use NOT EXISTS instead of NOT IN |
| COALESCE vs ISNULL vs NVL | COALESCE is standard and takes many arguments; ISNULL (SQL Server) and NVL (Oracle) take two |
| Normalization vs denormalization | Normalization removes redundancy for consistent writes; denormalization adds redundancy for faster reads |
| ACID | Atomicity, Consistency, Isolation, Durability |
| What is a deadlock? | Two transactions each waiting for a lock the other holds; the database kills one as the victim |
| What is an index? When not to add one? | A sorted structure for fast lookups; avoid on small tables, low-selectivity columns, or write-heavy tables with too many indexes |
| What is SQL injection? | Malicious input changing a query; prevent it with parameterized queries |
| What is a correlated subquery? | A subquery that refers to the outer query's row and logically runs once per outer row |
| Self join use case | Employee and manager stored in the same table |
| COUNT(*) vs COUNT(column) vs COUNT(1) | COUNT(*) and COUNT(1) count all rows (same performance); COUNT(column) skips NULLs |
| What is a trigger? | Code that runs automatically on INSERT, UPDATE or DELETE |
| GETDATE vs SYSDATETIME (SQL Server) | GETDATE returns DATETIME (3 ms precision); SYSDATETIME returns DATETIME2 (100 ns precision) |
| What is a schema? | A named container (namespace) for tables, views and procedures inside a database, e.g. dbo, hr, sales |
| What is an execution plan? | The steps the optimizer chose to run a query; read it to find scans, lookups and bad estimates |
