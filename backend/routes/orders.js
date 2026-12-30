const express = require('express');
const pool = require('../db');
const { requireFields, routeError } = require('./helpers');
const router = express.Router();
const allowedStatuses = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

router.get('/', async (_req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT o.*, c.name AS customer_name,
        GROUP_CONCAT(CONCAT(p.product_name, ' × ', oi.quantity) ORDER BY p.product_name SEPARATOR ', ') AS items
      FROM Orders o JOIN Customers c ON c.customer_id=o.customer_id
      LEFT JOIN Order_Items oi ON oi.order_id=o.order_id
      LEFT JOIN Products p ON p.product_id=oi.product_id
      GROUP BY o.order_id, c.name ORDER BY o.order_date DESC, o.order_id DESC
    `);
    res.json(rows);
  } catch (error) { routeError(res, error); }
});

router.post('/', async (req, res) => {
  let connection;
  try {
    connection = await pool.getConnection();
    requireFields(req.body, ['customer_id', 'items']);
    const { customer_id, items, order_status = 'Pending', order_date } = req.body;
    if (!Number.isInteger(Number(customer_id)) || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Choose a customer and at least one order item.' });
    }
    if (!allowedStatuses.includes(order_status)) return res.status(400).json({ error: 'Invalid order status.' });
    if (items.some((item) => !item || typeof item !== 'object')) {
      return res.status(400).json({ error: 'Order items must be valid product and quantity records.' });
    }
    const productIds = items.map((item) => Number(item.product_id));
    if (productIds.some((id) => !Number.isInteger(id) || id < 1) ||
        items.some((item) => !Number.isInteger(Number(item.quantity)) || Number(item.quantity) < 1) ||
        new Set(productIds).size !== productIds.length) {
      return res.status(400).json({ error: 'Each item needs a unique product and positive whole-number quantity.' });
    }
    await connection.beginTransaction();
    const placeholders = productIds.map(() => '?').join(',');
    const [products] = await connection.execute(
      `SELECT product_id, price FROM Products WHERE product_id IN (${placeholders})`,
      productIds
    );
    if (products.length !== items.length) {
      await connection.rollback();
      return res.status(400).json({ error: 'One or more selected products do not exist.' });
    }
    const prices = new Map(products.map((product) => [product.product_id, product.price]));
    const totalCents = items.reduce(
      (sum, item) => sum + Math.round(prices.get(Number(item.product_id)) * 100) * Number(item.quantity),
      0
    );
    const total = totalCents / 100;
    const [created] = await connection.execute(
      'INSERT INTO Orders (customer_id,order_date,total_amount,order_status) VALUES (?,?,?,?)',
      [Number(customer_id), order_date || new Date().toISOString().slice(0, 10), total, order_status]
    );
    for (const item of items) {
      await connection.execute(
        'INSERT INTO Order_Items (order_id,product_id,quantity,price) VALUES (?,?,?,?)',
        [created.insertId, Number(item.product_id), Number(item.quantity), prices.get(Number(item.product_id))]
      );
    }
    await connection.commit();
    res.status(201).json({ order_id: created.insertId, total_amount: total, order_status });
  } catch (error) {
    if (connection) await connection.rollback();
    routeError(res, error);
  } finally {
    if (connection) connection.release();
  }
});

router.put('/:id', async (req, res) => {
  try {
    requireFields(req.body, ['order_status']);
    if (!allowedStatuses.includes(req.body.order_status)) return res.status(400).json({ error: 'Invalid order status.' });
    await pool.execute('UPDATE Orders SET order_status=? WHERE order_id=?', [req.body.order_status, req.params.id]);
    const [[order]] = await pool.execute('SELECT order_id FROM Orders WHERE order_id=?', [req.params.id]);
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    res.json({ order_id: Number(req.params.id), order_status: req.body.order_status });
  } catch (error) { routeError(res, error); }
});

router.delete('/:id', async (req, res) => {
  try {
    const [result] = await pool.execute('DELETE FROM Orders WHERE order_id=?', [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ error: 'Order not found.' });
    res.status(204).end();
  } catch (error) { routeError(res, error); }
});

module.exports = router;
