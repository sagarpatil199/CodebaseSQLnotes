---
title: "Transactions"
order: 9
summary: "ACID, COMMIT and ROLLBACK, isolation levels, locking, blocking and deadlocks."
difficulty: advanced
minutes: 4
tags: ["transaction", "acid", "isolation", "deadlock"]
takeaways:
  - "A transaction succeeds or fails as one unit."
  - "PostgreSQL and Oracle readers never block writers; SQL Server does unless RCSI is on."
  - "Avoid NOLOCK on financial data."
  - "Prevent deadlocks by accessing rows in the same order and keeping transactions short."
---
A transaction is a group of statements that must succeed or fail together.

```diagram
{"name": "transaction-flow", "props": {}}
```

```sql
-- Transfer 5000 from account 1 to account 2
-- SQL Server: BEGIN TRANSACTION;   Oracle: a transaction starts automatically
BEGIN;
UPDATE accounts SET balance = balance - 5000 WHERE account_id = 1;
UPDATE accounts SET balance = balance + 5000 WHERE account_id = 2;
COMMIT;                                -- or ROLLBACK; to undo both
```

## ACID properties

| Property | Meaning |
|---|---|
| Atomicity | All statements succeed, or none take effect |
| Consistency | The data moves from one valid state to another (constraints hold) |
| Isolation | Concurrent transactions do not see each other's unfinished work |
| Durability | Once committed, the change survives a crash |

## Isolation levels

| Level | Dirty read | Non-repeatable read | Phantom read |
|---|---|---|---|
| READ UNCOMMITTED | Possible | Possible | Possible |
| READ COMMITTED | Prevented | Possible | Possible |
| REPEATABLE READ | Prevented | Prevented | Possible |
| SERIALIZABLE | Prevented | Prevented | Prevented |

| | PostgreSQL | SQL Server | Oracle |
|---|---|---|---|
| Default level | READ COMMITTED | READ COMMITTED | READ COMMITTED |
| How reads work | Row versions (MVCC): readers and writers do not block each other | Locks by default (readers wait for writers), unless READ_COMMITTED_SNAPSHOT is on (it is on by default in Azure SQL Database) | Row versions from undo data: readers and writers do not block each other |
| Dirty reads possible | No | Yes, with READ UNCOMMITTED or the NOLOCK hint | No |

- SAVEPOINT name lets you roll back part of a transaction: ROLLBACK TO SAVEPOINT name (SQL Server: SAVE TRANSACTION name / ROLLBACK TRANSACTION name).
- Keep transactions short: locks are held until COMMIT or ROLLBACK.
- Avoid the NOLOCK hint on financial data: it can read uncommitted data, and can read a row twice or miss it.

Error handling:

```sql db=sqlserver
SET XACT_ABORT ON;
BEGIN TRY
    BEGIN TRANSACTION;
    UPDATE accounts SET balance = balance - 5000 WHERE account_id = 1;
    UPDATE accounts SET balance = balance + 5000 WHERE account_id = 2;
    COMMIT;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK;
    THROW;
END CATCH;
```

PostgreSQL (PL/pgSQL) and Oracle (PL/SQL) use an EXCEPTION section inside a BEGIN ... END block.

## Locking, blocking and deadlocks

| Term | Meaning |
|---|---|
| Lock | A database marks a row, page or table as in use, so other transactions cannot change it at the same time |
| Shared lock (S) | Taken for reading (in SQL Server's default mode); many readers can hold it together |
| Exclusive lock (X) | Taken for writing; nobody else can write (or, in SQL Server's locking mode, read) the locked rows |
| Blocking | Transaction B waits because transaction A holds a lock it needs. Normal, but long blocking means long transactions |
| Deadlock | A waits for B while B waits for A — neither can continue. The database detects it and kills one transaction (the "victim"), which gets an error |
| Lock escalation | SQL Server replaces thousands of row locks with one table lock to save memory |

**Deadlock example**

| Time | Session 1 | Session 2 |
|---|---|---|
| 1 | UPDATE accounts ... WHERE account_id = 1 (locks row 1) | |
| 2 | | UPDATE accounts ... WHERE account_id = 2 (locks row 2) |
| 3 | UPDATE accounts ... WHERE account_id = 2 (waits for session 2) | |
| 4 | | UPDATE accounts ... WHERE account_id = 1 (waits for session 1) — deadlock |

**How to prevent deadlocks**

- Access tables and rows in the same order everywhere (for example always update the smaller account_id first).
- Keep transactions short; never wait for user input inside a transaction.
- Index the columns used in WHERE so fewer rows are locked.
- Use row-versioning isolation where suitable (SQL Server READ_COMMITTED_SNAPSHOT; PostgreSQL and Oracle already use it).
- Retry the transaction in the application when a deadlock error occurs (SQL Server error 1205, Oracle ORA-00060, PostgreSQL SQLSTATE 40P01).

**Locking rows you are about to update ("pessimistic locking")**

```sql
-- PostgreSQL / Oracle
SELECT balance FROM accounts WHERE account_id = 1 FOR UPDATE;

-- SQL Server
SELECT balance FROM accounts WITH (UPDLOCK, ROWLOCK) WHERE account_id = 1;
```

Finding blocking: SQL Server sys.dm_exec_requests (blocking_session_id) or sp_who2; PostgreSQL pg_stat_activity and pg_locks; Oracle V$SESSION (BLOCKING_SESSION).
