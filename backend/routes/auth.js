const crypto = require('node:crypto');
const express = require('express');

const router = express.Router();
const sessions = new Map();
const sessionCookie = 'shopsphere_session';
const sessionLifetimeMs = 8 * 60 * 60 * 1000;
const adminId = process.env.ADMIN_ID;
const adminPassword = process.env.ADMIN_PASSWORD;

if (!adminId || !adminPassword) {
  throw new Error('Configure ADMIN_ID and ADMIN_PASSWORD in backend/.env before starting ShopSphere.');
}

function matchesCredential(value, expected) {
  const actual = Buffer.from(typeof value === 'string' ? value : '');
  const required = Buffer.from(expected);
  return actual.length === required.length && crypto.timingSafeEqual(actual, required);
}

function getSessionToken(req) {
  const cookie = (req.headers.cookie || '').split(';').map((part) => part.trim())
    .find((part) => part.startsWith(`${sessionCookie}=`));
  return cookie ? cookie.slice(sessionCookie.length + 1) : '';
}

function requireAuth(req, res, next) {
  const token = getSessionToken(req);
  const expiresAt = sessions.get(token);
  if (!expiresAt || expiresAt <= Date.now()) {
    sessions.delete(token);
    return res.status(401).json({ error: 'Please log in to continue.' });
  }
  next();
}

router.post('/login', (req, res) => {
  const { id, password } = req.body || {};
  const validId = matchesCredential(id, adminId);
  const validPassword = matchesCredential(password, adminPassword);
  if (!validId || !validPassword) return res.status(401).json({ error: 'Invalid ID or password.' });

  const now = Date.now();
  for (const [token, expiresAt] of sessions) {
    if (expiresAt <= now) sessions.delete(token);
  }
  const token = crypto.randomBytes(32).toString('base64url');
  sessions.set(token, now + sessionLifetimeMs);
  res.setHeader('Set-Cookie', `${sessionCookie}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${sessionLifetimeMs / 1000}`);
  res.json({ authenticated: true });
});

router.get('/session', requireAuth, (_req, res) => {
  res.json({ authenticated: true });
});

router.post('/logout', (req, res) => {
  sessions.delete(getSessionToken(req));
  res.setHeader('Set-Cookie', `${sessionCookie}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`);
  res.json({ authenticated: false });
});

module.exports = { router, requireAuth };
