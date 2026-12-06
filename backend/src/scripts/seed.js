import { env } from '../config/env.js';
import {
  connectDatabase,
  disconnectDatabase,
  initSchema
} from '../config/db.js';
import { seedInitialData } from '../services/seedService.js';

async function runSeed() {
  await connectDatabase(env.databaseUrlUnpooled || env.databaseUrl);
  await initSchema();
  const summary = await seedInitialData({ forceMenu: true });
  console.log('Seed completed:', summary);
  await disconnectDatabase();
}

runSeed().catch(async (err) => {
  console.error('Seed failed:', err);
  await disconnectDatabase();
  process.exit(1);
});
