const express = require('express');
const pool = require('../db');
const { routeError } = require('./helpers');
const router = express.Router();

const demos = [
  { id: 'ddl-create', category: 'DDL', name: 'CREATE TABLE', explanation: 'Creates a disposable table for safe schema experiments.', sql: 'CREATE TABLE IF NOT EXISTS lab_ddl_demo (demo_id INT PRIMARY KEY, label VARCHAR(60))', run: async (conn) => { await conn.query(demos.find((d) => d.id === 'ddl-create').sql); return conn.query('SELECT * FROM lab_ddl_demo'); } },
  { id: 'ddl-alter', category: 'DDL', name: 'ALTER TABLE', explanation: 'Adds an optional column to the disposable demonstration table.', sql: 'ALTER TABLE lab_ddl_demo ADD COLUMN note VARCHAR(100)', run: async (conn) => { await conn.query('CREATE TABLE IF NOT EXISTS lab_ddl_demo (demo_id INT PRIMARY KEY, label VARCHAR(60))'); const [columns] = await conn.query('SHOW COLUMNS FROM lab_ddl_demo'); if (!columns.some((column) => column.Field === 'note')) await conn.query(demos.find((d) => d.id === 'ddl-alter').sql); return conn.query('SHOW COLUMNS FROM lab_ddl_demo'); } },
  { id: 'ddl-drop', category: 'DDL', name: 'DROP TABLE', explanation: 'Removes only the disposable DDL demonstration table.', sql: 'DROP TABLE IF EXISTS lab_ddl_demo', run: async (conn) => conn.query(demos.find((d) => d.id === 'ddl-drop').sql) },
  { id: 'ddl-truncate', category: 'DDL', name: 'TRUNCATE TABLE', explanation: 'Removes every row from the disposable DDL table but keeps its structure.', sql: 'TRUNCATE TABLE lab_ddl_demo', run: async (conn) => { await conn.query('CREATE TABLE IF NOT EXISTS lab_ddl_demo (demo_id INT PRIMARY KEY, label VARCHAR(60))'); await conn.query("INSERT IGNORE INTO lab_ddl_demo (demo_id,label) VALUES (1,'Example row')"); await conn.query(demos.find((d) => d.id === 'ddl-truncate').sql); return conn.query('SELECT * FROM lab_ddl_demo'); } },
  { id: 'dml-insert', category: 'DML', name: 'INSERT', explanation: 'Inserts or refreshes one row in the isolated DML demo table.', sql: "INSERT INTO lab_dml_demo (id,label) VALUES (2,'Inserted from SQL Lab') ON DUPLICATE KEY UPDATE label=VALUES(label)", operation: 'dml' },
  { id: 'dml-update', category: 'DML', name: 'UPDATE', explanation: 'Updates the sample row in the isolated DML demo table.', sql: "UPDATE lab_dml_demo SET label='Updated in SQL Lab' WHERE id=1", operation: 'dml' },
  { id: 'dml-delete', category: 'DML', name: 'DELETE', explanation: 'Deletes the SQL Lab inserted row, not application records.', sql: 'DELETE FROM lab_dml_demo WHERE id=2', operation: 'dml' },
  { id: 'dql-select', category: 'DQL', name: 'SELECT', explanation: 'Reads customer names and cities from the live database.', sql: 'SELECT customer_id, name, city FROM Customers ORDER BY customer_id LIMIT 10' },
  { id: 'dql-where', category: 'DQL', name: 'WHERE', explanation: 'Filters products priced above ₹2,000.', sql: 'SELECT product_name, price FROM Products WHERE price > 2000 ORDER BY price DESC' },
  { id: 'dql-distinct', category: 'DQL', name: 'DISTINCT', explanation: 'Lists each customer city once.', sql: 'SELECT DISTINCT city FROM Customers ORDER BY city' },
  { id: 'dql-order', category: 'DQL', name: 'ORDER BY', explanation: 'Sorts products by price from low to high.', sql: 'SELECT product_name, price FROM Products ORDER BY price ASC LIMIT 10' },
  { id: 'dql-group', category: 'DQL', name: 'GROUP BY', explanation: 'Counts products in each category.', sql: 'SELECT c.category_name, COUNT(p.product_id) AS product_count FROM Categories c LEFT JOIN Products p ON p.category_id=c.category_id GROUP BY c.category_id, c.category_name ORDER BY product_count DESC' },
  { id: 'dql-having', category: 'DQL', name: 'HAVING', explanation: 'Shows categories that contain at least four products.', sql: 'SELECT c.category_name, COUNT(p.product_id) AS product_count FROM Categories c JOIN Products p ON p.category_id=c.category_id GROUP BY c.category_id, c.category_name HAVING COUNT(p.product_id) >= 4' },
  { id: 'join-inner', category: 'JOINS', name: 'INNER JOIN', explanation: 'Matches each order to its customer.', sql: 'SELECT o.order_id, c.name AS customer, o.total_amount FROM Orders o INNER JOIN Customers c ON c.customer_id=o.customer_id ORDER BY o.order_id LIMIT 10' },
  { id: 'join-left', category: 'JOINS', name: 'LEFT JOIN', explanation: 'Includes all customers, including those with no order.', sql: 'SELECT c.customer_id, c.name, o.order_id FROM Customers c LEFT JOIN Orders o ON o.customer_id=c.customer_id ORDER BY c.customer_id LIMIT 25' },
  { id: 'join-right', category: 'JOINS', name: 'RIGHT JOIN', explanation: 'Includes every product, even products without order items.', sql: 'SELECT p.product_name, oi.order_id, oi.quantity FROM Order_Items oi RIGHT JOIN Products p ON p.product_id=oi.product_id ORDER BY p.product_id LIMIT 25' },
  { id: 'join-cross', category: 'JOINS', name: 'CROSS JOIN', explanation: 'Pairs each of the first three categories with a sample customer (Cartesian product).', sql: 'SELECT c.category_name, u.name AS customer FROM (SELECT * FROM Categories ORDER BY category_id LIMIT 3) c CROSS JOIN (SELECT * FROM Customers ORDER BY customer_id LIMIT 3) u' },
  { id: 'join-self', category: 'JOINS', name: 'SELF JOIN', explanation: 'Finds distinct customers who live in the same city.', sql: 'SELECT a.name AS customer_one, b.name AS customer_two, a.city FROM Customers a JOIN Customers b ON a.city=b.city AND a.customer_id < b.customer_id ORDER BY a.city LIMIT 15' },
  { id: 'sub-single', category: 'SUBQUERIES', name: 'Single-row subquery', explanation: 'Finds products costing more than the average product price.', sql: 'SELECT product_name, price FROM Products WHERE price > (SELECT AVG(price) FROM Products) ORDER BY price DESC' },
  { id: 'sub-multiple', category: 'SUBQUERIES', name: 'Multiple-row subquery', explanation: 'Finds customers who purchased a product in Electronics.', sql: "SELECT DISTINCT c.customer_id, c.name FROM Customers c WHERE c.customer_id IN (SELECT o.customer_id FROM Orders o JOIN Order_Items oi ON oi.order_id=o.order_id JOIN Products p ON p.product_id=oi.product_id JOIN Categories cat ON cat.category_id=p.category_id WHERE cat.category_name='Electronics') ORDER BY c.name" },
  { id: 'sub-nested', category: 'SUBQUERIES', name: 'Nested subquery', explanation: 'Finds customers whose total spending is above average customer spending.', sql: 'SELECT c.customer_id, c.name, SUM(o.total_amount) AS spending FROM Customers c JOIN Orders o ON o.customer_id=c.customer_id GROUP BY c.customer_id, c.name HAVING SUM(o.total_amount) > (SELECT AVG(customer_total) FROM (SELECT SUM(total_amount) AS customer_total FROM Orders GROUP BY customer_id) totals) ORDER BY spending DESC' },
  { id: 'sub-correlated', category: 'SUBQUERIES', name: 'Correlated subquery', explanation: 'Finds each category’s products priced above that category’s average.', sql: 'SELECT p.product_name, p.price, c.category_name FROM Products p JOIN Categories c ON c.category_id=p.category_id WHERE p.price > (SELECT AVG(p2.price) FROM Products p2 WHERE p2.category_id=p.category_id) ORDER BY c.category_name, p.price DESC' },
  { id: 'op-in', category: 'SQL OPERATORS', name: 'IN', explanation: 'Selects orders with one of the listed statuses.', sql: "SELECT order_id, order_status, total_amount FROM Orders WHERE order_status IN ('Pending','Processing') ORDER BY order_id" },
  { id: 'op-not-in', category: 'SQL OPERATORS', name: 'NOT IN', explanation: 'Finds customers whose IDs are not in the placed-orders list.', sql: 'SELECT customer_id, name FROM Customers WHERE customer_id NOT IN (SELECT customer_id FROM Orders) ORDER BY customer_id' },
  { id: 'op-any', category: 'SQL OPERATORS', name: 'ANY', explanation: 'Finds products priced higher than at least one product in Books.', sql: "SELECT product_name, price FROM Products WHERE price > ANY (SELECT p.price FROM Products p JOIN Categories c ON c.category_id=p.category_id WHERE c.category_name='Books') ORDER BY price DESC LIMIT 10" },
  { id: 'op-all', category: 'SQL OPERATORS', name: 'ALL', explanation: 'Finds products priced higher than every product in Books.', sql: "SELECT product_name, price FROM Products WHERE price > ALL (SELECT p.price FROM Products p JOIN Categories c ON c.category_id=p.category_id WHERE c.category_name='Books') ORDER BY price DESC" },
  { id: 'op-between', category: 'SQL OPERATORS', name: 'BETWEEN', explanation: 'Filters products within an inclusive price range.', sql: 'SELECT product_name, price FROM Products WHERE price BETWEEN 1000 AND 3000 ORDER BY price' },
  { id: 'op-like', category: 'SQL OPERATORS', name: 'LIKE', explanation: 'Finds customer names beginning with A.', sql: "SELECT customer_id, name FROM Customers WHERE name LIKE 'A%' ORDER BY name" },
  { id: 'exists-orders', category: 'EXISTS', name: 'EXISTS — customers with orders', explanation: 'Returns customers for whom a related order exists.', sql: 'SELECT c.customer_id, c.name FROM Customers c WHERE EXISTS (SELECT 1 FROM Orders o WHERE o.customer_id=c.customer_id) ORDER BY c.name' },
  { id: 'not-exists-orders', category: 'EXISTS', name: 'NOT EXISTS — customers without orders', explanation: 'Returns customers who have never placed an order.', sql: 'SELECT c.customer_id, c.name FROM Customers c WHERE NOT EXISTS (SELECT 1 FROM Orders o WHERE o.customer_id=c.customer_id) ORDER BY c.customer_id' },
  { id: 'exists-reviews', category: 'EXISTS', name: 'EXISTS — reviewed products', explanation: 'Returns products with at least one review.', sql: 'SELECT p.product_id, p.product_name FROM Products p WHERE EXISTS (SELECT 1 FROM Reviews r WHERE r.product_id=p.product_id) ORDER BY p.product_name' },
  { id: 'not-exists-items', category: 'EXISTS', name: 'NOT EXISTS — never ordered products', explanation: 'Returns products that do not appear in any order item.', sql: 'SELECT p.product_id, p.product_name FROM Products p WHERE NOT EXISTS (SELECT 1 FROM Order_Items oi WHERE oi.product_id=p.product_id) ORDER BY p.product_id' },
  { id: 'agg-count', category: 'AGGREGATES', name: 'COUNT()', explanation: 'Counts all customers in the live database.', sql: 'SELECT COUNT(*) AS customer_count FROM Customers' },
  { id: 'agg-sum', category: 'AGGREGATES', name: 'SUM()', explanation: 'Totals revenue from successfully paid orders.', sql: "SELECT COALESCE(SUM(amount),0) AS paid_revenue FROM Payments WHERE payment_status='Paid'" },
  { id: 'agg-avg', category: 'AGGREGATES', name: 'AVG()', explanation: 'Calculates the average product price.', sql: 'SELECT ROUND(AVG(price),2) AS average_price FROM Products' },
  { id: 'agg-min', category: 'AGGREGATES', name: 'MIN()', explanation: 'Finds the lowest current product price.', sql: 'SELECT product_name, price FROM Products WHERE price=(SELECT MIN(price) FROM Products)' },
  { id: 'agg-max', category: 'AGGREGATES', name: 'MAX()', explanation: 'Finds the highest current product price.', sql: 'SELECT product_name, price FROM Products WHERE price=(SELECT MAX(price) FROM Products)' },
  { id: 'other-union', category: 'OTHER SQL', name: 'UNION', explanation: 'Combines customer and category names and removes duplicates.', sql: 'SELECT name AS label FROM Customers UNION SELECT category_name AS label FROM Categories ORDER BY label LIMIT 15' },
  { id: 'other-union-all', category: 'OTHER SQL', name: 'UNION ALL', explanation: 'Combines customer and category names while retaining duplicates.', sql: 'SELECT city AS label FROM Customers UNION ALL SELECT category_name AS label FROM Categories LIMIT 15' },
  { id: 'other-case', category: 'OTHER SQL', name: 'CASE', explanation: 'Groups products into simple price bands.', sql: "SELECT product_name, price, CASE WHEN price >= 3000 THEN 'Premium' WHEN price >= 1000 THEN 'Standard' ELSE 'Budget' END AS price_band FROM Products ORDER BY price DESC" },
  { id: 'view-create', category: 'OTHER SQL', name: 'CREATE VIEW', explanation: 'Creates a view of the isolated SQL Lab demo rows.', sql: 'CREATE OR REPLACE VIEW lab_demo_view AS SELECT id, label FROM lab_dml_demo', run: async (conn) => { await ensureDmlTable(conn); await conn.query(demos.find((d) => d.id === 'view-create').sql); return conn.query('SELECT * FROM lab_demo_view'); } },
  { id: 'view-update', category: 'OTHER SQL', name: 'UPDATE VIEW', explanation: 'Updates the disposable DML row through an updatable view.', sql: "UPDATE lab_demo_view SET label='Updated through view' WHERE id=1", run: async (conn) => { await ensureDmlTable(conn); await conn.query('CREATE OR REPLACE VIEW lab_demo_view AS SELECT id, label FROM lab_dml_demo'); await conn.query(demos.find((d) => d.id === 'view-update').sql); return conn.query('SELECT * FROM lab_demo_view'); } },
  { id: 'view-drop', category: 'OTHER SQL', name: 'DROP VIEW', explanation: 'Removes only the view created for this demonstration.', sql: 'DROP VIEW IF EXISTS lab_demo_view', run: async (conn) => conn.query(demos.find((d) => d.id === 'view-drop').sql) },
  { id: 'index-create', category: 'OTHER SQL', name: 'CREATE INDEX', explanation: 'Adds an index to the disposable SQL Lab table.', sql: 'CREATE INDEX idx_lab_demo_label ON lab_dml_demo (label)', run: async (conn) => { await ensureDmlTable(conn); const [indexes] = await conn.query("SHOW INDEX FROM lab_dml_demo WHERE Key_name='idx_lab_demo_label'"); if (!indexes.length) await conn.query(demos.find((d) => d.id === 'index-create').sql); return conn.query('SHOW INDEX FROM lab_dml_demo'); } },
  { id: 'index-drop', category: 'OTHER SQL', name: 'DROP INDEX', explanation: 'Removes the SQL Lab index if it exists.', sql: 'DROP INDEX idx_lab_demo_label ON lab_dml_demo', run: async (conn) => { await ensureDmlTable(conn); const [indexes] = await conn.query("SHOW INDEX FROM lab_dml_demo WHERE Key_name='idx_lab_demo_label'"); if (indexes.length) await conn.query(demos.find((d) => d.id === 'index-drop').sql); return conn.query('SHOW INDEX FROM lab_dml_demo'); } },
  { id: 'tx-commit', category: 'TCL', name: 'COMMIT', explanation: 'Commits a sample change to the isolated DML demo table.', sql: "INSERT INTO lab_dml_demo (id,label) VALUES (3,'Committed example') ON DUPLICATE KEY UPDATE label=VALUES(label)", operation: 'commit' },
  { id: 'tx-rollback', category: 'TCL', name: 'ROLLBACK', explanation: 'Inserts a temporary sample row and rolls it back; it will not remain.', sql: "INSERT INTO lab_dml_demo (id,label) VALUES (4,'Rolled back example')", operation: 'rollback' },
  { id: 'tx-savepoint', category: 'TCL', name: 'SAVEPOINT', explanation: 'Keeps the first sample insert and rolls back only the second insert to a savepoint.', sql: "INSERT INTO lab_dml_demo (id,label) VALUES (5,'Kept before savepoint'); SAVEPOINT before_second_insert; INSERT INTO lab_dml_demo (id,label) VALUES (6,'Removed after savepoint')", operation: 'savepoint' },
  { id: 'dcl-grant', category: 'DCL', name: 'GRANT', explanation: 'Privilege-management script for an administrator to run manually in MySQL Workbench; the application does not execute it.', sql: "GRANT SELECT ON ecommerce_db.* TO 'shopsphere_reader'@'localhost'", manual: true },
  { id: 'dcl-revoke', category: 'DCL', name: 'REVOKE', explanation: 'Privilege-management script for an administrator to run manually in MySQL Workbench; the application does not execute it.', sql: "REVOKE SELECT ON ecommerce_db.* FROM 'shopsphere_reader'@'localhost'", manual: true }
];

