---
title: "User and Role Management"
order: 1
summary: "Logins, users and roles, and GRANT / REVOKE in three databases."
difficulty: intermediate
minutes: 3
tags: ["security", "roles"]
---
| Concept | PostgreSQL | SQL Server | Oracle |
|---|---|---|---|
| Account | ROLE with LOGIN (CREATE USER is a shortcut) | LOGIN (server level) mapped to a USER (database level) | USER (a user is also a schema) |
| Group of permissions | ROLE | Database role | ROLE |

```sql db=postgres
CREATE ROLE report_reader;
GRANT SELECT ON employees TO report_reader;
CREATE USER anil WITH PASSWORD 'StrongPassword#1';
GRANT report_reader TO anil;

-- SQL Server
CREATE LOGIN anil WITH PASSWORD = 'StrongPassword#1';
CREATE USER anil FOR LOGIN anil;
CREATE ROLE report_reader;
GRANT SELECT ON dbo.employees TO report_reader;
ALTER ROLE report_reader ADD MEMBER anil;

-- Oracle
CREATE USER anil IDENTIFIED BY "StrongPassword#1";
GRANT CREATE SESSION TO anil;
CREATE ROLE report_reader;
GRANT SELECT ON hr.employees TO report_reader;
GRANT report_reader TO anil;
```

## GRANT and REVOKE

```sql
GRANT SELECT, INSERT, UPDATE ON employees TO app_user;
REVOKE UPDATE ON employees FROM app_user;
```

Common privileges: SELECT, INSERT, UPDATE, DELETE, EXECUTE (procedures), REFERENCES (foreign keys), CREATE TABLE.

Role-based access: grant permissions to roles, then add users to roles. When someone changes job, change their role membership instead of editing individual permissions.
