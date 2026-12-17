---
title: "Stored Procedures"
order: 6
summary: "Procedures with parameters, OUT values, result sets, error handling and ADO.NET calls."
difficulty: advanced
minutes: 5
tags: ["stored procedure", "plpgsql", "t-sql", "pl/sql"]
takeaways:
  - "Procedures centralise business logic and protect against SQL injection."
  - "Validate parameters first and raise clear errors."
  - "In SQL Server use SET NOCOUNT ON and never prefix names with sp_."
  - "Wrap multi-step changes in a transaction with TRY/CATCH or EXCEPTION."
---
A **stored procedure** is a named block of SQL and procedural code (variables, IF, loops, error handling) that is saved in the database and run with one call.

**Why use stored procedures?**

- **Reuse** — the business logic is written once and called from every application.
- **Security** — users get EXECUTE permission on the procedure instead of direct access to the tables.
- **SQL injection protection** — parameters are passed as values, never concatenated into SQL.
- **Less network traffic** — many statements run inside the database with one call.
- **Plan reuse** — the execution plan is cached and reused.

| | PostgreSQL | SQL Server | Oracle |
|---|---|---|---|
| Language | PL/pgSQL | T-SQL | PL/SQL |
| Create | CREATE OR REPLACE PROCEDURE | CREATE OR ALTER PROCEDURE (2016 SP1+) | CREATE OR REPLACE PROCEDURE |
| Run | CALL proc(...) | EXEC proc ... | EXEC proc(...) or BEGIN proc(...); END; |
| Parameter types | IN, INOUT (OUT from PG 14) | Input, OUTPUT | IN, OUT, IN OUT |
| Raise an error | RAISE EXCEPTION | THROW | RAISE_APPLICATION_ERROR |
| Rows affected | GET DIAGNOSTICS v = ROW_COUNT | @@ROWCOUNT | SQL%ROWCOUNT |

## Example 1 — Procedure with input parameters and validation

Give a percentage raise to every employee of a department, rejecting invalid percentages.

```sql db=postgres
CREATE OR REPLACE PROCEDURE give_raise(p_dept VARCHAR, p_pct NUMERIC)
LANGUAGE plpgsql
AS $$
DECLARE
    v_rows INT;
BEGIN
    IF p_pct <= 0 OR p_pct > 50 THEN
        RAISE EXCEPTION 'Invalid raise percentage: %', p_pct;
    END IF;

    UPDATE employees
    SET    salary = salary * (1 + p_pct / 100)
    WHERE  department = p_dept;

    GET DIAGNOSTICS v_rows = ROW_COUNT;
    RAISE NOTICE '% employee(s) updated', v_rows;
END;
$$;

CALL give_raise('IT', 10);        -- NOTICE: 2 employee(s) updated
CALL give_raise('IT', 80);        -- ERROR: Invalid raise percentage: 80
```

```sql db=sqlserver
CREATE OR ALTER PROCEDURE dbo.give_raise
    @dept VARCHAR(50),
    @pct  DECIMAL(5,2)
AS
BEGIN
    SET NOCOUNT ON;

    IF @pct <= 0 OR @pct > 50
        THROW 50001, 'Invalid raise percentage', 1;

    UPDATE dbo.employees
    SET    salary = salary * (1 + @pct / 100)
    WHERE  department = @dept;

    SELECT @@ROWCOUNT AS employees_updated;
END;
GO

EXEC dbo.give_raise @dept = 'IT', @pct = 10;
```

```sql db=oracle
CREATE OR REPLACE PROCEDURE give_raise (
    p_dept IN VARCHAR2,
    p_pct  IN NUMBER
) AS
BEGIN
    IF p_pct <= 0 OR p_pct > 50 THEN
        RAISE_APPLICATION_ERROR(-20001, 'Invalid raise percentage');
    END IF;

    UPDATE employees
    SET    salary = salary * (1 + p_pct / 100)
    WHERE  department = p_dept;

    DBMS_OUTPUT.PUT_LINE(SQL%ROWCOUNT || ' employee(s) updated');
END;
/

EXEC give_raise('IT', 10);
```

- In SQL Server, SET NOCOUNT ON stops the "n rows affected" messages (less network traffic, and some client libraries misread them).
- Oracle custom error numbers must be between -20000 and -20999.
- The procedure does not COMMIT here — the caller decides when to commit, so the call can be part of a bigger transaction.

## Example 2 — Output parameter

Return the number of employees in a department through a parameter.

```sql db=postgres
-- (INOUT parameter)
CREATE OR REPLACE PROCEDURE dept_headcount(p_dept VARCHAR, INOUT p_count INT DEFAULT NULL)
LANGUAGE plpgsql
AS $$
BEGIN
    SELECT COUNT(*) INTO p_count FROM employees WHERE department = p_dept;
END;
$$;

CALL dept_headcount('IT', NULL);          -- p_count = 2
```

