---
title: "Indexing, Query Plans and Presenting the Project"
order: 7
summary: "Read real query plans, see why the (card_id, txn_ts) index matters, plan for 500 million rows, and present this project confidently in an interview."
difficulty: advanced
minutes: 12
tags: ["project", "banking", "performance", "indexes", "execution plan", "interview"]
takeaways:
  - "Read the plan before tuning: SEARCH / Index Seek is a targeted lookup; SCAN reads everything."
  - "A composite index is used from the left: (card_id, txn_ts) helps card + date filters, not category filters."
  - "Wrapping a column in a function usually stops the index from being used for that column."
  - "At bank scale, partition transactions by month and archive old partitions."
related: ["sql/sql-for-data-engineering/performance-optimization", "sql/top-sql-interview-questions-24-years-experience/how-to-answer-in-an-interview"]
---

## Reading a plan in the browser

SQLite's `EXPLAIN QUERY PLAN` shows how a query will be executed. The `detail` column is what to read:

| What you see | Meaning |
|---|---|
| SEARCH … USING INDEX ix (col=? AND …) | Jumps into the index using those columns — the fast case |
| SEARCH … USING COVERING INDEX | Everything the query needs is in the index; the table is not touched |
| SCAN table | Reads every row |
| SCAN table USING INDEX ix | Reads every entry of an index, usually just to get rows in sorted order |

### 1. The statement-history query — a perfect seek

```sql runnable title="Try it — plan for one card's statement period" dataset=bank
-- Does the statement-history query use the index? Read the plan.
EXPLAIN QUERY PLAN
SELECT txn_ts, amount, merchant_name
FROM   transactions
WHERE  card_id = 5
  AND  txn_ts >= '2026-11-13' AND txn_ts < '2026-12-13';
```

The plan says `SEARCH transactions USING INDEX ix_txn_card_ts (card_id=? AND txn_ts>? AND txn_ts<?)`: both columns of the index are used, so only that card's rows for that month are read.

### 2. Same question, function on the column

```sql runnable title="Try it — strftime() hides txn_ts from the index" dataset=bank
-- Same question, but the date filter wraps txn_ts in a function
EXPLAIN QUERY PLAN
SELECT txn_ts, amount, merchant_name
FROM   transactions
WHERE  card_id = 5
  AND  strftime('%Y-%m', txn_ts) = '2026-11';
```

Now it is `(card_id=?)` only. The index still finds the card, but then every one of that card's transactions has to be read to evaluate `strftime`. On a card with years of history, that is thousands of rows instead of thirty.

### 3. Filtering on a column the index does not start with

```sql runnable title="Try it — no index starts with merchant_category" dataset=bank
-- No index starts with merchant_category, so this must read the whole table
EXPLAIN QUERY PLAN
SELECT card_id, SUM(amount)
FROM   transactions
WHERE  merchant_category = 'TRAVEL'
GROUP  BY card_id;
```

`SCAN transactions USING INDEX ix_txn_card_ts` means the whole index is read; SQLite only uses it to get rows already sorted by card_id for the GROUP BY. Now add an index that starts with the filter column and also carries the other columns the query needs:

```sql runnable title="Try it — a covering index fixes it" dataset=bank
-- Add an index that starts with the filter column and carries the other columns
CREATE INDEX IF NOT EXISTS ix_txn_category
    ON transactions (merchant_category, card_id, amount);

EXPLAIN QUERY PLAN
SELECT card_id, SUM(amount)
FROM   transactions
WHERE  merchant_category = 'TRAVEL'
GROUP  BY card_id;
```

The plan becomes `SEARCH transactions USING COVERING INDEX ix_txn_category (merchant_category=?)`.

:::warning Indexes are not free
Every index slows down INSERT, UPDATE and DELETE and uses storage. A card transactions table receives thousands of inserts per second, so add an index only for a query that runs often and matters. The category report runs once a day and could run on a reporting replica instead.
:::

## Looking at plans in the real databases

