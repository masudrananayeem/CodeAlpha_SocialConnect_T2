const jwt = require('jsonwebtoken');
const config = require('../config/env');
const db = require('../config/db');
const HttpError = require('../utils/httpError');

function readUser(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return null;
  try {
    const { id } = jwt.verify(token, config.jwtSecret);
    return db.prepare('SELECT id, username FROM users WHERE id = ?').get(id) || null;
  } catch {
    return null;
  }
}

// Route requires a logged-in user
function requireAuth(req, _res, next) {
  const user = readUser(req);
  if (!user) return next(new HttpError(401, 'Please log in to continue'));
  req.user = user;
  next();
}

// Route works for guests too, but knows the user if logged in
function optionalAuth(req, _res, next) {
  req.user = readUser(req);
  next();
}

module.exports = { requireAuth, optionalAuth };
