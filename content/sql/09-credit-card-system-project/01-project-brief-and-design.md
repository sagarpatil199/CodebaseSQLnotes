---
title: "Project Brief and Database Design"
order: 1
summary: "The business problem, the five tables, the keys between them and the design rules a bank expects you to follow."
difficulty: intermediate
minutes: 8
tags: ["project", "banking", "credit card", "er diagram", "design"]
takeaways:
  - "Start from business questions, not tables: each question tells you which columns and keys you need."
  - "Never store a full card number. Store a token from the card vault plus the last 4 digits."
  - "Store money as DECIMAL / NUMERIC, never FLOAT, and keep amounts positive with a type column."
  - "A statement is a stored snapshot. Recalculating old statements from transactions would change history."
  - "Named constraints (pk_, fk_, uq_, ck_) make errors readable and migrations safe."
related: ["sql/sql-for-data-engineering/data-modeling", "sql/real-world-sql-projects/financial-transaction-analysis-banking-credit-cards"]
---

## The brief

**CodeBase Bank** (a made-up bank used for practice) issues Visa, Mastercard and RuPay credit cards. The cards team, the collections team and the fraud team all work from one database. Over the next six lessons you will build that database and answer the questions each team asks every day.

Every query in this project runs in your browser against the same sample data: 8 customers, 8 cards, 58 monthly statements, 178 transactions and 51 reward-point entries, from June to December 2026. In this dataset, **today is 16 December 2026**.

:::note What you will be able to show in an interview
A complete, realistic project you designed yourself: an ER diagram, CREATE TABLE scripts with named constraints for PostgreSQL, SQL Server and Oracle, and answers to real business questions using joins, window functions, a transactional stored procedure and an audit trigger.
:::

## Business questions drive the design

| Team | Question | What it needs in the data |
|---|---|---|
| Cards | Who holds which card, and how much of the limit is used? | customers → credit_cards; a live balance per card |
| Cards | Approve or decline this purchase right now | card status, credit limit, current balance, row locking |
| Collections | Which statements are due, and who missed 3 payments in a row? | one row per card per billing cycle, with a status |
| Fraud | Which purchases are unusual for this card? | timestamp, amount, city, country, channel per transaction |
| Rewards | Whose points expire in the next 90 days? | points per earning event, with an expiry date |
| Audit | Who changed a credit limit, and when? | an audit table filled by a trigger |

## The entities and how they connect

Click a table to see its role and relationships.

```diagram
{"name": "er-diagram", "props": {}}
```

The fifth table, **rewards_points**, hangs off credit_cards (and optionally off the statement that earned the points). It is left out of the diagram to keep it readable.

| Table | Grain (one row is…) | Primary key | Foreign keys |
|---|---|---|---|
| customers | one person | customer_id | — |
| credit_cards | one card | card_id | customer_id → customers |
| billing_statements | one card for one billing cycle | statement_id | card_id → credit_cards |
| transactions | one purchase, refund, payment or cash withdrawal | txn_id | card_id → credit_cards |
| rewards_points | one batch of earned points | reward_id | card_id → credit_cards, statement_id → billing_statements |

:::definition Grain
The grain of a table is what exactly one row represents. Decide it first. Most reporting bugs come from joining tables of different grain and summing twice.
:::

## Design rules a bank will check

1. **No raw card numbers.** The full 16-digit card number (PAN) is kept by a separate, PCI-DSS controlled card vault. This database stores only `card_token` (unique) and `card_last4` for display.
2. **Money is exact.** `NUMERIC(12,2)` in PostgreSQL, `DECIMAL(12,2)` in SQL Server, `NUMBER(12,2)` in Oracle. FLOAT rounding errors are not acceptable in a ledger.
3. **Amounts are always positive.** `txn_type` (PURCHASE, REFUND, PAYMENT, CASH_ADVANCE) decides whether a row adds to or reduces the balance. A CHECK constraint enforces `amount > 0`.
4. **Status columns use a fixed list.** CHECK constraints such as `card_status IN ('ACTIVE','BLOCKED','CLOSED')` stop typos like 'Actve' from ever being saved.
5. **Statements are snapshots.** `closing_balance` and `minimum_due` are stored when the statement is generated, because that is what the customer was told. It is deliberate denormalization.
6. **Name every constraint.** `ck_cards_limit` in an error message tells support exactly which rule failed.
7. **Index the access path.** Almost every query reads "transactions of card X between two dates", so `(card_id, txn_ts)` is the most important index.

:::warning Common design mistakes
Storing the card number in plain text, using FLOAT for money, storing negative amounts for refunds, and keeping a single "balance" column on credit_cards that is updated by hand. That column drifts out of sync. This project calculates the live balance in a view instead.
:::

## Statement statuses

A billing cycle moves through these states. The collections queries later depend on them.

| Status | Meaning |
|---|---|
| UPCOMING | A future cycle, created in advance |
| OPEN | The current cycle, still collecting transactions |
| DUE | Statement generated, due date not reached yet |
| PAID_FULL | Total amount due was paid by the due date |
| MIN_PAID | At least the minimum due was paid, but not the full amount |
| UNDERPAID | Something was paid, but less than the minimum due |
| MISSED | Nothing was paid by the due date |

## Interview questions on the design

:::qa Why not store the full card number with encryption?
Because any system that stores or can decrypt card numbers falls inside PCI-DSS scope, which means heavy audits and risk. Banks keep card numbers only in a dedicated vault and pass a token everywhere else. The token is unique, so it can be a UNIQUE key, and the last 4 digits are enough for display and customer support.
:::

:::qa Why is closing_balance stored if it can be calculated from transactions?
The statement is a legal record of what the customer was told they owe on that date. If a transaction is later reversed or corrected, the old statement must not change; the correction appears on the next statement. Storing the snapshot is intentional denormalization for correctness and for speed.
:::

:::qa Why does a customer have many cards instead of a card column on customers?
A customer can hold several cards (Imran in the sample data has a Signature and a Classic card), and each card has its own limit, billing day and status. That is a one-to-many relationship, so the card details live in their own table with a foreign key to customers.
:::

:::qa What is the grain of billing_statements, and how is it enforced?
One row per card per billing cycle. It is enforced with a UNIQUE constraint on (card_id, cycle_end), so the statement job can never generate the same statement twice.
:::
