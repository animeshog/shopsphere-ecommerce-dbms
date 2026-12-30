USE ecommerce_db;

-- DDL: these disposable tables are separate from the seven application tables.
CREATE TABLE IF NOT EXISTS lab_ddl_demo (
  demo_id INT PRIMARY KEY,
  label VARCHAR(60)
);
ALTER TABLE lab_ddl_demo ADD COLUMN note VARCHAR(100);
INSERT INTO lab_ddl_demo (demo_id,label,note) VALUES (1,'Example row','DDL practice');
TRUNCATE TABLE lab_ddl_demo;
DROP TABLE lab_ddl_demo;

-- DML: create the isolated table once, then run INSERT, UPDATE and DELETE independently.
CREATE TABLE IF NOT EXISTS lab_dml_demo (
  id INT PRIMARY KEY,
  label VARCHAR(100) NOT NULL
);
INSERT INTO lab_dml_demo (id,label) VALUES (1,'Original example')
  ON DUPLICATE KEY UPDATE label=VALUES(label);
INSERT INTO lab_dml_demo (id,label) VALUES (2,'Inserted from SQL Lab')
  ON DUPLICATE KEY UPDATE label=VALUES(label);
UPDATE lab_dml_demo SET label='Updated in SQL Lab' WHERE id=1;
DELETE FROM lab_dml_demo WHERE id=2;
SELECT * FROM lab_dml_demo ORDER BY id;

-- DQL: SELECT, WHERE, DISTINCT, ORDER BY, GROUP BY and HAVING.
SELECT customer_id, name, city FROM Customers ORDER BY customer_id LIMIT 10;
SELECT product_name, price FROM Products WHERE price > 2000 ORDER BY price DESC;
SELECT DISTINCT city FROM Customers ORDER BY city;
SELECT product_name, price FROM Products ORDER BY price ASC LIMIT 10;
SELECT c.category_name, COUNT(p.product_id) AS product_count
FROM Categories c LEFT JOIN Products p ON p.category_id=c.category_id
GROUP BY c.category_id,c.category_name ORDER BY product_count DESC;
SELECT c.category_name, COUNT(p.product_id) AS product_count
FROM Categories c JOIN Products p ON p.category_id=c.category_id
GROUP BY c.category_id,c.category_name HAVING COUNT(p.product_id)>=4;

-- JOIN demonstrations.
SELECT o.order_id,c.name,o.total_amount
FROM Orders o INNER JOIN Customers c ON c.customer_id=o.customer_id;
SELECT c.customer_id,c.name,o.order_id
FROM Customers c LEFT JOIN Orders o ON o.customer_id=c.customer_id;
SELECT p.product_name,oi.order_id,oi.quantity
FROM Order_Items oi RIGHT JOIN Products p ON p.product_id=oi.product_id;
SELECT c.category_name,u.name
FROM (SELECT * FROM Categories ORDER BY category_id LIMIT 3) c
CROSS JOIN (SELECT * FROM Customers ORDER BY customer_id LIMIT 3) u;
SELECT a.name AS customer_one,b.name AS customer_two,a.city
FROM Customers a JOIN Customers b ON a.city=b.city AND a.customer_id<b.customer_id;

-- Subqueries: single-row, multiple-row, nested and correlated.
SELECT product_name,price FROM Products
WHERE price>(SELECT AVG(price) FROM Products);
SELECT DISTINCT c.customer_id,c.name FROM Customers c
WHERE c.customer_id IN (
  SELECT o.customer_id FROM Orders o
  JOIN Order_Items oi ON oi.order_id=o.order_id
  JOIN Products p ON p.product_id=oi.product_id
  JOIN Categories cat ON cat.category_id=p.category_id
  WHERE cat.category_name='Electronics'
);
SELECT c.customer_id,c.name,SUM(o.total_amount) AS spending
FROM Customers c JOIN Orders o ON o.customer_id=c.customer_id
GROUP BY c.customer_id,c.name
HAVING SUM(o.total_amount)>(
  SELECT AVG(customer_total) FROM (
    SELECT SUM(total_amount) AS customer_total FROM Orders GROUP BY customer_id
  ) totals
);
SELECT p.product_name,p.price,c.category_name FROM Products p
JOIN Categories c ON c.category_id=p.category_id
WHERE p.price>(SELECT AVG(p2.price) FROM Products p2 WHERE p2.category_id=p.category_id);

