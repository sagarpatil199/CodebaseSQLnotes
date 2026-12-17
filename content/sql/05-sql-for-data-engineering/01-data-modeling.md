---
title: "Data Modeling"
order: 1
summary: "Keys, relationships, ER diagrams, 1NF–BCNF normalization, denormalization and OLTP vs OLAP."
difficulty: intermediate
minutes: 12
tags: ["normalization", "denormalization", "er diagram", "keys"]
takeaways:
  - "Each fact should be stored in exactly one place."
  - "\"The key, the whole key, and nothing but the key\" — 1NF, 2NF, 3NF."
  - "Denormalize deliberately, after normalizing, to speed up reads."
  - "OLTP is normalized; data warehouses use star schemas."
---
## Keys

| Key | Definition |
|---|---|
| Super key | Any set of columns that uniquely identifies a row, e.g. (emp_id), (emp_id, name), (email) |
| Candidate key | A minimal super key — no column can be removed, e.g. emp_id or email |
| Primary key | The candidate key chosen to identify rows; NOT NULL; one per table |
| Alternate key | A candidate key that was not chosen as the primary key (e.g. email) — enforce it with UNIQUE |
| Foreign key | References the primary key of another table; enforces referential integrity |
| Natural key | A real-world identifier (email, PAN number) |
| Surrogate key | A system-generated identifier (identity or sequence); preferred as the primary key because it never changes |
| Composite key | A key made of several columns, e.g. (order_id, line_no) |

## Relationships and ER diagrams

| Relationship | Example | Implemented by |
|---|---|---|
| One-to-one | Employee – employee_profile | Foreign key that is also UNIQUE |
| One-to-many | Customer – orders | Foreign key in the "many" table |
| Many-to-many | Students – courses | A junction table enrollments(student_id, course_id) with two foreign keys |

```diagram
{"name": "er-diagram", "props": {}}
```

An ER (Entity-Relationship) diagram shows entities (tables), their attributes (columns) and relationships with cardinality (1, N). Draw it before writing CREATE TABLE.

## Normalization

**Normalization** is the process of organising data into well-structured tables so that **each fact is stored in exactly one place**. It removes duplicate data and protects the database from anomalies (inconsistent data after inserts, updates or deletes).

```diagram
{"name": "normalization", "props": {}}
```

**The problem: one big table.** Imagine a bank keeps everything in a single table:

| txn_id | customer_id | customer_name | city | card_no | card_type | card_limit | amount | merchant |
|---|---|---|---|---|---|---|---|---|
| 1 | C1 | Aarav | Mumbai | 4417 | Platinum | 500000 | 2500 | Amazon |
| 2 | C1 | Aarav | Mumbai | 4417 | Platinum | 500000 | 800 | Swiggy |
| 3 | C1 | Aarav | Mumbai | 5521 | Gold | 200000 | 1200 | DMart |
| 4 | C2 | Priya | Pune | 6071 | Classic | 75000 | 3000 | Croma |

Aarav's name and city are repeated on every transaction, and so are the card limits. This causes three anomalies:

| Anomaly | What goes wrong |
|---|---|
| Update anomaly | Aarav moves to Pune, so 3 rows must be updated. If one is missed, the data contradicts itself. |
| Insert anomaly | A new customer with no transaction cannot be added, because txn_id is the key. |
| Delete anomaly | Deleting Priya's only transaction also loses Priya and her card. |

Normalization fixes this step by step, through **normal forms**.

## First Normal Form (1NF)

- Each column holds a single (atomic) value.
- There are no repeating groups (no phone1, phone2, phone3 columns).
- Each row is unique — the table has a primary key.

**Violation:**

| customer_id | name | phones |
|---|---|---|
| C1 | Aarav | 9820011001, 9820099999 |

**Fix** — one value per cell, in a separate table:

| customer_id | phone |
|---|---|
| C1 | 9820011001 |
| C1 | 9820099999 |

## Second Normal Form (2NF)

- The table is in 1NF.
- Every non-key column depends on the **whole** primary key, not just part of it (no partial dependency).
- This matters only when the primary key is **composite** (made of two or more columns).

