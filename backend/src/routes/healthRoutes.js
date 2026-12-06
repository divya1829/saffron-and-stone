import { Router } from 'express';
import {
  env,
  isOpenAIConfigured,
  isWhatsAppConfigured,
  isWhatsAppOwnerConfigured
} from '../config/env.js';
import { isDatabaseConnected, query } from '../config/db.js';

const router = Router();

router.get('/', async (_req, res) => {
  let dbReady = false;
  if (isDatabaseConnected()) {
    try {
      await query('SELECT 1');
      dbReady = true;
    } catch {
      dbReady = false;
    }
  }

  res.status(dbReady ? 200 : 503).json({
    status: dbReady ? 'ok' : 'degraded',
    service: 'saffron-and-stone-api',
    databaseEngine: 'postgresql',
    appMode: env.appMode,
    timestamp: new Date().toISOString(),
    database: dbReady ? 'connected' : 'disconnected',
    integrations: {
      aiMode: isOpenAIConfigured() ? 'openai_live' : 'demo_rule_based',
      messagingMode: isWhatsAppConfigured() ? 'whatsapp_cloud_live' : 'demo_simulated',
      openaiConfigured: isOpenAIConfigured(),
      whatsappConfigured: isWhatsAppConfigured(),
      whatsappOwnerConfigured: isWhatsAppOwnerConfigured()
    }
  });
});

export default router;
