import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import {
  connectDatabase,
  disconnectDatabase,
  initSchema,
  query
} from '../config/db.js';
import { seedInitialData } from '../services/seedService.js';

async function runSeed() {
  await connectDatabase(env.databaseUrlUnpooled || env.databaseUrl);
  await initSchema();
  const summary = await seedInitialData({ forceMenu: true });

  if (process.argv.includes('--reset-admin') && env.adminSeedEmail && env.adminSeedPassword) {
    const hash = await bcrypt.hash(env.adminSeedPassword, 12);
    await query(
      'UPDATE admins SET password_hash = $1, updated_at = NOW() WHERE email = $2',
      [hash, env.adminSeedEmail.toLowerCase()]
    );
    summary.adminPasswordReset = env.adminSeedEmail.toLowerCase();
  }

  console.log('Seed completed:', summary);
  await disconnectDatabase();
}

runSeed().catch(async (err) => {
  console.error('Seed failed:', err);
  await disconnectDatabase();
  process.exit(1);
});
