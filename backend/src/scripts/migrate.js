import { env } from '../config/env.js';
import {
  connectDatabase,
  disconnectDatabase,
  initSchema
} from '../config/db.js';

async function runMigrate() {
  const migrationUri = env.databaseUrlUnpooled || env.databaseUrl;
  await connectDatabase(migrationUri);
  await initSchema();
  console.log('[Migrate] PostgreSQL schema ensured cleanly.');
  await disconnectDatabase();
}

runMigrate().catch(async (err) => {
  console.error('[Migrate Failed]', err);
  await disconnectDatabase();
  process.exit(1);
});
