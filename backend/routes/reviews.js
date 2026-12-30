const express = require('express');
const pool = require('../db');
const { requireFields, routeError } = require('./helpers');
const router = express.Router();

function validReview(customer_id, product_id, rating) {
  return Number.isInteger(Number(customer_id)) && Number(customer_id) > 0 &&
    Number.isInteger(Number(product_id)) && Number(product_id) > 0 &&
    Number.isInteger(Number(rating)) && Number(rating) >= 1 && Number(rating) <= 5;
}

router.get('/', async (_req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT r.*, c.name AS customer_name, p.product_name
      FROM Reviews r
      JOIN Customers c ON c.customer_id=r.customer_id
      JOIN Products p ON p.product_id=r.product_id
      ORDER BY r.review_date DESC, r.customer_id, r.product_id
    `);
    res.json(rows);
  } catch (error) { routeError(res, error); }
});

router.post('/', async (req, res) => {
  try {
    requireFields(req.body, ['customer_id', 'product_id', 'rating']);
    const { customer_id, product_id, rating, review_text, review_date } = req.body;
    if (!validReview(customer_id, product_id, rating)) {
      return res.status(400).json({ error: 'Choose a customer and product and enter a rating from 1 to 5.' });
    }
    await pool.execute(
      'INSERT INTO Reviews (customer_id,product_id,rating,review_text,review_date) VALUES (?,?,?,?,?)',
      [Number(customer_id), Number(product_id), Number(rating), review_text || null, review_date || new Date().toISOString().slice(0, 10)]
    );
    res.status(201).json({ customer_id: Number(customer_id), product_id: Number(product_id), rating: Number(rating) });
  } catch (error) { routeError(res, error); }
});

router.put('/:customerId/:productId', async (req, res) => {
  try {
    requireFields(req.body, ['rating', 'review_date']);
    const { rating, review_text, review_date } = req.body;
    if (!validReview(req.params.customerId, req.params.productId, rating)) {
      return res.status(400).json({ error: 'Enter a rating from 1 to 5.' });
    }
    await pool.execute(
      'UPDATE Reviews SET rating=?,review_text=?,review_date=? WHERE customer_id=? AND product_id=?',
      [Number(rating), review_text || null, review_date, req.params.customerId, req.params.productId]
    );
    const [[review]] = await pool.execute(
      'SELECT customer_id,product_id FROM Reviews WHERE customer_id=? AND product_id=?',
      [req.params.customerId, req.params.productId]
    );
    if (!review) return res.status(404).json({ error: 'Review not found.' });
    res.json({ customer_id: Number(req.params.customerId), product_id: Number(req.params.productId), rating: Number(rating) });
  } catch (error) { routeError(res, error); }
});

router.delete('/:customerId/:productId', async (req, res) => {
  try {
    const [result] = await pool.execute(
      'DELETE FROM Reviews WHERE customer_id=? AND product_id=?',
      [req.params.customerId, req.params.productId]
    );
    if (!result.affectedRows) return res.status(404).json({ error: 'Review not found.' });
    res.status(204).end();
  } catch (error) { routeError(res, error); }
});

module.exports = router;
