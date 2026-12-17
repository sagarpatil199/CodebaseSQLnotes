---
title: "How to Answer in an Interview"
order: 3
summary: "How to explain your approach, edge cases and performance in an interview."
difficulty: beginner
minutes: 3
tags: ["interview"]
---
- **Say the approach first, then write the query.** "I'll rank salaries with DENSE_RANK so ties share a position, then pick rank 2."
- **Mention edge cases yourself:** ties, NULLs, empty groups, duplicate rows, dates with time parts.
- **Name the database differences** you know (TOP vs LIMIT vs FETCH, ISNULL vs COALESCE) — it shows real project experience.
- **Talk about performance** for big tables: indexes on join and filter columns, avoiding functions on indexed columns, checking the execution plan.
- **Relate it to a project:** "In our banking module we used a trigger to audit balance changes" is stronger than a textbook definition.
