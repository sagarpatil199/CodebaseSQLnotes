---
title: "Cursors"
order: 13
summary: "Row-by-row processing, its lifecycle, and why set-based SQL is usually better."
difficulty: advanced
minutes: 3
tags: ["cursor"]
takeaways:
  - "Lifecycle: DECLARE, OPEN, FETCH, CLOSE, DEALLOCATE."
  - "A single UPDATE is usually 10–100× faster than a cursor."
---
A **cursor** processes the rows of a query **one at a time**. SQL is designed to work on whole sets, so cursors are slow; use them only when row-by-row work is unavoidable (for example calling a procedure or sending one e-mail per row).

```sql db=sqlserver
-- print each IT employee's name and salary
DECLARE @name VARCHAR(50), @salary DECIMAL(10,2);

DECLARE emp_cur CURSOR LOCAL FAST_FORWARD FOR
    SELECT name, salary FROM dbo.employees WHERE department = 'IT';

OPEN emp_cur;
FETCH NEXT FROM emp_cur INTO @name, @salary;
WHILE @@FETCH_STATUS = 0
BEGIN
    PRINT @name + ' earns ' + CAST(@salary AS VARCHAR(20));
    FETCH NEXT FROM emp_cur INTO @name, @salary;
END;
CLOSE emp_cur;
DEALLOCATE emp_cur;
```

```sql db=oracle
-- cursor FOR loop (opens, fetches and closes automatically)
BEGIN
    FOR r IN (SELECT name, salary FROM employees WHERE department = 'IT') LOOP
        DBMS_OUTPUT.PUT_LINE(r.name || ' earns ' || r.salary);
    END LOOP;
END;
/
```

```sql db=postgres
-- FOR loop over a query inside PL/pgSQL
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN SELECT name, salary FROM employees WHERE department = 'IT' LOOP
        RAISE NOTICE '% earns %', r.name, r.salary;
    END LOOP;
END;
$$;
```

Cursor lifecycle: **DECLARE → OPEN → FETCH (loop) → CLOSE → DEALLOCATE**.

:::warning
Before writing a cursor, ask: can this be one UPDATE / INSERT ... SELECT / MERGE? "Give every IT employee a 10% raise" is one UPDATE, not a cursor. A set-based statement is usually 10–100 times faster.
:::
