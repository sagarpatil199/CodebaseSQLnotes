---
title: "ETL Concepts"
order: 2
summary: "Extract, stage, transform and load — file loading and incremental loads."
difficulty: intermediate
minutes: 3
tags: ["etl", "elt"]
takeaways:
  - "Stage raw data first so bad records do not stop the load."
  - "Make loads repeatable with MERGE."
  - "Use watermarks for incremental loads."
---
ETL = **Extract, Transform, Load**: moving data from source systems into a target database or data warehouse. (ELT loads raw data first and transforms it inside the target.)

1. **Extract** — read data from files (CSV, JSON, Excel), APIs or other databases.
2. **Stage** — load the raw data into staging tables with loose rules (mostly text columns, no constraints), so that bad records do not stop the load.
3. **Transform** — clean and standardize: trim spaces, convert data types, remove duplicates, look up keys, apply business rules, reject invalid rows into an error table.
4. **Load** — insert or MERGE into the final tables; record row counts and timestamps for auditing.

Loading files:

| Database | Command / tool |
|---|---|
| PostgreSQL | COPY staging_orders FROM '/data/orders.csv' WITH (FORMAT csv, HEADER true); |
| SQL Server | BULK INSERT staging_orders FROM 'C:\data\orders.csv' WITH (FORMAT = 'CSV', FIRSTROW = 2); also bcp, SSIS |
| Oracle | SQL*Loader, external tables |

Incremental loads: load only new or changed rows using a watermark (for example last_modified_at greater than the time of the previous load), instead of reloading everything.

Good practices: make loads repeatable (running twice must not create duplicates — use MERGE or delete-then-insert per batch), validate row counts between source and target, and log every run.
