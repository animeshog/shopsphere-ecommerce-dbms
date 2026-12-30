const path = require('node:path');
const dotenv = require('dotenv');
const mysql = require('mysql2/promise');

dotenv.config({ path: path.join(__dirname, '.env') });

if (!process.env.DB_USER || process.env.DB_PASSWORD === undefined) {
  throw new Error('Configure DB_USER and DB_PASSWORD in backend/.env before starting ShopSphere.');
}

const host = process.env.DB_HOST || 'localhost';

const pool = mysql.createPool({
  host,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || 'ecommerce_db',
  allowPublicKeyRetrieval: ['localhost', '127.0.0.1', '::1'].includes(host),
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true,
  decimalNumbers: true
});

module.exports = pool;
