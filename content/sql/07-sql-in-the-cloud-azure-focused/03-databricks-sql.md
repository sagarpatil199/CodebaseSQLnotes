---
title: "Databricks SQL"
order: 3
summary: "SQL warehouses, Delta Lake, the lakehouse and medallion layers."
difficulty: intermediate
minutes: 3
tags: ["databricks", "delta lake"]
---
| Concept | Description |
|---|---|
| SQL warehouse | Compute cluster that runs SQL queries for analysts and BI tools (serverless or classic) |
| Delta Lake | Storage format on top of Parquet files that adds ACID transactions, schema enforcement and time travel |
| Lakehouse | Architecture that combines a data lake's cheap, open storage with a warehouse's reliability and SQL performance |
| Medallion layers | Bronze (raw data) → Silver (cleaned, conformed) → Gold (business-level aggregates) |

```sql
-- Delta Lake examples
CREATE TABLE sales (id INT, amount DECIMAL(10,2), sale_date DATE) USING DELTA;

MERGE INTO sales t
USING sales_updates s ON t.id = s.id
WHEN MATCHED THEN UPDATE SET *
WHEN NOT MATCHED THEN INSERT *;

SELECT * FROM sales VERSION AS OF 3;     -- time travel to an earlier version
```
