---
title: "Security"
order: 2
summary: "SQL injection, least privilege, encryption and PCI DSS rules for card data."
difficulty: intermediate
minutes: 3
tags: ["sql injection", "encryption"]
takeaways:
  - "Parameterized queries prevent SQL injection."
  - "Give every account only the permissions it needs."
  - "Never store full card numbers or CVV."
---
## SQL injection

SQL injection happens when user input is concatenated into a SQL string, so the attacker can change the query:

```sql
-- Input: ' OR '1'='1    produces:
SELECT * FROM users WHERE username = '' OR '1'='1';     -- returns every user
```

Prevention:

- Always use parameterized queries / prepared statements (for example SqlCommand with SqlParameter in ADO.NET, bind variables in Oracle).
- Use stored procedures with parameters — but never build dynamic SQL from raw input inside them (in SQL Server use sp_executesql with parameters).
- Validate input (type, length, allowed values).
- Give the application account the minimum permissions it needs.

## Principle of least privilege

Every user and application gets only the permissions needed for its job — the application login gets SELECT/INSERT on specific tables or EXECUTE on procedures, never db_owner, sysadmin or DBA. Use separate accounts for reporting, the application and administration.

## Encryption

| Type | What it protects | Examples |
|---|---|---|
| Encryption at rest (TDE) | Data files and backups on disk | SQL Server TDE, Oracle TDE (PostgreSQL: disk or file-system encryption, or vendor builds) |
| Encryption in transit | Data travelling over the network | TLS/SSL connections |
| Column-level encryption | Specific sensitive columns | SQL Server Always Encrypted, PostgreSQL pgcrypto, Oracle TDE column encryption |
| Hashing | Passwords (cannot be decrypted) | Store a salted hash (bcrypt, Argon2), never the password |

For payment cards (PCI DSS): never store the full card number in plain text and never store the CVV. Store a token plus the last four digits.

Other measures: auditing (who changed what), data masking for non-production copies, and regular patching.
