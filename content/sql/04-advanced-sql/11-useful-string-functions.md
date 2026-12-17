---
title: "Useful String Functions"
order: 11
summary: "Concatenation, length, substring, trim, pad and string aggregation compared."
difficulty: intermediate
minutes: 3
tags: ["strings"]
---
| Task | PostgreSQL | SQL Server | Oracle |
|---|---|---|---|
| Concatenate | a || b, CONCAT(a, b) | a + b, CONCAT(a, b) | a || b, CONCAT(a, b) (two arguments) |
| Length | LENGTH(s) | LEN(s) (ignores trailing spaces) | LENGTH(s) |
| Substring | SUBSTRING(s, 1, 3) | SUBSTRING(s, 1, 3) | SUBSTR(s, 1, 3) |
| Find position | POSITION('a' IN s) | CHARINDEX('a', s) | INSTR(s, 'a') |
| Upper / lower case | UPPER, LOWER | UPPER, LOWER | UPPER, LOWER |
| Trim spaces | TRIM(s) | TRIM(s) (2017+) | TRIM(s) |
| Replace | REPLACE(s, 'a', 'b') | REPLACE(s, 'a', 'b') | REPLACE(s, 'a', 'b') |
| Pad on the left | LPAD(s, 5, '0') | RIGHT('00000' + s, 5) | LPAD(s, 5, '0') |
| Join rows into a list | STRING_AGG(name, ', ') | STRING_AGG(name, ', ') (2017+) | LISTAGG(name, ', ') WITHIN GROUP (ORDER BY name) |
