const config = require('./config/env');
const app = require('./app');
const db = require('./config/db');

const server = app.listen(config.port, () => {
  console.log(`\n  Circle is running on http://localhost:${config.port}\n`);
});

function shutdown(signal) {
  console.log(`\n${signal} received, shutting down...`);
  server.close(() => {
    db.close();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 5000).unref();
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
