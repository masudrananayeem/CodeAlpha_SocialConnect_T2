const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const config = require('./config/env');
const limiters = require('./middleware/rateLimiters');
const { uploadsDir } = require('./utils/files');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();
if (config.trustProxy) app.set('trust proxy', 1);

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'blob:'],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
  })
);
app.use(cors({ origin: config.corsOrigin }));
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));
app.use((req, _res, next) => { req.body = req.body || {}; next(); }); // Express 5 leaves body undefined when empty
if (!config.isTest) app.use(morgan('dev'));

// API
app.get('/api/health', (_req, res) => res.json({ status: 'ok', uptime: Math.round(process.uptime()) }));
app.use('/api', limiters.api);
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/posts', require('./routes/postRoutes'));
app.use('/api/comments', require('./routes/commentRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api', notFound);

// Uploaded images + frontend
app.use('/uploads', express.static(uploadsDir, { maxAge: '7d', index: false }));
app.use(express.static(path.join(__dirname, '../../client')));

app.use(errorHandler);

module.exports = app;
