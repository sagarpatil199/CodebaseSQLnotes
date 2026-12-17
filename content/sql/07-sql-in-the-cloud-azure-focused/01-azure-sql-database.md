---
title: "Azure SQL Database"
order: 1
summary: "Deployment options, DTU vs vCore, high availability and geo-replication."
difficulty: intermediate
minutes: 3
tags: ["azure"]
---
Azure SQL is SQL Server run by Microsoft as a managed service: patching, backups and high availability are handled for you.

## Deployment options

| Option | Description | Best for |
|---|---|---|
| Azure SQL Database – single database | One fully managed database | New cloud applications |
| Azure SQL Database – elastic pool | Many databases sharing a pool of resources | SaaS apps with many small databases |
| Azure SQL Managed Instance | Almost complete SQL Server instance (SQL Agent, cross-database queries) | Moving existing SQL Server systems with few changes |
| SQL Server on Azure VM | Full SQL Server installed on a virtual machine you manage | Full control, OS-level access, unsupported features |

Serverless compute tier (single database): scales automatically and can pause when idle — useful for development and irregular workloads.

## DTU vs vCore purchasing models

| | DTU model | vCore model |
|---|---|---|
| What you buy | A bundled measure of CPU, memory and I/O (Basic, Standard, Premium tiers) | Chosen number of virtual cores, memory and storage separately |
| Flexibility | Simple, less control | More control; easier to compare with on-premises servers |
| Licensing | Included | Can reuse existing SQL Server licences (Azure Hybrid Benefit) |

## High availability and geo-replication

- Built-in high availability within a region and automatic backups with point-in-time restore.
- Active geo-replication: readable secondary copies in other regions.
- Failover groups: automatic failover of a group of databases to another region with one connection endpoint.

Difference to remember: Azure SQL Database uses READ_COMMITTED_SNAPSHOT isolation by default, so readers do not block writers.
