---
title: "Fraud Detection with SQL"
order: 5
summary: "Three fraud signals a bank's rules engine checks — spending spikes, impossible travel and a combined risk score — built with window functions and self-joins."
difficulty: advanced
minutes: 14
tags: ["project", "banking", "fraud", "window functions", "self join"]
takeaways:
  - "A spike is relative: compare each purchase with that card's own recent average, using a window frame that ends at 1 PRECEDING."
  - "Impossible travel is a self-join of transactions to later transactions on the same card within a time window."
  - "Combine several weak signals into one score; no single rule is reliable on its own."
  - "Fraud rules should flag for review or step-up authentication (OTP), not silently decline real customers."
related: ["sql/advanced-sql/window-functions", "sql/intermediate-sql/joins"]
---

## The story in the data

On **13 December 2026**, Sneha's Gold card (•••• 4389) is swiped at DMart in Belagavi at 6:31 pm. 71 minutes later it buys ₹48,500 of jewellery in Dubai, then ₹52,000 of electronics, and at 8:31 pm someone tries ₹61,000 online from Singapore. The last attempt is declined and the card is now BLOCKED.

Let us find that pattern with SQL, the way a fraud team's monitoring job would, without hard-coding the card.

## Signal 1 — Spending spikes

For each purchase, compare the amount with the **average of that card's previous 10 approved purchases**. The window frame `ROWS BETWEEN 10 PRECEDING AND 1 PRECEDING` excludes the current row, so a big purchase does not raise its own baseline.

```sql runnable title="Try it — purchases 5x above the card's normal" dataset=bank
-- Spending spikes: a purchase more than 5x the card's recent average
WITH scored AS (
  SELECT txn_id, card_id, txn_ts, amount, merchant_name, txn_country, txn_status,
         AVG(CASE WHEN txn_status = 'APPROVED' THEN amount END)
           OVER (PARTITION BY card_id ORDER BY txn_ts
                 ROWS BETWEEN 10 PRECEDING AND 1 PRECEDING) AS baseline_avg,
         COUNT(CASE WHEN txn_status = 'APPROVED' THEN 1 END)
           OVER (PARTITION BY card_id ORDER BY txn_ts
                 ROWS BETWEEN 10 PRECEDING AND 1 PRECEDING) AS baseline_n
  FROM   transactions
  WHERE  txn_type = 'PURCHASE'
)
SELECT txn_id, card_id, txn_ts, amount, merchant_name, txn_country, txn_status,
       ROUND(baseline_avg, 2)              AS baseline_avg,
       ROUND(amount / baseline_avg, 1)     AS spike_ratio
FROM   scored
WHERE  baseline_n >= 3
  AND  amount >= 20000
  AND  amount > 5 * baseline_avg
ORDER  BY spike_ratio DESC;
```

:::output
| txn_id | card_id | txn_ts | amount | merchant_name | txn_country | txn_status | baseline_avg | spike_ratio |
|---|---|---|---|---|---|---|---|---|
| 169 | 4 | 2026-12-13 19:42:00 | 48500 | Gold Souk Jewellers | AE | APPROVED | 1958.0 | 24.8 |
| 146 | 3 | 2026-11-28 20:40:00 | 38000 | Croma | IN | DECLINED | 1807.9 | 21.0 |
| 118 | 5 | 2026-11-02 10:12:00 | 145000 | Singapore Airlines | SG | APPROVED | 9345.2 | 15.5 |
| 170 | 4 | 2026-12-13 19:58:00 | 52000 | Dubai Mall Electronics | AE | APPROVED | 6432.8 | 8.1 |
| 171 | 4 | 2026-12-13 20:31:00 | 61000 | SG Gadget Hub | SG | DECLINED | 11425.0 | 5.3 |
:::

Not every spike is fraud. Imran's ₹1,45,000 flight was a genuine holiday booking, and Rohan's ₹38,000 Croma purchase had already been declined by the bank. That is why a single rule only flags a purchase for review.