**Violation** — order_items (order_id, product_id, quantity, product_name, product_price), primary key (order_id, product_id): quantity depends on both columns (correct), but product_name and product_price depend only on product_id (partial dependency).

```sql
-- Fix
order_items (order_id, product_id, quantity)          -- PK (order_id, product_id)
products    (product_id, product_name, product_price) -- PK product_id
```

## Third Normal Form (3NF)

- The table is in 2NF.
- No non-key column depends on another non-key column (no transitive dependency).

**Violation** — employees (emp_id, name, dept_id, dept_name, dept_location): emp_id → dept_id → dept_name. dept_name depends on dept_id, which is not the key.

```sql
-- Fix
employees   (emp_id, name, dept_id)             -- dept_id is a FK
departments (dept_id, dept_name, dept_location)
```

:::tip
Memory trick: every non-key column must depend on **the key** (1NF), **the whole key** (2NF), **and nothing but the key** (3NF).
:::

## Boyce-Codd Normal Form (BCNF)

**Rule:** for every dependency X → Y, X must be a candidate key. BCNF is a stricter version of 3NF.

**Example:** class_schedule (student, subject, teacher), where each teacher teaches only one subject, so teacher → subject. The teacher column is not a key, so the table breaks BCNF even though it can pass 3NF. **Fix:** split into teacher_subject (teacher, subject) and student_teacher (student, teacher).

## The bank example, fully normalized (3NF)

```sql
CREATE TABLE customers (
    customer_id INT          PRIMARY KEY,
    name        VARCHAR(100) NOT NULL,
    city        VARCHAR(60)
);

CREATE TABLE credit_cards (
    card_id     INT           PRIMARY KEY,
    customer_id INT           NOT NULL REFERENCES customers (customer_id),
    card_type   VARCHAR(20)   NOT NULL,
    card_limit  DECIMAL(12,2) NOT NULL
);

CREATE TABLE transactions (
    txn_id   BIGINT        PRIMARY KEY,
    card_id  INT           NOT NULL REFERENCES credit_cards (card_id),
    amount   DECIMAL(12,2) NOT NULL,
    merchant VARCHAR(100),
    txn_ts   TIMESTAMP     NOT NULL   -- SQL Server: DATETIME2
);
```

- Aarav's city is stored in one row only.
- A new customer can exist without any transaction.
- Deleting a transaction never deletes a customer.

| Advantages of normalization | Disadvantages |
|---|---|
| No duplicate data, so less storage | Reading data needs more JOINs |
| No update, insert or delete anomalies | Complex reports can be slower |
| Data stays consistent | More tables to understand and manage |
| Fast, safe writes — ideal for OLTP (banking, orders) | Over-normalization can hurt read performance |

## Denormalization

**Denormalization** means deliberately adding duplicate or pre-calculated data to a normalized design to make **reads faster**, accepting extra storage and the work of keeping the copies in sync.

:::warning
Denormalization is a decision taken after normalizing. A table that was never normalized is not "denormalized" — it is badly designed.
:::

**Example 1 — Storing a derived total.** Normalized: the invoice total is calculated every time.

```sql
SELECT i.invoice_id, SUM(l.qty * l.price) AS total
FROM   invoices i
JOIN   invoice_lines l ON l.invoice_id = i.invoice_id
GROUP  BY i.invoice_id;
```

Denormalized: store invoices.total_amount once, when the invoice is created — the invoice list then needs no join and no SUM. A bank statement's closing_balance works the same way; it is also a legal snapshot that must not change later.

**Example 2 — Copying a column to avoid a join.** A report of "transactions with customer name" over 500 million rows can keep customer_name directly in a reporting table, so it needs no join to customers.

**Example 3 — Star schema (data warehouse).**

```sql
                    dim_date
                       |
   dim_customer --- fact_transactions --- dim_merchant
                       |
                    dim_card
```

The fact table holds measures (amount, count) and keys to the dimensions. The dimension tables are deliberately denormalized — for example dim_customer holds city, state and region together — so reports need only one join per dimension.

