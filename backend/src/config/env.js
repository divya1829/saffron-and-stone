import dotenv from 'dotenv';

dotenv.config();

const parseOrigins = (raw) => {
  if (!raw) return ['http://localhost:5173'];
  return raw
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
};

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  appMode: (process.env.APP_MODE || 'demo').toLowerCase(),
  port: Number(process.env.PORT) || 5000,
  corsOrigins: parseOrigins(process.env.CORS_ORIGIN),
  restaurantTimezone: process.env.RESTAURANT_TIMEZONE || 'Asia/Kolkata',

  // Neon Serverless PostgreSQL connection strings
  databaseUrl: process.env.DATABASE_URL || '',
  databaseUrlUnpooled: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || '',

  jwtSecret:
    process.env.JWT_SECRET ||
    (process.env.NODE_ENV === 'test' ? 'test-jwt-secret-for-vitest-only' : ''),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '12h',

  adminSeedName: process.env.ADMIN_SEED_NAME || 'Restaurant Owner',
  adminSeedEmail: process.env.ADMIN_SEED_EMAIL || '',
  adminSeedPassword: process.env.ADMIN_SEED_PASSWORD || '',

  // Optional Future OpenAI API Integration (disabled in Free Demo Mode unless enabled)
  enableLiveOpenAI: process.env.ENABLE_LIVE_OPENAI === 'true',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',

  // Optional Future Official WhatsApp Business Cloud API Integration (disabled in Free Demo Mode)
  enableLiveWhatsApp: process.env.ENABLE_LIVE_WHATSAPP === 'true',
  whatsapp: {
    apiVersion: process.env.WHATSAPP_API_VERSION || 'v21.0',
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN || '',
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || '',
    ownerPhone: process.env.WHATSAPP_OWNER_PHONE || '',
    webhookVerifyToken: process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || '',
    appSecret: process.env.WHATSAPP_APP_SECRET || '',
    templateLang: process.env.WHATSAPP_TEMPLATE_LANG || 'en',
    templates: {
      ownerBooking: process.env.WHATSAPP_TEMPLATE_OWNER_BOOKING || '',
      customerPending: process.env.WHATSAPP_TEMPLATE_CUSTOMER_PENDING || '',
      customerConfirmed: process.env.WHATSAPP_TEMPLATE_CUSTOMER_CONFIRMED || '',
      customerRejected: process.env.WHATSAPP_TEMPLATE_CUSTOMER_REJECTED || '',
      customerCancelled: process.env.WHATSAPP_TEMPLATE_CUSTOMER_CANCELLED || ''
    }
  }
};

export function isOpenAIConfigured() {
  return Boolean(
    env.enableLiveOpenAI && env.openaiApiKey && env.openaiApiKey.trim().length > 10
  );
}

export function isWhatsAppConfigured() {
  return Boolean(
    env.enableLiveWhatsApp &&
      env.whatsapp.accessToken &&
      env.whatsapp.phoneNumberId
  );
}

export function isWhatsAppOwnerConfigured() {
  return isWhatsAppConfigured() && Boolean(env.whatsapp.ownerPhone);
}
