---
title: "Set Operators"
order: 2
summary: "UNION, UNION ALL, INTERSECT and EXCEPT/MINUS — combining query results vertically."
difficulty: intermediate
minutes: 3
tags: ["union", "intersect", "except"]
takeaways:
  - "Queries must have the same number of compatible columns."
  - "UNION removes duplicates; UNION ALL is faster."
  - "Order is never guaranteed without a final ORDER BY."
---
Set operators combine the results of two queries vertically (one result below the other).

```diagram
{"name": "set-operators", "props": {}}
```

Rules:

- Both queries must return the same number of columns, in the same order, with compatible data types.
- Column names in the result come from the first query.
- ORDER BY can appear only once, at the very end, and sorts the combined result.
- The output order is never guaranteed without ORDER BY (duplicate removal may use hashing, not sorting).

| Query A | Query B |
|---|---|
| Alice, Bob, John | Bob, John, Mary |

| Operator | Result | Duplicates |
|---|---|---|
| UNION | Alice, Bob, John, Mary | Removed |
| UNION ALL | Alice, Bob, John, Bob, John, Mary | Kept (fastest — no duplicate check) |
| INTERSECT | Bob, John | Removed |
| EXCEPT (MINUS in Oracle) | Alice | Removed; A minus B, so the order of the queries matters |

```sql
SELECT name FROM table_a
UNION
SELECT name FROM table_b
ORDER BY name;
```

- Use UNION ALL whenever duplicates are impossible or acceptable — it avoids the cost of removing duplicates.
- Oracle uses MINUS; Oracle 21c and later also accept EXCEPT. PostgreSQL and SQL Server use EXCEPT.
- Set operators treat two NULLs as equal (a NULL row in both queries counts as common).
