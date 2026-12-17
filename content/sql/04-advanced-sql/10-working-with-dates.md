---
title: "Working with Dates"
order: 10
summary: "Today, adding intervals, date differences and month boundaries in three databases."
difficulty: intermediate
minutes: 3
tags: ["dates"]
takeaways:
  - "DATEDIFF in SQL Server counts boundaries, not elapsed time."
  - "Oracle's ADD_MONTHS keeps month-end dates at month end."
  - "Never wrap an indexed date column in a function in WHERE."
---
| Task | PostgreSQL | SQL Server | Oracle |
|---|---|---|---|
| Today's date | CURRENT_DATE | CAST(GETDATE() AS DATE) | TRUNC(SYSDATE) |
| Current date and time | CURRENT_TIMESTAMP | SYSDATETIME() | SYSTIMESTAMP |
| Add 30 days | d + 30 | DATEADD(DAY, 30, d) | d + 30 |
| Add 1 month | d + INTERVAL '1 month' | DATEADD(MONTH, 1, d) | ADD_MONTHS(d, 1) |
| Days between two dates | d2 - d1 | DATEDIFF(DAY, d1, d2) | d2 - d1 |
| First day of the month | DATE_TRUNC('month', d) | DATEFROMPARTS(YEAR(d), MONTH(d), 1) | TRUNC(d, 'MM') |
| Last day of the month | (DATE_TRUNC('month', d) + INTERVAL '1 month - 1 day')::date | EOMONTH(d) | LAST_DAY(d) |
| Extract the year | EXTRACT(YEAR FROM d) | YEAR(d) | EXTRACT(YEAR FROM d) |
| Format as text | TO_CHAR(d, 'DD-MM-YYYY') | CONVERT(CHAR(10), d, 105) | TO_CHAR(d, 'DD-MM-YYYY') |
| Text to date | TO_DATE('16-12-2026', 'DD-MM-YYYY') | CONVERT(DATE, '16-12-2026', 105) | TO_DATE('16-12-2026', 'DD-MM-YYYY') |

- SQL Server DATEDIFF counts boundaries crossed: DATEDIFF(YEAR, '2025-12-31', '2026-01-01') = 1.
- Oracle ADD_MONTHS on the last day of a month returns the last day of the target month: ADD_MONTHS(DATE '2026-02-28', 1) = 2026-03-31. PostgreSQL and SQL Server return 2026-03-28.
- Never wrap an indexed date column in a function in WHERE (YEAR(hire_date) = 2024). Use a range: hire_date >= '2024-01-01' AND hire_date < '2025-01-01'.
