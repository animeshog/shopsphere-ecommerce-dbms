const express = require('express');
const pool = require('../db');
const { routeError } = require('./helpers');
const router = express.Router();

router.get('/search', async (req, res) => {
  const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (query.length < 2) return res.json([]);
  if (query.length > 80) return res.status(400).json({ error: 'Search must be 80 characters or fewer.' });

  const term = `%${query}%`;
  try {
    const [customers, products, categories, orders] = await Promise.all([
      pool.execute(`
        SELECT 'Customer' AS type, customer_id AS id, name AS title,
          CONCAT(email, ' · ', city) AS detail, 'customers' AS target_page
        FROM Customers
        WHERE name LIKE ? OR email LIKE ? OR phone LIKE ? OR city LIKE ?
        ORDER BY name LIMIT 5
      `, [term, term, term, term]),
      pool.execute(`
        SELECT 'Product' AS type, p.product_id AS id, p.product_name AS title,
          CONCAT(c.category_name, ' · ₹', p.price, ' · stock ', p.stock) AS detail,
          'products' AS target_page
        FROM Products p JOIN Categories c ON c.category_id=p.category_id
        WHERE p.product_name LIKE ? OR c.category_name LIKE ?
        ORDER BY p.product_name LIMIT 5
      `, [term, term]),
      pool.execute(`
        SELECT 'Category' AS type, category_id AS id, category_name AS title,
          COALESCE(description, '') AS detail, 'categories' AS target_page
        FROM Categories
        WHERE category_name LIKE ? OR description LIKE ?
        ORDER BY category_name LIMIT 5
      `, [term, term]),
      pool.execute(`
        SELECT 'Order' AS type, o.order_id AS id, CONCAT('Order #', o.order_id) AS title,
          CONCAT(c.name, ' · ', o.order_status, ' · ', DATE_FORMAT(o.order_date, '%Y-%m-%d')) AS detail,
          'orders' AS target_page
        FROM Orders o JOIN Customers c ON c.customer_id=o.customer_id
        WHERE c.name LIKE ? OR o.order_status LIKE ? OR CAST(o.order_id AS CHAR) LIKE ?
          OR DATE_FORMAT(o.order_date, '%Y-%m-%d') LIKE ?
          OR EXISTS (
            SELECT 1 FROM Order_Items oi JOIN Products p ON p.product_id=oi.product_id
            WHERE oi.order_id=o.order_id AND p.product_name LIKE ?
          )
        ORDER BY o.order_date DESC, o.order_id DESC LIMIT 5
      `, [term, term, term, term, term])
    ]);

    res.json([customers, products, categories, orders].flatMap(([rows]) => rows));
  } catch (error) {
    routeError(res, error);
  }
});

router.get('/', async (_req, res) => {
  try {
    const [[stats]] = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM Customers) AS customers,
        (SELECT COUNT(*) FROM Products) AS products,
        (SELECT COUNT(*) FROM Categories) AS categories,
        (SELECT COUNT(*) FROM Orders) AS orders,
        (SELECT COALESCE(SUM(amount), 0) FROM Payments WHERE payment_status = 'Paid') AS revenue
    `);
    const [recentOrders] = await pool.query(`
      SELECT o.order_id, c.name AS customer_name, o.order_date, o.total_amount, o.order_status
      FROM Orders o JOIN Customers c ON c.customer_id = o.customer_id
      ORDER BY o.order_date DESC, o.order_id DESC LIMIT 6
    `);
    const [topProducts] = await pool.query(`
      SELECT p.product_id, p.product_name, COALESCE(SUM(oi.quantity), 0) AS units_sold,
        COALESCE(SUM(oi.quantity * oi.price), 0) AS sales
      FROM Products p LEFT JOIN Order_Items oi ON oi.product_id = p.product_id
      GROUP BY p.product_id, p.product_name
      ORDER BY units_sold DESC, p.product_name LIMIT 5
    `);
    const [latestCustomers] = await pool.query(`
      SELECT customer_id, name, email, city, created_at
      FROM Customers ORDER BY created_at DESC, customer_id DESC LIMIT 5
    `);
    const [orderStatuses] = await pool.query(`
      SELECT order_status, COUNT(*) AS order_count FROM Orders GROUP BY order_status
    `);
    res.json({ stats, recentOrders, topProducts, latestCustomers, orderStatuses });
  } catch (error) {
    routeError(res, error);
  }
});

module.exports = router;
