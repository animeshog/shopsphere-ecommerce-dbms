const express = require('express');
const pool = require('../db');
const { requireFields, requireText, requireEmail, routeError } = require('./helpers');
const router = express.Router();

router.get('/', async (_req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM Customers ORDER BY customer_id DESC');
    res.json(rows);
  } catch (error) { routeError(res, error); }
});

router.post('/', async (req, res) => {
  try {
    requireFields(req.body, ['name', 'email', 'phone', 'city']);
    requireText(req.body.name, 'Name', 100);
    requireEmail(req.body.email);
    requireText(req.body.phone, 'Phone', 25);
    requireText(req.body.city, 'City', 80);
    const { name, email, phone, city } = req.body;
    const [result] = await pool.execute(
      'INSERT INTO Customers (name,email,phone,city) VALUES (?,?,?,?)',
      [name.trim(), email.trim(), phone.trim(), city.trim()]
    );
    const [[customer]] = await pool.execute('SELECT * FROM Customers WHERE customer_id = ?', [result.insertId]);
    res.status(201).json(customer);
  } catch (error) { routeError(res, error); }
});

router.put('/:id', async (req, res) => {
  try {
    requireFields(req.body, ['name', 'email', 'phone', 'city']);
    requireText(req.body.name, 'Name', 100);
    requireEmail(req.body.email);
    requireText(req.body.phone, 'Phone', 25);
    requireText(req.body.city, 'City', 80);
    const { name, email, phone, city } = req.body;
    await pool.execute(
      'UPDATE Customers SET name=?, email=?, phone=?, city=? WHERE customer_id=?',
      [name.trim(), email.trim(), phone.trim(), city.trim(), req.params.id]
    );
    const [[customer]] = await pool.execute('SELECT * FROM Customers WHERE customer_id=?', [req.params.id]);
    if (!customer) return res.status(404).json({ error: 'Customer not found.' });
    res.json(customer);
  } catch (error) { routeError(res, error); }
});

router.delete('/:id', async (req, res) => {
  try {
    const [result] = await pool.execute('DELETE FROM Customers WHERE customer_id=?', [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ error: 'Customer not found.' });
    res.status(204).end();
  } catch (error) { routeError(res, error); }
});

module.exports = router;
