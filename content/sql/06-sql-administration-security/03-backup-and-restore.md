---
title: "Backup and Restore"
order: 3
summary: "Full, differential and log backups, recovery models, RPO and RTO."
difficulty: intermediate
minutes: 3
tags: ["backup", "restore"]
takeaways:
  - "Restore order: full → differential → each log backup."
  - "An untested backup cannot be trusted."
---
## Backup types (SQL Server terms)

| Backup | Contains | Use |
|---|---|---|
| Full | The whole database | Base of every restore; e.g. weekly |
| Differential | Changes since the last full backup | Shorter restore chain; e.g. daily |
| Transaction log | Log records since the last log backup | Point-in-time recovery; e.g. every 15 minutes |

```sql db=sqlserver
BACKUP DATABASE company_db TO DISK = 'D:\Backup\company_db_full.bak';
BACKUP DATABASE company_db TO DISK = 'D:\Backup\company_db_diff.bak' WITH DIFFERENTIAL;
BACKUP LOG      company_db TO DISK = 'D:\Backup\company_db_log.trn';

RESTORE DATABASE company_db FROM DISK = 'D:\Backup\company_db_full.bak' WITH NORECOVERY;
RESTORE DATABASE company_db FROM DISK = 'D:\Backup\company_db_diff.bak' WITH NORECOVERY;
RESTORE LOG      company_db FROM DISK = 'D:\Backup\company_db_log.trn'  WITH RECOVERY;
```

Restore order: last full → last differential → every log backup after it, in sequence. WITH NORECOVERY keeps the database ready for the next file; WITH RECOVERY on the last file brings it online.

## Recovery models (SQL Server)

| Model | Log backups | Point-in-time restore | Use |
|---|---|---|---|
| SIMPLE | Not possible (log space is reused automatically) | No — only to the last full or differential backup | Development, data that can be reloaded |
| FULL | Required (otherwise the log keeps growing) | Yes | Production |
| BULK_LOGGED | Required | Limited during bulk operations | Temporarily during large bulk loads |

Other databases:

| | Logical backup (objects and data as SQL/dump) | Physical backup | Point-in-time recovery |
|---|---|---|---|
| PostgreSQL | pg_dump / pg_restore | pg_basebackup | Base backup + WAL archiving |
| Oracle | Data Pump (expdp / impdp) | RMAN | RMAN with archived redo logs |

Two numbers define a backup strategy: RPO (Recovery Point Objective — how much data loss is acceptable) and RTO (Recovery Time Objective — how long the restore may take). A backup that has never been test-restored should not be trusted.
