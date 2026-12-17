---
title: "Financial Transaction Analysis (Banking / Credit Cards)"
order: 3
summary: "Project brief: missed payments, rolling spend, fraud spikes and reward points."
difficulty: advanced
minutes: 3
tags: ["project", "banking"]
---
- Tables: customers, accounts or credit_cards, transactions, billing_statements, rewards_points.
- Questions: customers with 3 or more consecutive missed payments (gaps and islands); rolling 3-month spend (SUM OVER with a ROWS frame); sudden spending spikes compared with the previous average (fraud signal); the same card used in two countries within 2 hours (self-join); next statement and due dates; reward points expiring in the next 30/60/90 days.
- Design rules: money as DECIMAL, never store full card numbers, index (card_id, txn_date) on the transactions table, consider monthly partitioning.
