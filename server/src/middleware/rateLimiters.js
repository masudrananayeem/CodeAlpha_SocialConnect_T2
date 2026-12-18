const { rateLimit } = require('express-rate-limit');
const config = require('../config/env');

const make = (windowMs, limit, message) =>
  rateLimit({ windowMs, limit, message: { error: message }, skip: () => config.isTest, standardHeaders: true, legacyHeaders: false });

module.exports = {
  api: make(60 * 1000, 300, 'Too many requests, slow down a little'),
  auth: make(15 * 60 * 1000, 50, 'Too many attempts, try again later'),
  write: make(60 * 1000, 40, 'You are doing that too fast, please wait a moment'),
};
