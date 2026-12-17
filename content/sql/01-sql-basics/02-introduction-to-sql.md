---
title: "Introduction to SQL"
order: 2
summary: "What SQL is, the dialects of PostgreSQL, SQL Server and Oracle, and the five command families."
difficulty: beginner
minutes: 3
tags: ["sql", "ddl", "dml"]
takeaways:
  - "SQL is the ANSI/ISO standard language for relational databases."
  - "Each vendor adds a dialect: PL/pgSQL, T-SQL, PL/SQL."
  - "Commands are grouped into DDL, DML, DQL, DCL and TCL."
---
**SQL (Structured Query Language)** is the standard language (ANSI/ISO) used to communicate with relational databases. With SQL you can:

- create databases, tables and other objects
- insert, update and delete data
- retrieve (query) data
- control access to data
- manage transactions

Every relational database uses SQL, but each adds its own extensions:

| Database | SQL dialect | Procedural language |
|---|---|---|
| PostgreSQL | PostgreSQL SQL | PL/pgSQL |
| SQL Server | T-SQL (Transact-SQL) | T-SQL |
| Oracle | Oracle SQL | PL/SQL |

Example — "show all customers who live in Mumbai":

```sql
SELECT * FROM customers WHERE city = 'Mumbai';
```

## SQL command categories

| Category | Purpose | Commands |
|---|---|---|
| DDL – Data Definition Language | Define structure | CREATE, ALTER, DROP, TRUNCATE, RENAME |
| DML – Data Manipulation Language | Change data | INSERT, UPDATE, DELETE, MERGE |
| DQL – Data Query Language | Read data | SELECT |
| DCL – Data Control Language | Permissions | GRANT, REVOKE |
| TCL – Transaction Control Language | Transactions | COMMIT, ROLLBACK, SAVEPOINT |
