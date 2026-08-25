const app = require('./app');
const env = require('./config/env');
const connectDB = require('./config/db');
const logger = require('./config/logger');

async function start() {
  await connectDB();

  const server = app.listen(env.port, () => {
    logger.info(`[server] running in ${env.nodeEnv} on port ${env.port}`);
    logger.info(`[docs]     ${env.clientUrl.replace(/:\d+$/, '')}:${env.port}/api/docs`);
  });

  // Graceful shutdown on termination signals.
  const shutdown = (signal) => {
    logger.info(`[server] ${signal} received, shutting down...`);
    server.close(() => {
      logger.info('[server] closed');
      process.exit(0);
    });
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  // Catch-all for unhandled rejections / thrown exceptions.
  process.on('unhandledRejection', (reason) => {
    logger.error(`[unhandledRejection] ${reason?.message || reason}`);
  });
  process.on('uncaughtException', (err) => {
    logger.error(`[uncaughtException] ${err.message}`, err);
    process.exit(1);
  });
}

start();
