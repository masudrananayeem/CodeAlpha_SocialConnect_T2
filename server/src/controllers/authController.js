const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const config = require('../config/env');
const HttpError = require('../utils/httpError');
const { getUserProfile } = require('./userController');
const { removeUpload } = require('../utils/files');

const signToken = (id) => jwt.sign({ id }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });

exports.register = async (req, res) => {
  const username = String(req.body.username || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const displayName = String(req.body.display_name || '').trim() || username;

  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username))
    throw new HttpError(400, 'Username must be 3-20 characters (letters, numbers, underscore)');
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new HttpError(400, 'Enter a valid email address');
  if (password.length < 6) throw new HttpError(400, 'Password must be at least 6 characters');
  if (displayName.length > 40) throw new HttpError(400, 'Name is too long (max 40)');

  const exists = db.prepare('SELECT username, email FROM users WHERE username = ? OR email = ?').get(username, email);
  if (exists) {
    throw new HttpError(409, exists.email.toLowerCase() === email ? 'Email is already registered' : 'Username is already taken');
  }

  const hash = await bcrypt.hash(password, 10);
  const { lastInsertRowid } = db
    .prepare('INSERT INTO users (username, email, password_hash, display_name) VALUES (?, ?, ?, ?)')
    .run(username, email, hash, displayName);

  res.status(201).json({ token: signToken(lastInsertRowid), user: getUserProfile(username, lastInsertRowid) });
};

exports.login = async (req, res) => {
  const identifier = String(req.body.identifier || '').trim();
  const password = String(req.body.password || '');
  if (!identifier || !password) throw new HttpError(400, 'Enter your username/email and password');

  const row = db.prepare('SELECT id, username, password_hash FROM users WHERE username = ? OR email = ?').get(identifier, identifier);
  if (!row || !(await bcrypt.compare(password, row.password_hash))) throw new HttpError(401, 'Invalid credentials');

  res.json({ token: signToken(row.id), user: getUserProfile(row.username, row.id) });
};

exports.me = (req, res) => {
  res.json({ user: getUserProfile(req.user.username, req.user.id) });
};

exports.changePassword = async (req, res) => {
  const current = String(req.body.current_password || '');
  const next = String(req.body.new_password || '');
  if (next.length < 6) throw new HttpError(400, 'New password must be at least 6 characters');
  if (next === current) throw new HttpError(400, 'New password must be different from the current one');

  const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);
  if (!(await bcrypt.compare(current, row.password_hash))) throw new HttpError(401, 'Current password is incorrect');

  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(await bcrypt.hash(next, 10), req.user.id);
  res.json({ ok: true });
};

exports.deleteAccount = async (req, res) => {
  const row = db.prepare('SELECT password_hash, avatar FROM users WHERE id = ?').get(req.user.id);
  if (!(await bcrypt.compare(String(req.body.password || ''), row.password_hash))) throw new HttpError(401, 'Password is incorrect');

  const images = db.prepare('SELECT image FROM posts WHERE user_id = ? AND image IS NOT NULL').all(req.user.id);
  db.prepare('DELETE FROM users WHERE id = ?').run(req.user.id); // cascades to posts, comments, likes, follows, notifications
  [row.avatar, ...images.map((i) => i.image)].forEach(removeUpload);
  res.json({ ok: true });
};
