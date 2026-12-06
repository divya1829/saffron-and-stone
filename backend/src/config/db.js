import pg from 'pg';
import { SCHEMA_STATEMENTS } from '../db/schema.js';

const { Pool } = pg;

let pool = null;
let connected = false;

function buildSslOption(connectionString) {
  if (!connectionString) return false;
  const lower = connectionString.toLowerCase();
  if (lower.includes('localhost') || lower.includes('127.0.0.1')) {
    return false;
  }
  return { rejectUnauthorized: false };
}

export async function connectDatabase(connectionString) {
  if (!connectionString) {
    throw new Error(
      'DATABASE_URL environment variable is required to connect to Neon PostgreSQL.'
    );
  }

  if (pool) {
    return pool;
  }

  pool = new Pool({
    connectionString,
    ssl: buildSslOption(connectionString),
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000
  });

  pool.on('error', (err) => {
    console.error('[Database Pool Error]', err.message);
  });

  await pool.query('SELECT 1');
  connected = true;
  return pool;
}

export function setPoolForTesting(customPool) {
  pool = customPool;
  connected = Boolean(customPool);
}

export function getPool() {
  if (!pool) {
    throw new Error('Database pool has not been initialized.');
  }
  return pool;
}

export function isDatabaseConnected() {
  return Boolean(pool && connected);
}

export async function query(text, params = []) {
  const activePool = getPool();
  return activePool.query(text, params);
}

export async function withTransaction(fn) {
  const activePool = getPool();
  const client = await activePool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

export async function initSchema() {
  for (const stmt of SCHEMA_STATEMENTS) {
    await query(stmt);
  }
}

export async function disconnectDatabase() {
  connected = false;
  if (pool) {
    const current = pool;
    pool = null;
    await current.end().catch(() => {});
  }
}
