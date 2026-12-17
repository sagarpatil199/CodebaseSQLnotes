---
title: "DML — Data Manipulation Language"
order: 2
summary: "INSERT, UPDATE, DELETE and MERGE — changing data safely."
difficulty: beginner
minutes: 3
tags: ["dml", "insert", "update", "merge"]
takeaways:
  - "Always list column names in INSERT."
  - "UPDATE and DELETE without WHERE change every row — test the WHERE with a SELECT first."
  - "Identify single rows by primary key, not by name."
  - "Use MERGE (or ON CONFLICT in PostgreSQL) for insert-or-update."
---
## INSERT

```sql
INSERT INTO table_name (column1, column2, ...)
VALUES (value1, value2, ...);
```

**Insert one row** (always list the columns)

```sql
INSERT INTO employees (emp_id, name, department, salary, hire_date)
VALUES (6, 'Vikram', 'IT', 61000, DATE '2026-01-12');   -- SQL Server: '2026-01-12'
```

**Insert several rows**

```sql
-- PostgreSQL, SQL Server (up to 1000 rows per VALUES), Oracle 23ai
INSERT INTO employees (emp_id, name, department, salary) VALUES
    (7, 'Ananya', 'HR',      47000),
    (8, 'Rahul',  'Finance', 55000);

-- Oracle before 23ai
INSERT ALL
    INTO employees (emp_id, name, department, salary) VALUES (7, 'Ananya', 'HR', 47000)
    INTO employees (emp_id, name, department, salary) VALUES (8, 'Rahul', 'Finance', 55000)
SELECT * FROM dual;
```

**Insert from another table**

```sql
INSERT INTO employees_backup (emp_id, name, department, salary)
SELECT emp_id, name, department, salary
FROM   employees
WHERE  department = 'IT';
```

**Getting the generated identity value back**

| Database | Syntax |
|---|---|
| PostgreSQL | INSERT ... RETURNING emp_id; |
| SQL Server | INSERT ... OUTPUT inserted.emp_id VALUES (...); or SELECT SCOPE_IDENTITY(); |
| Oracle (PL/SQL) | INSERT ... RETURNING emp_id INTO v_id; |

Rules for INSERT:

1. Values must match the column data types.
2. NOT NULL columns must receive a value (or have a DEFAULT).
3. Primary key and UNIQUE values cannot be duplicated.
4. Foreign key values must already exist in the parent table.
5. Text and dates go in single quotes: 'Aarav', not Aarav.
6. Listing column names is strongly recommended. Without them, values must follow the exact column order of the table, and the statement breaks when a column is added.

## UPDATE

```sql
UPDATE table_name
SET    column1 = value1, column2 = value2
WHERE  condition;
```

:::warning
Without WHERE, every row in the table is updated. Run the same WHERE as a SELECT first to check which rows will change.
:::

```sql
-- One row: always identify it by the primary key, not by name (names can repeat)
UPDATE employees SET salary = 54000 WHERE emp_id = 1;

-- Several columns
UPDATE employees SET department = 'IT', salary = 59000 WHERE emp_id = 4;

-- Several rows: 5000 raise for every IT employee
UPDATE employees SET salary = salary + 5000 WHERE department = 'IT';

-- Percentage raise
UPDATE employees SET salary = salary * 1.10 WHERE department = 'HR';

-- Using a subquery
UPDATE employees
SET    salary = (SELECT AVG(salary) FROM employees)
WHERE  department = 'HR';
```

Rules for UPDATE: the new value must match the data type, must not break PRIMARY KEY/UNIQUE/CHECK/FOREIGN KEY constraints, and several columns are separated by commas in SET.

## DELETE

```sql
DELETE FROM table_name WHERE condition;
```

```sql
-- One row
DELETE FROM employees WHERE emp_id = 2;
-- Several rows
DELETE FROM employees WHERE department = 'IT';
-- With a subquery
DELETE FROM employees WHERE salary < (SELECT AVG(salary) FROM employees);
-- ALL rows (the table structure is kept)
DELETE FROM employees;
```

Rules for DELETE:

1. Always use WHERE unless you really want to remove every row.
2. A parent row cannot be deleted while child rows reference it (unless the foreign key has ON DELETE CASCADE).
3. DELETE is DML, so it can be rolled back inside a transaction.
4. DELETE logs every row, so very large deletes should be done in batches (for example 10,000 rows at a time) to keep the transaction log small.

## MERGE (insert or update in one statement)

```sql
-- SQL Server, Oracle, PostgreSQL 15+
MERGE INTO employees t
USING employees_staging s
ON (t.emp_id = s.emp_id)
WHEN MATCHED THEN
    UPDATE SET salary = s.salary          -- Oracle/SQL Server may write t.salary = s.salary
WHEN NOT MATCHED THEN
    INSERT (emp_id, name, department, salary)
    VALUES (s.emp_id, s.name, s.department, s.salary);

-- PostgreSQL alternative ("upsert")
INSERT INTO employees (emp_id, name, department, salary)
VALUES (1, 'Aarav', 'IT', 56000)
ON CONFLICT (emp_id) DO UPDATE SET salary = EXCLUDED.salary;
```
