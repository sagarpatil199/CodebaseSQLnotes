---
title: "Azure Synapse Analytics SQL Pools"
order: 2
summary: "Dedicated vs serverless SQL pools and data warehouse architecture."
difficulty: intermediate
minutes: 3
tags: ["synapse", "data warehouse"]
---
| | Dedicated SQL pool | Serverless SQL pool |
|---|---|---|
| Model | Provisioned data warehouse (MPP — massively parallel processing) | Pay per query (data processed) |
| Data | Stored in the pool's tables | Queried directly from files in the data lake (Parquet, CSV, Delta) |
| Use | Large, predictable enterprise warehouse workloads | Ad-hoc exploration of data-lake files |

Data warehouse architecture: sources → ingestion (ETL/ELT pipelines) → storage (data lake and warehouse) → modelled star schemas (fact and dimension tables) → BI tools such as Power BI. In a dedicated pool, large fact tables are distributed across nodes (hash distribution); small dimension tables are replicated.

Microsoft Fabric is Microsoft's newer unified analytics platform that includes data warehousing; check which platform an employer uses.
