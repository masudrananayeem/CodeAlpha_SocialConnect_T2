const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env'), quiet: true });

const isProd = process.env.NODE_ENV === 'production';

const config = {
  port: Number(process.env.PORT) || 5000,
  isProd,
  isTest: process.env.NODE_ENV === 'test',
  jwtSecret: process.env.JWT_SECRET || 'dev_secret_change_me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  dbPath: process.env.DB_PATH || path.join(__dirname, '../../data/social.db'),
  corsOrigin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',').map((s) => s.trim()) : '*',
  trustProxy: process.env.TRUST_PROXY === 'true',
  maxUploadMb: Number(process.env.MAX_UPLOAD_MB) || 3,
};

if (isProd && config.jwtSecret === 'dev_secret_change_me') {
  throw new Error('JWT_SECRET must be set when NODE_ENV=production');
}

module.exports = config;