async function ensureDmlTable(connection) {
  await connection.query('CREATE TABLE IF NOT EXISTS lab_dml_demo (id INT PRIMARY KEY, label VARCHAR(100) NOT NULL) ENGINE=InnoDB');
  await connection.query("INSERT IGNORE INTO lab_dml_demo (id,label) VALUES (1,'Original example')");
}

router.get('/catalog', (_req, res) => {
  res.json(demos.map(({ id, category, name, explanation, sql, manual }) => ({
    id, category, name, explanation, sql, ...(manual && { manual: true })
  })));
});

router.post('/lab/:id', async (req, res) => {
  const demo = demos.find((item) => item.id === req.params.id);
  if (!demo) return res.status(404).json({ error: 'SQL demonstration not found.' });
  if (demo.manual) return res.json({ manual: true, sql: demo.sql, message: 'Not executed. Run this script manually in MySQL Workbench with an appropriately privileged account.' });

  let connection;
  try {
    connection = await pool.getConnection();
    let rows = [];
    let affectedRows = 0;
    if (demo.operation === 'dml') {
      await ensureDmlTable(connection);
      const [result] = await connection.query(demo.sql);
      affectedRows = result.affectedRows;
      [rows] = await connection.query('SELECT * FROM lab_dml_demo ORDER BY id');
    } else if (demo.operation === 'commit' || demo.operation === 'rollback' || demo.operation === 'savepoint') {
      await ensureDmlTable(connection);
      await connection.beginTransaction();
      if (demo.operation === 'commit') {
        await connection.query(demo.sql);
        await connection.commit();
        [rows] = await connection.query('SELECT * FROM lab_dml_demo ORDER BY id');
      } else if (demo.operation === 'rollback') {
        await connection.query(demo.sql);
        await connection.rollback();
        [rows] = await connection.query('SELECT * FROM lab_dml_demo ORDER BY id');
      } else {
        await connection.query("INSERT INTO lab_dml_demo (id,label) VALUES (5,'Kept before savepoint') ON DUPLICATE KEY UPDATE label=VALUES(label)");
        await connection.query('SAVEPOINT before_second_insert');
        await connection.query("INSERT INTO lab_dml_demo (id,label) VALUES (6,'Removed after savepoint') ON DUPLICATE KEY UPDATE label=VALUES(label)");
        await connection.query('ROLLBACK TO SAVEPOINT before_second_insert');
        await connection.commit();
        [rows] = await connection.query('SELECT * FROM lab_dml_demo ORDER BY id');
      }
    } else {
      const [result] = demo.run
        ? await demo.run(connection)
        : await connection.query(demo.sql);
      if (Array.isArray(result)) rows = result;
      else affectedRows = result.affectedRows || 0;
    }
    res.json({ success: true, rows, affectedRows, sql: demo.sql, message: 'Query executed successfully against MySQL.' });
  } catch (error) {
    if (connection) {
      try { await connection.rollback(); } catch { /* No transaction was active. */ }
    }
    res.status(400).json({ error: error.sqlMessage || error.message || 'MySQL could not execute this demonstration.' });
  } finally {
    if (connection) connection.release();
  }
});