```sql db=sqlserver
-- (OUTPUT parameter)
CREATE OR ALTER PROCEDURE dbo.dept_headcount
    @dept  VARCHAR(50),
    @count INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT @count = COUNT(*) FROM dbo.employees WHERE department = @dept;
END;
GO

DECLARE @n INT;
EXEC dbo.dept_headcount @dept = 'IT', @count = @n OUTPUT;
SELECT @n AS it_headcount;
```

```sql db=oracle
-- (OUT parameter)
CREATE OR REPLACE PROCEDURE dept_headcount (
    p_dept  IN  VARCHAR2,
    p_count OUT NUMBER
) AS
BEGIN
    SELECT COUNT(*) INTO p_count FROM employees WHERE department = p_dept;
END;
/

DECLARE
    v_n NUMBER;
BEGIN
    dept_headcount('IT', v_n);
    DBMS_OUTPUT.PUT_LINE('IT headcount: ' || v_n);
END;
/
```

## Returning a result set (a list of rows)

| Database | How |
|---|---|
| PostgreSQL | Use a function that RETURNS TABLE (see User-Defined Functions), or a procedure with a refcursor INOUT parameter |
| SQL Server | Simply end the procedure with a SELECT — the rows are returned to the caller |
| Oracle | An OUT parameter of type SYS_REFCURSOR (12c+ can also use DBMS_SQL.RETURN_RESULT) |

```sql db=sqlserver
CREATE OR ALTER PROCEDURE dbo.get_dept_employees @dept VARCHAR(50)
AS
BEGIN
    SET NOCOUNT ON;
    SELECT emp_id, name, salary FROM dbo.employees WHERE department = @dept;
END;
GO

-- Oracle
CREATE OR REPLACE PROCEDURE get_dept_employees (
    p_dept IN  VARCHAR2,
    p_rows OUT SYS_REFCURSOR
) AS
BEGIN
    OPEN p_rows FOR
        SELECT emp_id, name, salary FROM employees WHERE department = p_dept;
END;
/
```

## Error handling and transactions inside a procedure

```sql db=sqlserver
-- transfer money safely
CREATE OR ALTER PROCEDURE dbo.transfer_funds
    @from_acc INT, @to_acc INT, @amount DECIMAL(12,2)
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;                 -- any error rolls back the whole transaction
    BEGIN TRY
        BEGIN TRANSACTION;
        UPDATE dbo.accounts SET balance = balance - @amount WHERE account_id = @from_acc;
        UPDATE dbo.accounts SET balance = balance + @amount WHERE account_id = @to_acc;
        COMMIT;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK;
        THROW;                         -- re-raise the original error to the caller
    END CATCH;
END;
```

```sql db=oracle
-- EXCEPTION section
CREATE OR REPLACE PROCEDURE transfer_funds (
    p_from IN NUMBER, p_to IN NUMBER, p_amount IN NUMBER
) AS
BEGIN
    UPDATE accounts SET balance = balance - p_amount WHERE account_id = p_from;
    UPDATE accounts SET balance = balance + p_amount WHERE account_id = p_to;
    COMMIT;
EXCEPTION
    WHEN OTHERS THEN
        ROLLBACK;
        RAISE;                         -- re-raise to the caller
END;
/
```

PostgreSQL: a plpgsql block can have an EXCEPTION WHEN ... THEN section; an error in a procedure called from the application rolls back the whole transaction automatically.

## Calling a procedure from an application (ADO.NET)

```sql
-- C# / ADO.NET (shown as code, not SQL)
using var cmd = new SqlCommand("dbo.give_raise", conn);
cmd.CommandType = CommandType.StoredProcedure;
cmd.Parameters.Add("@dept", SqlDbType.VarChar, 50).Value = "IT";
cmd.Parameters.Add("@pct",  SqlDbType.Decimal).Value = 10m;
cmd.ExecuteNonQuery();
```

Always pass values as parameters — never build the EXEC string by concatenating user input.

## Best practices

- Name procedures consistently (usp_ or a verb: give_raise, get_customer_orders). In SQL Server, never start names with sp_ — SQL Server looks for those in the master database first.
- Validate parameters at the top; raise clear errors.
- Keep procedures set-based — avoid cursors and row-by-row loops.
- Keep transactions short and decide clearly who commits (the procedure or the caller).
- Avoid dynamic SQL; if it is necessary, use sp_executesql with parameters (SQL Server), EXECUTE ... USING (PostgreSQL) or EXECUTE IMMEDIATE ... USING (Oracle).
- Store procedure scripts in source control like application code.
