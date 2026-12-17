---
title: "SQL Syntax Rules"
order: 3
summary: "Statement structure, logical processing order, case sensitivity, quotes and identifiers."
difficulty: beginner
minutes: 3
tags: ["syntax", "execution order"]
takeaways:
  - "SQL is processed FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT."
  - "That is why a column alias cannot be used in WHERE."
  - "Keywords are case-insensitive, but data comparisons may not be."
  - "Use single quotes for text and unquoted snake_case for names."
---
## Basic statement structure

```sql
SELECT column1, column2
FROM   table_name
WHERE  condition
GROUP  BY column1
HAVING group_condition
ORDER  BY column1;
```

## Written order vs logical (execution) order

SQL is written in one order but processed in another. This explains many rules (for example why a column alias cannot be used in WHERE).

```diagram
{"name": "query-order", "props": {}}
```

| Step | Clause | What happens |
|---|---|---|
| 1 | FROM / JOIN | Build the set of rows from tables |
| 2 | WHERE | Filter individual rows |
| 3 | GROUP BY | Form groups |
| 4 | HAVING | Filter groups |
| 5 | SELECT | Compute expressions, aliases and window functions |
| 6 | DISTINCT | Remove duplicate rows |
| 7 | ORDER BY | Sort (aliases can be used here) |
| 8 | OFFSET / FETCH / TOP / LIMIT | Return only the requested rows |

## Keywords and case sensitivity

- SQL keywords (SELECT, FROM, WHERE…) are not case-sensitive. Convention: write keywords in UPPERCASE.
- **Data comparisons can be case-sensitive**, depending on the database:

| Does name = 'aarav' match 'Aarav'? | PostgreSQL | SQL Server | Oracle |
|---|---|---|---|
| Default behaviour | No (case-sensitive) | Yes (default collation is case-insensitive) | No (case-sensitive) |
| Case-insensitive search | ILIKE, or LOWER(name) = 'aarav' | Default | UPPER(name) = 'AARAV' |

## Semicolons

End every statement with a semicolon. PostgreSQL (psql) and Oracle (SQL*Plus) need it to know where a statement ends. SQL Server tolerates missing semicolons, but the statement before a WITH (CTE) and every MERGE must end with one — so always use it.

## Text and identifiers

- Text (string) values use **single quotes**: 'Mumbai'. To include a quote inside text, double it: 'D''Souza'.
- Date values: use an unambiguous format. PostgreSQL and Oracle: DATE '2026-02-14'. SQL Server: '2026-02-14' or '20260214'.
- Identifiers (table and column names) should start with a letter and use letters, digits and underscores: hire_date, not "Hire Date".
- Names with spaces are possible only when quoted ("Hire Date" in PostgreSQL/Oracle, [Hire Date] in SQL Server), but avoid them.
- Unquoted names are folded: PostgreSQL to lowercase, Oracle to UPPERCASE. A quoted name becomes case-sensitive. Best practice: lowercase snake_case, never quoted.

## Comments

```sql
-- single-line comment
/* multi-line
   comment */
```

## SQL is declarative

You tell the database **what** you want, not **how** to get it. The optimizer decides the fastest method (which index to use, which join algorithm, and so on).

```sql
SELECT * FROM orders WHERE amount > 2000;
```