const allowedTables = new Set(['customers', 'categories', 'products', 'orders', 'order_items', 'payments', 'reviews']);
const forbiddenSql = /\b(insert|update|delete|replace|drop|alter|create|truncate|grant|revoke|call|do|handler|load_file|sleep|benchmark|outfile|dumpfile|into|lock|unlock|set|prepare|execute|deallocate|commit|rollback|savepoint|release)\b/i;
const forbiddenFunctions = /\b(sleep|benchmark|load_file|get_lock|release_lock)\s*\(/i;

function validateReadOnlyQuery(sql) {
  if (typeof sql !== 'string' || sql.length > 2000) return 'Enter a query shorter than 2,000 characters.';
  const trimmed = sql.trim();
  if (!/^select\b/i.test(trimmed)) return 'Only a single read-only SELECT query is allowed.';
  if (/[;#]|--|\/\*|\*\//.test(trimmed)) return 'Semicolons and SQL comments are not allowed.';
  if (forbiddenSql.test(trimmed) || forbiddenFunctions.test(trimmed)) return 'This query contains a restricted SQL command or function.';
  if (/\bfrom\s+`?[a-z_][\w$]*`?(?:\s+(?:as\s+)?[a-z_][\w$]*)?\s*,\s*`?[a-z_][\w$]*`?/i.test(trimmed)) {
    return 'Use explicit JOIN syntax instead of comma-separated tables.';
  }
  const sources = [...trimmed.matchAll(/\b(?:from|join)\s+`?([a-z_][\w$]*)`?/gi)].map((match) => match[1].toLowerCase());
  if (!sources.length || sources.some((table) => !allowedTables.has(table))) {
    return 'Query Explorer can read only the seven ecommerce tables.';
  }
  return null;
}

router.post('/explorer', async (req, res) => {
  const sql = req.body.sql;
  const validationError = validateReadOnlyQuery(sql);
  if (validationError) return res.status(400).json({ error: validationError });
  let connection;
  try {
    connection = await pool.getConnection();
    await connection.query('SET SESSION MAX_EXECUTION_TIME=3000');
    await connection.query('START TRANSACTION READ ONLY');
    const [rows, fields] = await connection.query(sql);
    await connection.rollback();
    res.json({
      success: true,
      category: 'DQL',
      rows: rows.slice(0, 200),
      columns: fields.map((field) => field.name),
      truncated: rows.length > 200,
      message: `SELECT completed successfully (${rows.length} row${rows.length === 1 ? '' : 's'}).`
    });
  } catch (error) {
    if (connection) {
      try { await connection.rollback(); } catch { /* Transaction may not have started. */ }
    }
    res.status(400).json({ error: error.sqlMessage || error.message || 'MySQL could not execute this query.' });
  } finally {
    if (connection) connection.release();
  }
});

module.exports = router;
