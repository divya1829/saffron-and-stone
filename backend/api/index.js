import { env } from '../src/config/env.js';
import { connectDatabase, initSchema } from '../src/config/db.js';
import { seedInitialData } from '../src/services/seedService.js';
import { createApp } from '../src/app.js';

let initPromise = null;

async function ensureInitialized() {
  if (!initPromise) {
    initPromise = (async () => {
      await connectDatabase(env.databaseUrl);
      await initSchema();
      await seedInitialData();
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

const app = createApp({
  beforeRoutes: async (_req, res, next) => {
    try {
      await ensureInitialized();
      return next();
    } catch (err) {
      console.error('[Serverless Init Error]', err.message);
      return res.status(500).json({
        error:
          'Database initialization failed. Verify DATABASE_URL is configured in Vercel Environment Variables.',
        code: 'SERVERLESS_INIT_ERROR'
      });
    }
  }
});

export default app;