-- Operators: IN, NOT IN, ANY, ALL, BETWEEN and LIKE.
SELECT order_id,order_status FROM Orders WHERE order_status IN ('Pending','Processing');
SELECT customer_id,name FROM Customers
WHERE customer_id NOT IN (SELECT customer_id FROM Orders);
SELECT product_name,price FROM Products
WHERE price>ANY (SELECT p.price FROM Products p JOIN Categories c USING(category_id) WHERE c.category_name='Books');
SELECT product_name,price FROM Products
WHERE price>ALL (SELECT p.price FROM Products p JOIN Categories c USING(category_id) WHERE c.category_name='Books');
SELECT product_name,price FROM Products WHERE price BETWEEN 1000 AND 3000;
SELECT customer_id,name FROM Customers WHERE name LIKE 'A%';

-- EXISTS and NOT EXISTS.
SELECT c.customer_id,c.name FROM Customers c
WHERE EXISTS (SELECT 1 FROM Orders o WHERE o.customer_id=c.customer_id);
SELECT c.customer_id,c.name FROM Customers c
WHERE NOT EXISTS (SELECT 1 FROM Orders o WHERE o.customer_id=c.customer_id);
SELECT p.product_id,p.product_name FROM Products p
WHERE EXISTS (SELECT 1 FROM Reviews r WHERE r.product_id=p.product_id);
SELECT p.product_id,p.product_name FROM Products p
WHERE NOT EXISTS (SELECT 1 FROM Order_Items oi WHERE oi.product_id=p.product_id);

-- Aggregate functions.
SELECT COUNT(*) AS customer_count FROM Customers;
SELECT COALESCE(SUM(amount),0) AS paid_revenue FROM Payments WHERE payment_status='Paid';
SELECT AVG(price) AS average_price FROM Products;
SELECT MIN(price) AS lowest_price,MAX(price) AS highest_price FROM Products;

-- UNION, UNION ALL and CASE.
SELECT name AS label FROM Customers UNION SELECT category_name FROM Categories;
SELECT city AS label FROM Customers UNION ALL SELECT category_name FROM Categories;
SELECT product_name,price,
  CASE WHEN price>=3000 THEN 'Premium' WHEN price>=1000 THEN 'Standard' ELSE 'Budget' END AS price_band
FROM Products;

-- View and index exercises use only the disposable DML lab table.
CREATE OR REPLACE VIEW lab_demo_view AS SELECT id,label FROM lab_dml_demo;
UPDATE lab_demo_view SET label='Updated through view' WHERE id=1;
DROP VIEW IF EXISTS lab_demo_view;
CREATE INDEX idx_lab_demo_label ON lab_dml_demo (label);
DROP INDEX idx_lab_demo_label ON lab_dml_demo;

-- TCL: run each block separately in a Workbench SQL tab.
START TRANSACTION;
INSERT INTO lab_dml_demo (id,label) VALUES (3,'Committed example')
  ON DUPLICATE KEY UPDATE label=VALUES(label);
COMMIT;

START TRANSACTION;
INSERT INTO lab_dml_demo (id,label) VALUES (4,'Rolled back example');
ROLLBACK;

START TRANSACTION;
INSERT INTO lab_dml_demo (id,label) VALUES (5,'Kept before savepoint')
  ON DUPLICATE KEY UPDATE label=VALUES(label);
SAVEPOINT before_second_insert;
INSERT INTO lab_dml_demo (id,label) VALUES (6,'Removed after savepoint')
  ON DUPLICATE KEY UPDATE label=VALUES(label);
ROLLBACK TO SAVEPOINT before_second_insert;
COMMIT;

-- DCL: these statements require an administrator-created account and suitable privileges.
-- Do not put database administrator credentials in the application configuration.
GRANT SELECT ON ecommerce_db.* TO 'shopsphere_reader'@'localhost';
REVOKE SELECT ON ecommerce_db.* FROM 'shopsphere_reader'@'localhost';
