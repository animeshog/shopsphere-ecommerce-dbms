const express = require('express');
const pool = require('../db');
const { requireFields, requireText, routeError } = require('./helpers');
const router = express.Router();
const paymentStatuses = ['Pending', 'Paid', 'Failed', 'Refunded'];

router.get('/', async (_req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT p.*, o.total_amount AS order_total, c.name AS customer_name
      FROM Payments p
      JOIN Orders o ON o.order_id=p.order_id
      JOIN Customers c ON c.customer_id=o.customer_id
      ORDER BY p.payment_date DESC, p.order_id DESC
    `);
    res.json(rows);
  } catch (error) { routeError(res, error); }
});

router.post('/', async (req, res) => {
  try {
    requireFields(req.body, ['order_id', 'payment_method', 'amount']);
    requireText(req.body.payment_method, 'Payment method', 30);
    const { order_id, payment_method, payment_status = 'Pending', amount, payment_date } = req.body;
    if (!Number.isInteger(Number(order_id)) || Number(order_id) < 1 ||
        !Number.isFinite(Number(amount)) || Number(amount) < 0 ||
        !paymentStatuses.includes(payment_status)) {
      return res.status(400).json({ error: 'Order, payment amount or payment status is invalid.' });
    }
    await pool.execute(
      'INSERT INTO Payments (order_id,payment_date,payment_method,payment_status,amount) VALUES (?,?,?,?,?)',
      [Number(order_id), payment_date || new Date().toISOString().slice(0, 10), payment_method.trim(), payment_status, Number(amount)]
    );
    res.status(201).json({ order_id: Number(order_id), payment_status });
  } catch (error) { routeError(res, error); }
});

router.put('/:id', async (req, res) => {
  try {
    requireFields(req.body, ['payment_date', 'payment_method', 'payment_status', 'amount']);
    requireText(req.body.payment_method, 'Payment method', 30);
    const { payment_date, payment_method, payment_status, amount } = req.body;
    if (!paymentStatuses.includes(payment_status) || !Number.isFinite(Number(amount)) || Number(amount) < 0) {
      return res.status(400).json({ error: 'Payment amount or payment status is invalid.' });
    }
    await pool.execute(
      'UPDATE Payments SET payment_date=?,payment_method=?,payment_status=?,amount=? WHERE order_id=?',
      [payment_date, payment_method.trim(), payment_status, Number(amount), req.params.id]
    );
    const [[payment]] = await pool.execute('SELECT order_id FROM Payments WHERE order_id=?', [req.params.id]);
    if (!payment) return res.status(404).json({ error: 'Payment not found.' });
    res.json({ order_id: Number(req.params.id), payment_status });
  } catch (error) { routeError(res, error); }
});

router.delete('/:id', async (req, res) => {
  try {
    const [result] = await pool.execute('DELETE FROM Payments WHERE order_id=?', [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ error: 'Payment not found.' });
    res.status(204).end();
  } catch (error) { routeError(res, error); }
});

module.exports = router;
