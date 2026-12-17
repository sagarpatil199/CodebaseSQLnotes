---
title: "Cardholder, Utilisation and Spend Queries"
order: 3
summary: "The everyday questions the cards team asks: who holds which card, how much limit is used, where money is spent, and which reward points are about to expire."
difficulty: intermediate
minutes: 10
tags: ["project", "banking", "joins", "group by", "utilisation"]
takeaways:
  - "Join customers → credit_cards → transactions along the foreign keys; check the grain before you SUM."
  - "Utilisation = outstanding ÷ credit limit. Above 30% is a common risk signal in Indian credit bureau scoring."
  - "Filter dates with a half-open range on the raw column (>= start AND < end) so the index can be used."
  - "Date functions differ by database: strftime (SQLite), DATE_TRUNC / TO_CHAR (PostgreSQL), FORMAT (SQL Server), TRUNC / TO_CHAR (Oracle)."
related: ["sql/intermediate-sql/joins", "sql/intermediate-sql/aggregation"]
---

## 1. Who holds which card?

A two-table join along `credit_cards.customer_id → customers.customer_id`. The card is shown masked, the way customer support sees it.

```sql runnable title="Try it — the card portfolio" dataset=bank
-- Who holds which card?
SELECT c.full_name, c.city, cc.card_variant, cc.network,
       '•••• ' || cc.card_last4 AS card, cc.credit_limit, cc.card_status
FROM   customers c
JOIN   credit_cards cc ON cc.customer_id = c.customer_id
ORDER  BY cc.credit_limit DESC;
```

Imran appears twice because he holds two cards. That is the one-to-many relationship from the design lesson.

:::tip String concatenation differs
`'•••• ' || card_last4` works in SQLite, PostgreSQL and Oracle. SQL Server uses `'•••• ' + card_last4` or `CONCAT('•••• ', card_last4)`. CONCAT works in all four, which makes it the portable choice.
:::

## 2. Credit utilisation

Utilisation tells the bank how stretched a customer is. It uses the `v_card_balance` view from the previous lesson, so every team calculates "outstanding" the same way.

```sql runnable title="Try it — utilisation per card" dataset=bank
-- Credit utilisation: how much of the limit is used right now?
SELECT c.full_name, '•••• ' || cc.card_last4 AS card,
       b.credit_limit, b.outstanding, b.available_limit,
       ROUND(100.0 * b.outstanding / b.credit_limit, 1) AS utilisation_pct
FROM   v_card_balance b
JOIN   credit_cards cc ON cc.card_id = b.card_id
JOIN   customers    c  ON c.customer_id = cc.customer_id
ORDER  BY utilisation_pct DESC;
```

:::output
| full_name | card | credit_limit | outstanding | available_limit | utilisation_pct |
|---|---|---|---|---|---|
| Rohan Kulkarni | •••• 6071 | 75000 | 31506.05 | 43493.95 | 42.0 |
| Kavya Reddy | •••• 5314 | 60000 | 21034.15 | 38965.85 | 35.1 |
| Priya Nair | •••• 5521 | 200000 | 27985.31 | 172014.69 | 14.0 |
| Imran Shaikh | •••• 4002 | 800000 | 96212 | 703788 | 12.0 |
| Sneha Patil | •••• 4389 | 150000 | 11558 | 138442 | 7.7 |
| Aarav Mehta | •••• 4417 | 500000 | 14381 | 485619 | 2.9 |
| Imran Shaikh | •••• 6522 | 50000 | 659 | 49341 | 1.3 |
| Vikram Joshi | •••• 4790 | 150000 | 0 | 150000 | 0.0 |
:::

:::warning Integer division
`100.0 * outstanding / credit_limit` starts with a decimal on purpose. In SQL Server, dividing two integer values truncates (`30 / 75 = 0`), so a percentage written as `100 * a / b` with integer columns can silently become 0.
:::

## 3. Monthly spend by category

Group by month and category. Only approved purchases count. The date filter is a range on the raw `txn_ts` column, so the `(card_id, txn_ts)` index stays usable.

```sql runnable title="Try it — spend by month and category" dataset=bank
-- Monthly spend by category (approved purchases, last 3 months)
SELECT strftime('%Y-%m', txn_ts)  AS month,
       merchant_category,
       COUNT(*)                   AS txns,
       SUM(amount)                AS total_spend
FROM   transactions
WHERE  txn_type   = 'PURCHASE'
  AND  txn_status = 'APPROVED'
  AND  txn_ts >= '2026-10-01'
GROUP  BY month, merchant_category
ORDER  BY month, total_spend DESC;
```

