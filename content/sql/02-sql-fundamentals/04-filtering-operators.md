---
title: "Filtering Operators"
order: 4
summary: "Comparison, BETWEEN, IN, AND/OR/NOT precedence and LIKE pattern matching."
difficulty: beginner
minutes: 4
tags: ["where", "like", "between"]
takeaways:
  - "Use half-open ranges (>= start AND < next) for dates."
  - "NOT also removes rows where the column is NULL."
  - "AND is evaluated before OR — use parentheses."
  - "A leading % in LIKE cannot use a normal index."
---
## Comparison operators

| Operator | Meaning | Example |
|---|---|---|
| = | Equal | department = 'IT' |
| <> or != | Not equal | department <> 'HR' |
| > / < | Greater / less than | salary > 50000 |
| >= / <= | Greater or equal / less or equal | salary >= 50000 |
| BETWEEN a AND b | Inclusive range (a and b included) | salary BETWEEN 45000 AND 55000 |
| IN (list) | Matches any value in the list | department IN ('IT', 'HR') |
| LIKE | Pattern match | name LIKE 'S%' |
| IS NULL / IS NOT NULL | Missing / present value | department IS NULL |

Comparisons return TRUE, FALSE or UNKNOWN (when a NULL is involved).

## BETWEEN

```sql
SELECT * FROM employees WHERE salary BETWEEN 45000 AND 55000;
-- same as: salary >= 45000 AND salary <= 55000
```

:::warning
Dates with a time part: BETWEEN '2024-01-01' AND '2024-12-31' misses everything after midnight on 31 December for DATETIME / TIMESTAMP columns and for every Oracle DATE. Use a half-open range instead — it is correct for all date types and uses indexes well:
:::

```sql
SELECT * FROM employees
WHERE  hire_date >= DATE '2024-01-01'
  AND  hire_date <  DATE '2025-01-01';      -- SQL Server: '2024-01-01' and '2025-01-01'
```

BETWEEN on text depends on the collation (upper/lower case, accents), so avoid it for text ranges.

## IN

```sql
SELECT * FROM employees WHERE department IN ('IT', 'HR', 'Finance');
```

IN is shorter and clearer than several OR conditions. NOT IN must be used carefully with NULLs — see Module 3, Working with NULL.

## Logical operators: AND, OR, NOT

| Operator | Row returned when |
|---|---|
| AND | All conditions are TRUE |
| OR | At least one condition is TRUE |
| NOT | The condition is FALSE (NOT UNKNOWN is still UNKNOWN) |

```sql runnable title="Try it — precedence with AND / OR"
SELECT name, department, salary
FROM   employees
WHERE  (department = 'IT' AND salary > 55000)
   OR  department = 'Finance';
```

```sql
SELECT * FROM employees WHERE department = 'IT' AND salary > 55000;
SELECT * FROM employees WHERE department = 'HR' OR department = 'Finance';
SELECT * FROM employees WHERE NOT department = 'IT';
SELECT * FROM employees WHERE salary NOT BETWEEN 45000 AND 55000;
```

:::warning
NOT department = 'IT' does not return Kavya, whose department is NULL, because NULL = 'IT' is UNKNOWN and NOT UNKNOWN is still UNKNOWN. To include her: WHERE department <> 'IT' OR department IS NULL.
:::

**Operator precedence:** NOT is evaluated first, then AND, then OR.

```sql
WHERE department = 'IT' OR department = 'HR' AND salary > 50000
-- is read as:
WHERE department = 'IT' OR (department = 'HR' AND salary > 50000)
```

Always use parentheses when mixing AND and OR:

```sql
SELECT * FROM employees
WHERE  (department = 'IT' AND salary > 50000)
   OR  department = 'Finance';
```

## Pattern matching with LIKE

| Wildcard | Meaning | Example | Matches |
|---|---|---|---|
| % | Any number of characters (including none) | 'S%' | Sneha |
| _ | Exactly one character | '_riya' | Priya |

```sql
SELECT * FROM employees WHERE name LIKE 'S%';            -- starts with S
SELECT * FROM employees WHERE email LIKE '%@gmail.com';  -- ends with @gmail.com
SELECT * FROM employees WHERE name LIKE '%av%';          -- contains "av"
SELECT * FROM employees WHERE name LIKE '_riya';         -- one character + "riya"
SELECT * FROM employees WHERE name NOT LIKE 'A%';
```

- Case sensitivity follows the database rules above. PostgreSQL also has ILIKE for case-insensitive matching.
- To search for a literal % or _, use an escape character: LIKE '50\%%' ESCAPE '\'.
- A pattern that starts with % (LIKE '%av%') cannot use a normal index and scans the whole table. For large tables use full-text search (SQL Server), a trigram index (PostgreSQL) or Oracle Text.
