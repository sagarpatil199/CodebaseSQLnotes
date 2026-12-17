---
title: "Dynamic SQL"
order: 14
summary: "Building SQL at run time safely with sp_executesql, EXECUTE USING and bind variables."
difficulty: advanced
minutes: 3
tags: ["dynamic sql", "sql injection"]
takeaways:
  - "Pass values as parameters, never by concatenation."
  - "Whitelist and quote object names."
---
Dynamic SQL builds the SQL statement as text at run time — for example when the table name, column or sort order is chosen by the user.

```sql db=sqlserver
-- always use sp_executesql with parameters for values
DECLARE @sql NVARCHAR(MAX), @dept VARCHAR(50) = 'IT';
SET @sql = N'SELECT emp_id, name, salary FROM dbo.employees WHERE department = @d';
EXEC sp_executesql @sql, N'@d VARCHAR(50)', @d = @dept;

-- Object names cannot be parameters: validate them and wrap with QUOTENAME
DECLARE @col SYSNAME = 'salary';
IF @col NOT IN ('salary', 'hire_date', 'name') THROW 50003, 'Invalid sort column', 1;
SET @sql = N'SELECT emp_id, name FROM dbo.employees ORDER BY ' + QUOTENAME(@col);
EXEC sp_executesql @sql;
```

```sql db=postgres
-- (inside PL/pgSQL): EXECUTE ... USING, format() with %I for identifiers
EXECUTE format('SELECT COUNT(*) FROM %I WHERE department = $1', 'employees')
    INTO v_count USING 'IT';

-- Oracle: EXECUTE IMMEDIATE ... USING (bind variables)
EXECUTE IMMEDIATE 'SELECT COUNT(*) FROM employees WHERE department = :d'
    INTO v_count USING 'IT';
```

Rules: never concatenate user input as values (SQL injection); pass values as parameters; allow only a fixed list of object names and quote them (QUOTENAME, %I, DBMS_ASSERT in Oracle).
