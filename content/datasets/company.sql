-- Practice dataset "company" — loaded into an in-browser SQLite database (sql.js).
-- Used by "Try it" examples and SQL challenges. Edit freely; it is reloaded on every page visit.

CREATE TABLE employees (
    emp_id     INTEGER PRIMARY KEY,
    name       VARCHAR(50) NOT NULL,
    department VARCHAR(50),
    salary     DECIMAL(10,2),
    hire_date  DATE,
    email      VARCHAR(100)
);
INSERT INTO employees VALUES
 (1, 'Aarav', 'IT',      52000, '2023-04-10', 'aarav@company.in'),
 (2, 'Priya', 'HR',      45000, '2022-11-01', 'priya@company.in'),
 (3, 'Rohan', 'IT',      60000, '2024-01-15', 'rohan@company.in'),
 (4, 'Sneha', 'Finance', 58000, '2021-07-20', 'sneha@company.in'),
 (5, 'Kavya', NULL,      48000, '2025-02-03', NULL);

CREATE TABLE customers (
    customer_id INTEGER PRIMARY KEY,
    name        VARCHAR(50) NOT NULL,
    city        VARCHAR(50)
);
INSERT INTO customers VALUES
 (1, 'Alice', 'Mumbai'),
 (2, 'Bob',   'Pune'),
 (3, 'John',  'Bengaluru');

CREATE TABLE orders (
    order_id    INTEGER PRIMARY KEY,
    customer_id INTEGER,
    product     VARCHAR(50),
    amount      DECIMAL(12,2),
    order_date  DATE
);
INSERT INTO orders VALUES
 (101, 1, 'Laptop', 55000, '2026-10-05'),
 (102, 2, 'Phone',  25000, '2026-11-12'),
 (103, 4, 'Tablet', 18000, '2026-11-20');

CREATE TABLE emp (
    emp_id     INTEGER PRIMARY KEY,
    name       VARCHAR(50),
    department VARCHAR(50),
    salary     DECIMAL(10,2),
    manager_id INTEGER,
    hire_date  DATE,
    gender     CHAR(1)
);
INSERT INTO emp VALUES
 (1, 'Ravi',  'Management', 150000, NULL, '2018-03-01', 'M'),
 (2, 'Aarav', 'IT',          90000, 1,    '2020-06-15', 'M'),
 (3, 'Priya', 'HR',          60000, 1,    '2021-01-10', 'F'),
 (4, 'Rohan', 'IT',          75000, 2,    '2022-08-01', 'M'),
 (5, 'Sneha', 'IT',          90000, 2,    '2023-02-20', 'F'),
 (6, 'Kavya', 'Finance',     70000, 1,    '2024-11-05', 'F'),
 (7, 'Imran', 'Finance',     95000, 6,    '2026-09-01', 'M'),
 (8, 'Neha',  'HR',          55000, 3,    '2026-10-12', 'F');

CREATE TABLE dept (dept_name VARCHAR(50) PRIMARY KEY);
INSERT INTO dept VALUES ('IT'), ('HR'), ('Finance'), ('Management'), ('Legal');

CREATE TABLE cust (id INTEGER PRIMARY KEY, name VARCHAR(30), email VARCHAR(50));
INSERT INTO cust VALUES
 (1, 'Amit', 'amit@x.com'), (2, 'Amit', 'amit@x.com'), (3, 'Riya', 'riya@x.com'),
 (4, 'Amit', 'amit@x.com'), (5, 'Riya', 'riya@x.com'), (6, 'Karan', 'karan@x.com');

CREATE TABLE accounts (
    account_id INTEGER PRIMARY KEY,
    holder     VARCHAR(50),
    balance    DECIMAL(12,2) CHECK (balance >= 0)
);
INSERT INTO accounts VALUES (1, 'Aarav', 25000), (2, 'Priya', 8000);

CREATE TABLE transactions (
    txn_id   INTEGER PRIMARY KEY,
    card_id  INTEGER,
    txn_date DATE,
    amount   DECIMAL(12,2),
    merchant VARCHAR(50),
    city     VARCHAR(50)
);
INSERT INTO transactions VALUES
 (1, 11, '2026-09-03', 2500,  'Amazon',   'Mumbai'),
 (2, 11, '2026-09-18', 800,   'Swiggy',   'Mumbai'),
 (3, 11, '2026-10-02', 4200,  'Croma',    'Mumbai'),
 (4, 11, '2026-10-21', 1200,  'DMart',    'Mumbai'),
 (5, 11, '2026-11-09', 6100,  'IndiGo',   'Mumbai'),
 (6, 11, '2026-12-01', 48500, 'GoldSouk', 'Dubai'),
 (7, 12, '2026-09-11', 3000,  'Croma',    'Pune'),
 (8, 12, '2026-10-14', 900,   'Zomato',   'Pune'),
 (9, 12, '2026-11-25', 1500,  'BigBasket','Pune'),
 (10, 12, '2026-12-05', 2200, 'Myntra',   'Pune');
