---
title: "Introduction to Databases"
order: 1
summary: "What a database and a DBMS are, why we need them, and the main database types."
difficulty: beginner
minutes: 3
tags: ["database", "dbms", "rdbms"]
takeaways:
  - "A database stores organised data; a DBMS is the software that manages it."
  - "Relational databases keep data in tables of rows and columns and are queried with SQL."
  - "Primary keys identify rows; foreign keys link tables."
---
## What is a database?

A **database** is an organized collection of data that can be easily accessed, managed and updated. Think of it as a digital filing cabinet: information is stored in a structured way so that computers can find and work with it quickly.

## Why do we need databases?

Without a database, information is scattered across files, papers or spreadsheets, making it difficult to:

- search quickly
- update data safely (without two people overwriting each other)
- store very large amounts of data
- share data with many users at the same time
- keep data secure and accurate

## Real-life examples

- **Banking** — accounts, balances, card transactions
- **E-commerce** — products, customer orders, reviews
- **Hospitals** — patient records, appointments
- **Colleges** — student data, attendance, results
- **Mobile apps** — contacts, messages, metadata of photos

## Key features of a database

| Feature | Meaning |
|---|---|
| Organization | Data is stored in a structured format (tables, rows, columns) |
| Efficient access | Indexes and query optimizers make searching and sorting fast |
| Multi-user access | Many users and applications can work at the same time |
| Security | Logins, roles and permissions protect the data |
| Data integrity | Constraints (keys, NOT NULL, CHECK) keep data accurate and consistent |
| Transactions | A group of changes either completes fully or not at all |
| Backup and recovery | Data can be restored if something goes wrong |

## Types of databases

| Type | Description | Examples |
|---|---|---|
| Relational (RDBMS) | Data in tables with rows and columns, queried with SQL | PostgreSQL, SQL Server, Oracle, MySQL |
| NoSQL | Document, key-value, graph or wide-column storage for flexible or very large data | MongoDB, Redis, Cassandra, Neo4j |
| Cloud (managed) | Database run by a cloud provider; scaling and backups handled for you | Azure SQL Database, Amazon RDS, Google Cloud SQL |
| In-memory | Data kept in RAM for very fast access | Redis, Memcached |

## How a database works (simple flow)

1. The user or application sends a request, for example "show all students with more than 90%".
2. The Database Management System (DBMS) parses the SQL, chooses the fastest way to get the data (the execution plan) and runs it.
3. The DBMS returns the result.

```diagram
{"name": "db-architecture", "props": {}}
```

## What is a DBMS?

A **Database Management System (DBMS)** is the software used to create, manage and control databases. Examples: PostgreSQL, Microsoft SQL Server, Oracle Database, MySQL, MongoDB.

:::note
Database = the data. DBMS = the software that manages the data.
:::

## Tables, rows, columns and keys

| Term | Meaning | Example |
|---|---|---|
| Table | A set of related data about one subject | employees |
| Row (record) | One item in the table | one employee |
| Column (field) | One attribute, with a fixed data type | salary DECIMAL(10,2) |
| Primary key | Column(s) that uniquely identify each row; never NULL | emp_id |
| Foreign key | Column that refers to the primary key of another table | orders.emp_id → employees.emp_id |
| Unique key | Column(s) whose values must not repeat | email |
