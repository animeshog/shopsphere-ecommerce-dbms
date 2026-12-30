const path = require('node:path');
const express = require('express');
const pool = require('./db');

const app = express();
app.use(express.json({ limit: '100kb' }));
app.use('/vendor/bootstrap', express.static(path.join(__dirname, 'node_modules', 'bootstrap', 'dist')));
app.use('/vendor/bootstrap-icons', express.static(path.join(__dirname, 'node_modules', 'bootstrap-icons', 'font')));
const { router: authRouter, requireAuth } = require('./routes/auth');
app.use('/api/auth', authRouter);
app.use('/api', requireAuth);
app.use('/api/customers', require('./routes/customers'));
app.use('/api/products', require('./routes/products'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/payments', require('./routes/payments'));
app.use('/api/reviews', require('./routes/reviews'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/queries', require('./routes/queries'));

app.get('/api/health', async (_req, res, next) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (error) {
    next(error);
  }
});

app.use('/api', (req, res) => res.status(404).json({ error: `API route not found: ${req.method} ${req.path}` }));
app.use(express.static(path.join(__dirname, '..', 'frontend')));
app.use((req, res) => res.status(404).json({ error: `Route not found: ${req.method} ${req.path}` }));
app.use((error, _req, res, _next) => {
  console.error(error);
  const conflictCodes = new Set(['ER_DUP_ENTRY', 'ER_ROW_IS_REFERENCED_2', 'ER_NO_REFERENCED_ROW_2']);
  const status = conflictCodes.has(error.code) ? 409 : error.status || 500;
  res.status(status).json({
    error: status === 500 ? 'The request could not be completed.' : error.message,
    ...(error.code && { code: error.code })
  });
});

const port = Number(process.env.PORT || 3001);
const server = app.listen(port, () => console.log(`ShopSphere running at http://localhost:${port}`));

async function shutdown() {
  server.close();
  await pool.end();
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
