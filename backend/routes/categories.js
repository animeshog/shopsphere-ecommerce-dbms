const express = require('express');
const pool = require('../db');
const { requireFields, requireText, routeError } = require('./helpers');
const router = express.Router();

router.get('/', async (_req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT c.category_id, c.category_name, c.description, COUNT(p.product_id) AS product_count
      FROM Categories c LEFT JOIN Products p ON p.category_id=c.category_id
      GROUP BY c.category_id ORDER BY c.category_name
    `);
    res.json(rows);
  } catch (error) { routeError(res, error); }
});

router.post('/', async (req, res) => {
  try {
    requireFields(req.body, ['category_name']);
    requireText(req.body.category_name, 'Category name', 80);
    const [result] = await pool.execute(
      'INSERT INTO Categories (category_name,description) VALUES (?,?)',
      [req.body.category_name.trim(), req.body.description || null]
    );
    const [[category]] = await pool.execute('SELECT * FROM Categories WHERE category_id=?', [result.insertId]);
    res.status(201).json(category);
  } catch (error) { routeError(res, error); }
});

router.put('/:id', async (req, res) => {
  try {
    requireFields(req.body, ['category_name']);
    requireText(req.body.category_name, 'Category name', 80);
    await pool.execute(
      'UPDATE Categories SET category_name=?, description=? WHERE category_id=?',
      [req.body.category_name.trim(), req.body.description || null, req.params.id]
    );
    const [[category]] = await pool.execute('SELECT * FROM Categories WHERE category_id=?', [req.params.id]);
    if (!category) return res.status(404).json({ error: 'Category not found.' });
    res.json(category);
  } catch (error) { routeError(res, error); }
});

router.delete('/:id', async (req, res) => {
  try {
    const [result] = await pool.execute('DELETE FROM Categories WHERE category_id=?', [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ error: 'Category not found.' });
    res.status(204).end();
  } catch (error) { routeError(res, error); }
});

module.exports = router;
