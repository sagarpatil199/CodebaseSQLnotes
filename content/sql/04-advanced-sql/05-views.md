---
title: "Views"
order: 5
summary: "Saved queries that behave like tables, and materialized views."
difficulty: intermediate
minutes: 3
tags: ["view", "materialized view"]
---
A view is a saved SELECT that behaves like a table.

```sql
CREATE VIEW v_it_employees AS
SELECT emp_id, name, salary
FROM   employees
WHERE  department = 'IT';

SELECT * FROM v_it_employees;
```

- A normal view stores no data; the query runs each time.
- Uses: hide complexity, expose only some columns (security), give reports a stable interface.
- Materialized views store the result and must be refreshed: PostgreSQL and Oracle (CREATE MATERIALIZED VIEW); SQL Server uses indexed views.
