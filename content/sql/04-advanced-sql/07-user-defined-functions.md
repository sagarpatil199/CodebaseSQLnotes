---
title: "User-Defined Functions"
order: 7
summary: "Scalar and table-valued functions, and when to use a function vs a procedure."
difficulty: advanced
minutes: 3
tags: ["function", "udf"]
takeaways:
  - "Functions return a value or a table and can be used inside SELECT."
  - "Scalar functions run once per row and can be slow."
  - "Prefer inline table-valued functions in SQL Server."
---
A **user-defined function (UDF)** takes parameters and **returns a value** (scalar function) or **a table** (table-valued function). Unlike a procedure, a function can be used inside a SELECT, WHERE or JOIN.

## Scalar function — returns one value

Calculate an employee's completed years of service.

```sql db=postgres
CREATE OR REPLACE FUNCTION experience_years(p_hire_date DATE)
RETURNS INT
LANGUAGE sql STABLE
AS $$
    SELECT EXTRACT(YEAR FROM age(CURRENT_DATE, p_hire_date))::INT;
$$;

SELECT name, hire_date, experience_years(hire_date) AS years
FROM   employees;
```

```sql db=sqlserver
CREATE OR ALTER FUNCTION dbo.experience_years (@hire_date DATE)
RETURNS INT
AS
BEGIN
    DECLARE @today DATE = CAST(GETDATE() AS DATE);
    -- DATEDIFF(YEAR) counts year boundaries, so subtract 1 if the anniversary has not come yet
    RETURN DATEDIFF(YEAR, @hire_date, @today)
         - CASE WHEN DATEADD(YEAR, DATEDIFF(YEAR, @hire_date, @today), @hire_date) > @today
                THEN 1 ELSE 0 END;
END;
GO

SELECT name, hire_date, dbo.experience_years(hire_date) AS years
FROM   dbo.employees;          -- scalar UDFs must be called with the schema name
```

```sql db=oracle
CREATE OR REPLACE FUNCTION experience_years (p_hire_date IN DATE)
RETURN NUMBER
AS
BEGIN
    RETURN TRUNC(MONTHS_BETWEEN(TRUNC(SYSDATE), p_hire_date) / 12);
END;
/

SELECT name, hire_date, experience_years(hire_date) AS years
FROM   employees;
```

## Table-valued function — returns rows

Return all employees of a department; it can then be used like a table.

```sql db=postgres
CREATE OR REPLACE FUNCTION employees_in_dept(p_dept VARCHAR)
RETURNS TABLE (emp_id INT, name VARCHAR, salary DECIMAL)
LANGUAGE sql STABLE
AS $$
    SELECT e.emp_id, e.name, e.salary
    FROM   employees e
    WHERE  e.department = p_dept;
$$;

SELECT * FROM employees_in_dept('IT');
```

```sql db=sqlserver
-- inline table-valued function (fastest kind — works like a parameterized view)
CREATE OR ALTER FUNCTION dbo.employees_in_dept (@dept VARCHAR(50))
RETURNS TABLE
AS
RETURN (
    SELECT emp_id, name, salary
    FROM   dbo.employees
    WHERE  department = @dept
);
GO

SELECT * FROM dbo.employees_in_dept('IT');

-- Used per row with CROSS APPLY
SELECT d.dept_name, e.name, e.salary
FROM   dbo.departments d
CROSS APPLY dbo.employees_in_dept(d.dept_name) e;
```

Oracle: a table function needs an object type and a collection type (often PIPELINED); for most needs a view, or a procedure returning a SYS_REFCURSOR, is simpler.

## Procedure vs function

| | Stored procedure | Function |
|---|---|---|
| Returns | Nothing, OUT parameters or result sets | Always a value (scalar) or a table |
| Called from | EXEC / CALL, application code | Inside SQL: SELECT, WHERE, JOIN |
| Can modify data (INSERT/UPDATE/DELETE) | Yes | SQL Server: no. Oracle: not when called from a query. PostgreSQL: yes, but avoid it |
| Transaction control (COMMIT/ROLLBACK) | Yes | No |
| Error handling (TRY/CATCH, EXCEPTION) | Full | Limited (SQL Server functions cannot use TRY/CATCH) |
| Typical use | Business processes: transfer, month-end, data loads | Calculations and reusable lookups |

## Function performance warning

A scalar function used in SELECT or WHERE runs **once per row** and can hide a slow query (and prevent index use if applied to a column in WHERE). In SQL Server, prefer inline table-valued functions (SQL Server 2019+ can inline simple scalar UDFs automatically). In PostgreSQL, mark functions IMMUTABLE / STABLE correctly so the planner can optimize them.
