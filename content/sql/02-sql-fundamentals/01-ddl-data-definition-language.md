---
title: "DDL — Data Definition Language"
order: 1
summary: "CREATE, ALTER, DROP and TRUNCATE with data types, constraints and identity columns across three databases."
difficulty: beginner
minutes: 9
tags: ["ddl", "constraints", "data types"]
takeaways:
  - "Always use DECIMAL/NUMERIC/NUMBER(p,s) for money — never FLOAT."
  - "Name every constraint, and index foreign key columns yourself."
  - "DDL can be rolled back in PostgreSQL and SQL Server, but commits automatically in Oracle."
  - "TRUNCATE is fast and minimally logged; DELETE logs every row."
---
## CREATE DATABASE

```sql
CREATE DATABASE company_db;
```

:::output
| Database | How it works |
|---|---|
| PostgreSQL | CREATE DATABASE company_db; (storage locations are managed with tablespaces) |
| SQL Server | CREATE DATABASE company_db; — optionally with file specifications (below) |
| Oracle | Creating a database is a DBA task. Developers normally get a schema (a user): CREATE USER company IDENTIFIED BY password; |
:::

SQL Server only — specifying data and log files:

```sql
CREATE DATABASE company_db
ON (
    NAME       = company_db_data,
    FILENAME   = 'C:\SQLData\company_db.mdf',
    SIZE       = 100MB,
    FILEGROWTH = 64MB
)
LOG ON (
    NAME       = company_db_log,
    FILENAME   = 'C:\SQLData\company_db_log.ldf',
    SIZE       = 64MB,
    FILEGROWTH = 64MB
);
```

- NAME — logical name of the file inside SQL Server
- FILENAME — physical path on disk
- SIZE — initial size
- MAXSIZE — optional upper limit (if the log file reaches its limit, all data changes stop)
- FILEGROWTH — growth step; prefer a fixed size in MB rather than a percentage

## CREATE TABLE

```sql
CREATE TABLE table_name (
    column1 datatype [constraint],
    column2 datatype [constraint],
    ...
);
```

## Common data types

| Purpose | PostgreSQL | SQL Server | Oracle |
|---|---|---|---|
| Whole number | INT, BIGINT, SMALLINT | INT, BIGINT, SMALLINT, TINYINT | NUMBER(10), NUMBER(19) |
| Exact decimal (money) | NUMERIC(p,s) / DECIMAL(p,s) | DECIMAL(p,s) | NUMBER(p,s) |
| Approximate number | REAL, DOUBLE PRECISION | REAL, FLOAT | BINARY_DOUBLE, FLOAT |
| Variable text | VARCHAR(n), TEXT | VARCHAR(n), NVARCHAR(n) for Unicode | VARCHAR2(n) |
| Fixed text | CHAR(n) | CHAR(n) | CHAR(n) |
| Date only | DATE | DATE | DATE (always also stores a time) |
| Date and time | TIMESTAMP, TIMESTAMPTZ | DATETIME2 (prefer over old DATETIME) | TIMESTAMP |
| True/false | BOOLEAN | BIT | NUMBER(1) or CHAR(1) (BOOLEAN from 23ai) |
| Long text | TEXT | VARCHAR(MAX) | CLOB |

Important rules:

- Always use DECIMAL/NUMERIC/NUMBER(p,s) for money. FLOAT stores binary approximations (0.1 + 0.2 is not exactly 0.3).
- Always give DECIMAL a precision and scale. In SQL Server, DECIMAL without (p,s) means DECIMAL(18,0) and decimals are rounded away.
- In Oracle, an empty string '' is treated as NULL.
- Use BIGINT for very large tables (for example transactions), because INT stops at about 2.1 billion.

## Constraints

Constraints enforce rules on data. Give every constraint a name so that errors are readable and the constraint is easy to drop later.