| Denormalization technique | Example |
|---|---|
| Redundant column | customer_name stored in orders |
| Derived / aggregate column | order_total, account_balance |
| Summary table | monthly_sales (month, region, revenue), refreshed nightly |
| Materialized view | PostgreSQL / Oracle MATERIALIZED VIEW; SQL Server indexed view |
| Star / snowflake schema | Fact and dimension tables in a data warehouse |

Keeping denormalized data correct: update the copy in the same transaction as the original, use triggers, use scheduled ETL jobs or materialized-view refreshes, and run reconciliation queries that compare the stored value with the calculated value.

## Normalization vs denormalization

| | Normalization | Denormalization |
|---|---|---|
| Goal | Remove redundancy, keep data consistent | Make reads and reports faster |
| Duplicate data | None | Intentional |
| Joins | Many | Few |
| Writes | Fast and safe | Slower (copies must be updated) |
| Reads (reports) | Can be slower | Fast |
| Used in | OLTP — banking, orders, ERP | OLAP — data warehouses, dashboards |
| Main risk | Complex queries | Copies becoming inconsistent |

## OLTP vs OLAP

| | OLTP (transactional) | OLAP (analytical / data warehouse) |
|---|---|---|
| Purpose | Day-to-day operations (orders, payments) | Reporting and analysis |
| Design | Normalized (3NF) | Denormalized star / snowflake schema |
| Queries | Many small reads and writes | Few large scans and aggregations |
| Tables | Entity tables | Fact tables (measures) + dimension tables (descriptions) |

## Interview questions — normalization and denormalization

:::qa Q1. What is normalization and why is it needed?

Normalization organises tables so that each fact is stored once. It removes redundancy and prevents update, insert and delete anomalies, which keeps the data consistent.
:::

:::qa Q2. Explain 1NF, 2NF and 3NF with examples.

1NF: atomic values, no repeating groups (no phone1, phone2 columns). 2NF: no partial dependency on part of a composite key (product_name must not be stored in order_items). 3NF: no transitive dependency (dept_name must not be stored in employees). Summary: "the key, the whole key, and nothing but the key".
:::

:::qa Q3. What are update, insert and delete anomalies?

Update: the same fact is stored in many rows, and updating only some of them leaves contradictions. Insert: a fact cannot be added without unrelated data (a customer with no transaction). Delete: removing one fact loses another (deleting the last transaction loses the customer).
:::

:::qa Q4. What is the difference between 3NF and BCNF?

BCNF requires every determinant to be a candidate key. A table can be in 3NF but not BCNF when a non-key column determines part of a key — for example, teacher → subject in a (student, subject, teacher) table.
:::

:::qa Q5. What is denormalization and when would you use it?

Denormalization intentionally adds redundant or derived data to speed up reads. Use it for reporting, dashboards, data warehouses, read-heavy screens, and snapshots that must not change (invoice totals, statement balances). Normalize first, then denormalize only where it is proven to help.
:::

:::qa Q6. What are the risks of denormalization and how do you handle them?

Copies can become inconsistent, writes become slower and storage grows. Handle it with transactions, triggers, ETL jobs or materialized views, plus reconciliation queries that compare stored and calculated values.
:::

:::qa Q7. OLTP vs OLAP — which one is normalized?

OLTP systems (banking transactions, orders) are normalized, usually to 3NF, for safe and fast writes. OLAP systems (data warehouses) are denormalized into star or snowflake schemas for fast aggregation.
:::

:::qa Q8. What is a star schema and a snowflake schema?

Star schema: one fact table surrounded by denormalized dimension tables, so fewer joins. Snowflake schema: dimensions are normalized further into sub-dimensions, so less storage but more joins.
:::

:::qa Q9. Is a fully normalized database always best?

No. Over-normalization can create too many joins for frequent reads. The design should match the workload, and changes should be measured with execution plans.
:::

:::qa Q10. Is storing age as well as date_of_birth a problem?

Yes. Age is derived data and becomes wrong every year. Calculate it in the query or use a computed column.
:::
