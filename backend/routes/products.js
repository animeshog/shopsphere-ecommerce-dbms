const express = require('express');
const pool = require('../db');
const { requireFields, requireText, routeError } = require('./helpers');
const router = express.Router();

router.get('/', async (_req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT p.*, c.category_name
      FROM Products p JOIN Categories c ON c.category_id=p.category_id
      ORDER BY p.product_id DESC
    `);
    res.json(rows);
  } catch (error) { routeError(res, error); }
});

router.post('/', async (req, res) => {
  try {
    requireFields(req.body, ['product_name', 'price', 'stock', 'category_id']);
    requireText(req.body.product_name, 'Product name', 120);
    const { product_name, price, stock, category_id } = req.body;
    if (!Number.isFinite(Number(price)) || Number(price) < 0 ||
        !Number.isInteger(Number(stock)) || Number(stock) < 0 ||
        !Number.isInteger(Number(category_id)) || Number(category_id) < 1) {
      return res.status(400).json({ error: 'Price, stock and category are invalid.' });
    }
    const [result] = await pool.execute(
      'INSERT INTO Products (product_name,price,stock,category_id) VALUES (?,?,?,?)',
      [product_name.trim(), price, stock, category_id]
    );
    const [[product]] = await pool.execute(
      'SELECT p.*, c.category_name FROM Products p JOIN Categories c USING(category_id) WHERE product_id=?',
      [result.insertId]
    );
    res.status(201).json(product);
  } catch (error) { routeError(res, error); }
});

router.put('/:id', async (req, res) => {
  try {
    requireFields(req.body, ['product_name', 'price', 'stock', 'category_id']);
    requireText(req.body.product_name, 'Product name', 120);
    const { product_name, price, stock, category_id } = req.body;
    if (!Number.isFinite(Number(price)) || Number(price) < 0 ||
        !Number.isInteger(Number(stock)) || Number(stock) < 0 ||
        !Number.isInteger(Number(category_id)) || Number(category_id) < 1) {
      return res.status(400).json({ error: 'Price, stock and category are invalid.' });
    }
    await pool.execute(
      'UPDATE Products SET product_name=?,price=?,stock=?,category_id=? WHERE product_id=?',
      [product_name.trim(), price, stock, category_id, req.params.id]
    );
    const [[product]] = await pool.execute(
      'SELECT p.*, c.category_name FROM Products p JOIN Categories c USING(category_id) WHERE product_id=?',
      [req.params.id]
    );
    if (!product) return res.status(404).json({ error: 'Product not found.' });
    res.json(product);
  } catch (error) { routeError(res, error); }
});

router.delete('/:id', async (req, res) => {
  try {
    const [result] = await pool.execute('DELETE FROM Products WHERE product_id=?', [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ error: 'Product not found.' });
    res.status(204).end();
  } catch (error) { routeError(res, error); }
});

module.exports = router;