:::note Baseline needs history
`baseline_n >= 3` skips cards with fewer than three earlier purchases; one previous ₹200 coffee is not a meaningful "normal".
:::

## Signal 2 — Impossible travel

The same card used in **two countries within 2 hours** (or two in-person POS swipes in different cities) cannot be one person. Join `transactions` to itself: `a` is the earlier purchase, `b` a later one on the same card.

```sql runnable title="Try it — same card, two places, under 2 hours" dataset=bank
-- Impossible travel: two purchases on one card, different countries, within 2 hours
SELECT a.card_id,
       a.txn_id AS first_txn,  a.txn_city AS first_city,  a.txn_ts AS first_time,
       b.txn_id AS second_txn, b.txn_city AS second_city, b.txn_ts AS second_time,
       CAST(ROUND((julianday(b.txn_ts) - julianday(a.txn_ts)) * 1440) AS INTEGER) AS minutes_apart
FROM   transactions a
JOIN   transactions b
       ON  b.card_id = a.card_id
       AND b.txn_ts  > a.txn_ts
       AND b.txn_ts <= datetime(a.txn_ts, '+2 hours')
WHERE  a.txn_type = 'PURCHASE' AND b.txn_type = 'PURCHASE'
  AND  (a.txn_country <> b.txn_country
        OR (a.channel = 'POS' AND b.channel = 'POS' AND a.txn_city <> b.txn_city))
ORDER  BY a.card_id, a.txn_ts;
```

Only the time arithmetic differs between databases:

```sql db=postgres
SELECT a.card_id, a.txn_id, a.txn_city, b.txn_id, b.txn_city,
       ROUND(EXTRACT(EPOCH FROM (b.txn_ts - a.txn_ts)) / 60) AS minutes_apart
FROM   transactions a
JOIN   transactions b
       ON  b.card_id = a.card_id
       AND b.txn_ts  > a.txn_ts
       AND b.txn_ts <= a.txn_ts + INTERVAL '2 hours'
WHERE  a.txn_type = 'PURCHASE' AND b.txn_type = 'PURCHASE'
  AND  (a.txn_country <> b.txn_country
        OR (a.channel = 'POS' AND b.channel = 'POS' AND a.txn_city <> b.txn_city));
```

```sql db=sqlserver
SELECT a.card_id, a.txn_id, a.txn_city, b.txn_id, b.txn_city,
       DATEDIFF(MINUTE, a.txn_ts, b.txn_ts) AS minutes_apart
FROM   dbo.transactions a
JOIN   dbo.transactions b
       ON  b.card_id = a.card_id
       AND b.txn_ts  > a.txn_ts
       AND b.txn_ts <= DATEADD(HOUR, 2, a.txn_ts)
WHERE  a.txn_type = 'PURCHASE' AND b.txn_type = 'PURCHASE'
  AND  (a.txn_country <> b.txn_country
        OR (a.channel = 'POS' AND b.channel = 'POS' AND a.txn_city <> b.txn_city));
```

```sql db=oracle
SELECT a.card_id, a.txn_id, a.txn_city, b.txn_id, b.txn_city,
       EXTRACT(HOUR FROM (b.txn_ts - a.txn_ts)) * 60
         + EXTRACT(MINUTE FROM (b.txn_ts - a.txn_ts)) AS minutes_apart
FROM   transactions a
JOIN   transactions b
       ON  b.card_id = a.card_id
       AND b.txn_ts  > a.txn_ts
       AND b.txn_ts <= a.txn_ts + INTERVAL '2' HOUR
WHERE  a.txn_type = 'PURCHASE' AND b.txn_type = 'PURCHASE'
  AND  (a.txn_country <> b.txn_country
        OR (a.channel = 'POS' AND b.channel = 'POS' AND a.txn_city <> b.txn_city));
```

