import { env } from './config/env.js';
import {
  connectDatabase,
  disconnectDatabase,
  initSchema
} from './config/db.js';
import { seedInitialData } from './services/seedService.js';
import { createApp } from './app.js';

async function startServer() {
  if (!env.jwtSecret) {
    console.warn(
      '[Startup] Warning: JWT_SECRET is not set. Admin authentication will reject requests until configured.'
    );
  }

  await connectDatabase(env.databaseUrl);
  console.log('[Database] Connected to Neon PostgreSQL.');

  await initSchema();
  console.log('[Database] Schema initialized.');

  const seedSummary = await seedInitialData();
  console.log(`[Seed] Restaurant settings & menu ready (${seedSummary.menuCount} menu items).`);
  if (seedSummary.seededAdminEmail) {
    console.log(`[Seed] Initial owner account created for ${seedSummary.seededAdminEmail}.`);
  }

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(
      `[Server] SAFFRON & STONE API listening on port ${env.port} (${env.nodeEnv}, mode=${env.appMode})`
    );
  });

  const shutdown = async (signal) => {
    console.log(`[Server] ${signal} received, shutting down gracefully...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch((err) => {
  console.error('[Startup Failed]', err.message);
  process.exit(1);
});
