import { env } from '../src/config/env.js';
import { connectDatabase, initSchema } from '../src/config/db.js';
import { seedInitialData } from '../src/services/seedService.js';
import { createApp } from '../src/app.js';

const app = createApp();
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

export default async function handler(req, res) {
  try {
    await ensureInitialized();
    return app(req, res);
  } catch (err) {
    console.error('[Serverless Init Error]', err.message);
    return res.status(500).json({
      error: 'Database initialization failed.',
      code: 'SERVERLESS_INIT_ERROR'
    });
  }
}
