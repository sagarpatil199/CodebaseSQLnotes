---
title: "Working with JSON"
order: 15
summary: "Reading and producing JSON in PostgreSQL, SQL Server and Oracle."
difficulty: advanced
minutes: 3
tags: ["json"]
---
Modern applications (.NET, Java, Node APIs) often send or store JSON, so JSON functions are now common in interviews.

```sql
-- Sample JSON stored in a column: {"city": "Pune", "skills": ["SQL", "C#"], "exp": 3}

-- PostgreSQL (use the JSONB type)
SELECT profile ->> 'city'                 AS city,          -- text value
       (profile ->> 'exp')::INT           AS years,
       profile -> 'skills' ->> 0          AS first_skill
FROM   candidates
WHERE  profile @> '{"city": "Pune"}';     -- containment; can use a GIN index

-- SQL Server (JSON stored in NVARCHAR(MAX))
SELECT JSON_VALUE(profile, '$.city')               AS city,
       CAST(JSON_VALUE(profile, '$.exp') AS INT)   AS years,
       JSON_VALUE(profile, '$.skills[0]')          AS first_skill
FROM   dbo.candidates
WHERE  ISJSON(profile) = 1 AND JSON_VALUE(profile, '$.city') = 'Pune';

-- SQL Server: turn a JSON array into rows (common for bulk API input)
SELECT * FROM OPENJSON(N'[{"id":1,"name":"Amit"},{"id":2,"name":"Riya"}]')
WITH (id INT '$.id', name VARCHAR(50) '$.name');

-- Oracle 12c+
SELECT JSON_VALUE(profile, '$.city') AS city
FROM   candidates
WHERE  JSON_EXISTS(profile, '$.skills');
```

Producing JSON from rows: PostgreSQL json_agg / row_to_json; SQL Server FOR JSON PATH; Oracle JSON_OBJECT / JSON_ARRAYAGG.

:::note
Store data in proper columns when you query it often; keep JSON for flexible or rarely-filtered attributes.
:::