| Constraint | Rule | Example |
|---|---|---|
| PRIMARY KEY | Unique and NOT NULL; one per table | CONSTRAINT pk_employees PRIMARY KEY (emp_id) |
| NOT NULL | Value is required | name VARCHAR(50) NOT NULL |
| UNIQUE | No duplicate values | CONSTRAINT uq_employees_email UNIQUE (email) |
| DEFAULT | Value used when none is supplied | salary DECIMAL(10,2) DEFAULT 0 |
| CHECK | Value must satisfy a condition | CONSTRAINT ck_salary CHECK (salary >= 0) |
| FOREIGN KEY | Value must exist in the parent table | CONSTRAINT fk_orders_emp FOREIGN KEY (emp_id) REFERENCES employees (emp_id) |

```sql
CREATE TABLE orders (
    order_id   INT  NOT NULL,
    emp_id     INT  NOT NULL,
    order_date DATE NOT NULL,
    amount     DECIMAL(12,2) NOT NULL,
    CONSTRAINT pk_orders     PRIMARY KEY (order_id),
    CONSTRAINT fk_orders_emp FOREIGN KEY (emp_id) REFERENCES employees (emp_id),
    CONSTRAINT ck_orders_amt CHECK (amount > 0)
);

-- No database creates an index on a foreign key column automatically. Add one:
CREATE INDEX ix_orders_emp_id ON orders (emp_id);
```

UNIQUE and NULL values:

| | PostgreSQL | SQL Server | Oracle |
|---|---|---|---|
| Several NULLs in a UNIQUE column | Allowed | Only one NULL allowed (use a filtered unique index WHERE col IS NOT NULL to allow many) | Allowed |

Foreign key actions (what happens to child rows when the parent row is deleted): ON DELETE NO ACTION (default — the delete fails), ON DELETE CASCADE (child rows are deleted too), ON DELETE SET NULL.

## Auto-increment (identity) columns

| Database | Syntax |
|---|---|
| PostgreSQL | emp_id INT GENERATED ALWAYS AS IDENTITY (older code uses SERIAL) |
| SQL Server | emp_id INT IDENTITY(1,1) |
| Oracle 12c+ | emp_id NUMBER GENERATED ALWAYS AS IDENTITY (older code uses a SEQUENCE) |

## What happens when you run CREATE?

- The object (table, index, view…) is created; no data is inserted.
- Transaction behaviour depends on the database:

| | PostgreSQL | SQL Server | Oracle |
|---|---|---|---|
| Can DDL be rolled back inside a transaction? | Yes (transactional DDL) | Yes (most DDL) | No — every DDL statement commits automatically |

## Real-world example

```sql
CREATE TABLE students (
    student_id      INT           NOT NULL,
    student_name    VARCHAR(100)  NOT NULL,
    age             INT,
    admission_date  DATE,
    CONSTRAINT pk_students PRIMARY KEY (student_id),
    CONSTRAINT ck_students_age CHECK (age BETWEEN 15 AND 60)
);
```

## ALTER

ALTER changes the structure of an existing object without recreating it. General form: ALTER TABLE table_name action;

**Add a column**

```sql
-- One column (all three databases; Oracle uses VARCHAR2)
ALTER TABLE employees ADD phone VARCHAR(15);

-- Several columns
-- SQL Server
ALTER TABLE employees ADD phone VARCHAR(15), city VARCHAR(50);
-- PostgreSQL
ALTER TABLE employees ADD COLUMN phone VARCHAR(15), ADD COLUMN city VARCHAR(50);
-- Oracle
ALTER TABLE employees ADD (phone VARCHAR2(15), city VARCHAR2(50));
```

**Modify a column (type, size, NULL)**

```sql db=sqlserver
-- always restate NULL / NOT NULL, otherwise nullability may change
ALTER TABLE employees ALTER COLUMN name VARCHAR(100) NOT NULL;

-- PostgreSQL
ALTER TABLE employees ALTER COLUMN name TYPE VARCHAR(100);
ALTER TABLE employees ALTER COLUMN name SET NOT NULL;

-- Oracle
ALTER TABLE employees MODIFY (name VARCHAR2(100) NOT NULL);
```