:::important Why the condition b.txn_ts > a.txn_ts matters
Without it, every pair appears twice (a,b and b,a) and each row also matches itself. "Later than" keeps one ordered pair. The `(card_id, txn_ts)` index makes this self-join a short range lookup per row instead of comparing every transaction with every other.
:::

## Signal 3 — One risk score

Real fraud systems add up several signals into a score and act above a threshold. This version gives points for:

| Signal | Points |
|---|---|
| Purchase outside India | 30 |
| Amount above 25% of the card's limit | 30 |
| Between midnight and 6 am | 15 |
| 2 or more other transactions on the card in the previous 60 minutes | 25 |

```sql runnable title="Try it — transactions scoring 50 or more" dataset=bank
-- One fraud score per transaction: add up the risk signals
WITH signals AS (
  SELECT t.txn_id, t.card_id, t.txn_ts, t.amount, t.merchant_name, t.txn_country,
         CASE WHEN t.txn_country <> 'IN'                      THEN 30 ELSE 0 END AS foreign_txn,
         CASE WHEN t.amount > 0.25 * cc.credit_limit           THEN 30 ELSE 0 END AS large_vs_limit,
         CASE WHEN CAST(strftime('%H', t.txn_ts) AS INT) < 6    THEN 15 ELSE 0 END AS night_time,
         CASE WHEN (SELECT COUNT(*) FROM transactions x
                    WHERE x.card_id = t.card_id
                      AND x.txn_ts BETWEEN datetime(t.txn_ts, '-60 minutes') AND t.txn_ts
                      AND x.txn_id <> t.txn_id) >= 2             THEN 25 ELSE 0 END AS burst
  FROM   transactions t
  JOIN   credit_cards cc ON cc.card_id = t.card_id
  WHERE  t.txn_type = 'PURCHASE'
)
SELECT txn_id, card_id, txn_ts, amount, merchant_name, txn_country,
       foreign_txn + large_vs_limit + night_time + burst AS risk_score
FROM   signals
WHERE  foreign_txn + large_vs_limit + night_time + burst >= 50
ORDER  BY risk_score DESC, txn_ts;
```

:::output
| txn_id | card_id | txn_ts | amount | merchant_name | txn_country | risk_score |
|---|---|---|---|---|---|---|
| 171 | 4 | 2026-12-13 20:31:00 | 61000 | SG Gadget Hub | SG | 85 |
| 169 | 4 | 2026-12-13 19:42:00 | 48500 | Gold Souk Jewellers | AE | 60 |
| 170 | 4 | 2026-12-13 19:58:00 | 52000 | Dubai Mall Electronics | AE | 60 |
:::

Imran's genuine Singapore trip scores only 30 (foreign, but small against his ₹8 lakh limit and not in a burst), so it is not flagged. All three Dubai and Singapore purchases on Sneha's card are.

:::tip Experiment
Change the threshold from 50 to 30 and run again to see how many genuine purchases a stricter rule would flag. Every threshold is a trade-off between missed fraud and annoyed customers.
:::

## Interview questions

:::qa Why use ROWS BETWEEN 10 PRECEDING AND 1 PRECEDING instead of a plain AVG over the card?
A plain AVG over all of the card's rows includes future purchases and the suspicious purchase itself, which inflates the baseline and hides the spike. The frame ending at 1 PRECEDING uses only what was known before the purchase, which is what a real-time fraud check sees.
:::

:::qa How would you make the impossible-travel query fast on 500 million transactions?
Index (card_id, txn_ts) so each self-join lookup is a narrow range scan; only check recent data (for example the last day) in the monitoring job; partition the table by month so old partitions are skipped; and run it incrementally on new transactions instead of the whole history.
:::

:::qa A purchase is flagged as fraud. What should the database do?
Usually: set fraud_flag = 'Y' on the transaction, block the card (card_status = 'BLOCKED'), exclude flagged amounts from the customer's balance while the dispute is open, and log who made each change. The next lesson shows the audit trigger part.
:::