November's travel spend is dominated by one ₹1,45,000 Singapore Airlines ticket. That single row will show up again in the fraud lesson.

The "month" expression is the part that changes between databases:

```sql db=postgres
SELECT TO_CHAR(DATE_TRUNC('month', txn_ts), 'YYYY-MM') AS month,
       merchant_category, COUNT(*) AS txns, SUM(amount) AS total_spend
FROM   transactions
WHERE  txn_type = 'PURCHASE' AND txn_status = 'APPROVED'
  AND  txn_ts >= DATE '2026-10-01'
GROUP  BY 1, merchant_category
ORDER  BY month, total_spend DESC;
```

```sql db=sqlserver
SELECT FORMAT(txn_ts, 'yyyy-MM') AS month,
       merchant_category, COUNT(*) AS txns, SUM(amount) AS total_spend
FROM   dbo.transactions
WHERE  txn_type = 'PURCHASE' AND txn_status = 'APPROVED'
  AND  txn_ts >= '2026-10-01'
GROUP  BY FORMAT(txn_ts, 'yyyy-MM'), merchant_category
ORDER  BY month, total_spend DESC;
```

```sql db=oracle
SELECT TO_CHAR(TRUNC(txn_ts, 'MM'), 'YYYY-MM') AS month,
       merchant_category, COUNT(*) AS txns, SUM(amount) AS total_spend
FROM   transactions
WHERE  txn_type = 'PURCHASE' AND txn_status = 'APPROVED'
  AND  txn_ts >= DATE '2026-10-01'
GROUP  BY TO_CHAR(TRUNC(txn_ts, 'MM'), 'YYYY-MM'), merchant_category
ORDER  BY month, total_spend DESC;
```

:::note GROUP BY 1
PostgreSQL accepts `GROUP BY 1` (the first select column). SQL Server and Oracle do not, so repeat the expression there.
:::

## 4. Reward points about to expire

Each row in `rewards_points` is one batch with its own expiry date. The marketing team sends a reminder for anything expiring in the next 90 days.

```sql runnable title="Try it — points expiring in 90 days" dataset=bank
-- Reward points expiring in the next 90 days (as of 16 Dec 2026)
SELECT c.full_name, '•••• ' || cc.card_last4 AS card,
       r.source, r.points_earned - r.points_redeemed AS available_points,
       r.expiry_date,
       CAST(julianday(r.expiry_date) - julianday('2026-12-16') AS INTEGER) AS days_left
FROM   rewards_points r
JOIN   credit_cards cc ON cc.card_id = r.card_id
JOIN   customers    c  ON c.customer_id = cc.customer_id
WHERE  r.points_earned > r.points_redeemed
  AND  r.expiry_date BETWEEN '2026-12-16' AND date('2026-12-16', '+90 days')
ORDER  BY r.expiry_date;
```

Vikram has 3,000 points expiring in 12 days, but his card is BLOCKED. A good follow-up query joins `card_status` and lets the team decide whether to send the reminder at all.

## Practice on your own

Edit any query above and run it again. Ideas:

1. Add `card_status` to the rewards query and exclude blocked cards.
2. Change the utilisation query to show only cards above 30%.
3. Find each customer's single biggest purchase (hint: ROW_NUMBER() OVER (PARTITION BY card_id ORDER BY amount DESC)).

## Interview questions

:::qa How do you calculate credit utilisation, and why does the bank care?
Utilisation is outstanding balance divided by credit limit, as a percentage. Credit bureaus such as CIBIL treat high utilisation (commonly above 30%) as a sign of credit stress, so the bank uses it for limit reviews, collections priority and cross-sell decisions.
:::

:::qa Why filter with txn_ts >= '2026-10-01' instead of strftime('%Y-%m', txn_ts) >= '2026-10'?
Wrapping the column in a function hides it from the index, so the database must scan every row and compute the function. Comparing the raw column with a constant (a sargable condition) lets the optimizer seek directly into the index range.
:::

:::qa Why does Imran appear twice in the card list, and how would you show one row per customer?
He holds two cards, and the join returns one row per card. For one row per customer, aggregate: GROUP BY the customer with COUNT(*) AS cards and SUM(credit_limit) AS total_limit.
:::