**Rename a column**

```sql
ALTER TABLE employees RENAME COLUMN phone TO mobile;          -- PostgreSQL, Oracle
EXEC sp_rename 'employees.phone', 'mobile', 'COLUMN';         -- SQL Server
```

**Drop a column** (the column and its data are removed permanently)

```sql
ALTER TABLE employees DROP COLUMN city;
```

**Add and drop constraints**

```sql
ALTER TABLE employees ADD CONSTRAINT ck_employees_salary CHECK (salary >= 0);
ALTER TABLE orders    ADD CONSTRAINT fk_orders_emp
      FOREIGN KEY (emp_id) REFERENCES employees (emp_id);
ALTER TABLE employees DROP CONSTRAINT ck_employees_salary;
```

Important points:

- Changes can fail if existing data breaks the new rule (for example adding NOT NULL while NULLs exist). Fix the data first: UPDATE employees SET department = 'UNASSIGNED' WHERE department IS NULL;
- Changing a column type on a large table can take a long time and lock the table; plan it for a maintenance window.

## DROP

DROP removes an object completely: its structure, data, indexes, constraints and permissions.

```sql
DROP TABLE employees_backup;
DROP INDEX ix_orders_emp_id;            -- SQL Server: ... ON orders;
DROP VIEW  v_it_employees;
DROP DATABASE company_db;
```

Drop only if it exists (avoids an error):

| Database | Syntax |
|---|---|
| PostgreSQL | DROP TABLE IF EXISTS employees_backup; |
| SQL Server 2016+ | DROP TABLE IF EXISTS employees_backup; |
| Oracle 23ai | DROP TABLE IF EXISTS employees_backup; (older versions: use a PL/SQL block that ignores error ORA-00942) |

Tables referenced by foreign keys: the DROP fails until the foreign key (or the child table) is dropped first. PostgreSQL: DROP TABLE employees CASCADE; drops dependent foreign keys. Oracle: DROP TABLE employees CASCADE CONSTRAINTS;

Can DROP be undone?

- PostgreSQL and SQL Server: yes, if it was run inside a transaction that is then rolled back.
- Oracle: DROP commits immediately, but a dropped table goes to the recycle bin and can be restored with FLASHBACK TABLE employees TO BEFORE DROP; (unless PURGE was used).
- Always take a backup before dropping anything in production.

## TRUNCATE

TRUNCATE removes **all** rows quickly while keeping the table structure.

```sql
TRUNCATE TABLE temp_data;
```

Why it is fast: instead of deleting and logging each row, it deallocates whole data pages and logs only those deallocations (minimal logging).

| Behaviour | PostgreSQL | SQL Server | Oracle |
|---|---|---|---|
| WHERE clause allowed | No | No | No |
| Can be rolled back | Yes, inside a transaction | Yes, inside a transaction | No (DDL, commits automatically) |
| Resets identity column | Only with TRUNCATE ... RESTART IDENTITY | Yes | No |
| Table referenced by a foreign key | Allowed with CASCADE (or truncate parent and child together) | Not allowed, even if the child table is empty | TRUNCATE TABLE ... CASCADE (needs ON DELETE CASCADE foreign keys) |
| Fires DELETE triggers | No | No | No |

## DELETE vs TRUNCATE vs DROP

| Feature | DELETE | TRUNCATE | DROP |
|---|---|---|---|
| Type | DML | DDL | DDL |
| Removes | Some or all rows | All rows | Rows and table structure |
| WHERE allowed | Yes | No | No |
| Logging | Every row | Page deallocations only | Object removal |
| Speed on big tables | Slow | Very fast | Very fast |
| DELETE triggers fire | Yes | No | No |
| Rollback | Yes (in a transaction) | PostgreSQL / SQL Server yes; Oracle no | PostgreSQL / SQL Server yes; Oracle via FLASHBACK |
