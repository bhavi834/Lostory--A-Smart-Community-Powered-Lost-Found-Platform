import { config } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { createApp } from './app.js';

async function start() {
  await connectDatabase(config.MONGODB_URI);
  const server = createApp().listen(config.PORT, () => {
    console.log(`Lostory API listening on http://localhost:${config.PORT}`);
  });

  const shutdown = (signal) => {
    console.log(`${signal} received, closing connections`);
    // Force exit if open connections keep the server from closing in time.
    setTimeout(() => process.exit(1), 10_000).unref();
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('Failed to start Lostory API:', err.message);
  process.exit(1);
});