```sql db=postgres
EXPLAIN (ANALYZE, BUFFERS)
SELECT txn_ts, amount, merchant_name
FROM   transactions
WHERE  card_id = 5
  AND  txn_ts >= DATE '2026-11-13' AND txn_ts < DATE '2026-12-13';
-- Look for: Index Scan / Index Only Scan using ix_txn_card_ts.
-- On the tiny sample data PostgreSQL may choose a Seq Scan, because reading
-- one 8 KB page is cheaper than using an index; with real volumes it switches.
```

```sql db=sqlserver
SET STATISTICS IO, TIME ON;     -- or press Ctrl+M in SSMS for the actual plan
SELECT txn_ts, amount, merchant_name
FROM   dbo.transactions
WHERE  card_id = 5
  AND  txn_ts >= '2026-11-13' AND txn_ts < '2026-12-13';
-- Look for: Clustered Index Seek on cx_txn_card_ts, and low logical reads
```

```sql db=oracle
EXPLAIN PLAN FOR
SELECT txn_ts, amount, merchant_name
FROM   transactions
WHERE  card_id = 5
  AND  txn_ts >= DATE '2026-11-13' AND txn_ts < DATE '2026-12-13';

SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY);
-- Look for: INDEX RANGE SCAN on IX_TXN_CARD_TS
```

## Planning for bank scale

A mid-size Indian bank issues millions of cards; transactions grow by hundreds of millions of rows a year. The design scales like this:

| Concern | Approach |
|---|---|
| Huge transactions table | Partition by month on txn_ts (range partitioning); queries for one statement touch one or two partitions |
| Old data | Detach or archive partitions older than the retention period that regulation and bank policy require |
| Reports slowing down OLTP | Run analytics on a read replica or a data warehouse (Azure Synapse, Databricks) loaded by ETL |
| Live balance view getting slow | Maintain a per-card summary table updated by the statement job, or a materialized view |
| Fraud checks | Real-time rules in the authorisation service; SQL jobs like this lesson's run in near real time on recent partitions |

## Presenting this project in an interview

A strong two-minute answer to "tell me about a project you built":

1. **Problem.** "A credit card system for a bank: cards, monthly statements, payments, rewards and fraud monitoring."
2. **Design.** "Five tables with named constraints. No raw card numbers, only a token and the last four digits. Money in DECIMAL. Statements stored as snapshots."
3. **Hard queries.** "Gaps and islands for consecutive missed payments, window-frame baselines for spending spikes, and a self-join for impossible travel."
4. **Correctness under load.** "The authorisation procedure locks the card row with FOR UPDATE / UPDLOCK so two swipes cannot spend the same limit. Limit changes are audited by a trigger."
5. **Performance.** "Composite index on (card_id, txn_ts); I checked the plans to confirm index seeks; at scale I would partition by month."
6. **Portability.** "I wrote it for PostgreSQL, SQL Server and Oracle and know where the syntax differs."

:::tip Make it yours
Put the scripts from this module on GitHub with a README and the ER diagram. Interviewers at banks and fintechs often ask you to open it and explain one query line by line, so practise that out loud.
:::

## Interview questions

:::qa What is a covering index?
An index that contains every column a query needs, either in the key or as included columns, so the database answers the query from the index alone without visiting the table rows. In SQL Server and PostgreSQL you add the extra columns with INCLUDE; in Oracle and SQLite you add them to the end of the key.
:::

:::qa Why does the column order in (card_id, txn_ts) matter?
A composite index is sorted by the first column, then by the second within each first value. It can find "card 5" quickly, and "card 5 between two dates" quickly, but it cannot jump to "all rows between two dates" across every card, because those rows are spread through the whole index. Put equality-filtered columns first, then the range column.
:::

:::qa How would you partition the transactions table, and what is the catch?
Range-partition by month on txn_ts. Queries that filter on txn_ts read only the matching partitions (partition pruning), and old months can be archived by detaching a partition instead of a huge DELETE. The catch: queries that do not filter on txn_ts must check every partition, and unique constraints usually have to include the partition key.
:::
