import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { generalLimiter } from './middleware/rateLimit.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import healthRoutes from './routes/healthRoutes.js';
import publicRoutes from './routes/publicRoutes.js';
import reservationRoutes from './routes/reservationRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import whatsappRoutes from './routes/whatsappRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

export function createApp({ beforeRoutes } = {}) {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' }
    })
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (env.corsOrigins.includes('*') || env.corsOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error('CORS origin not allowed.'));
      },
      credentials: true
    })
  );

  // Capture rawBody for Meta WhatsApp X-Hub-Signature-256 verification
  app.use(
    express.json({
      limit: '1mb',
      verify: (req, _res, buf) => {
        req.rawBody = buf;
      }
    })
  );

  if (env.nodeEnv !== 'test') {
    app.use(morgan('short'));
    app.use('/api', generalLimiter);
  }

  if (typeof beforeRoutes === 'function') {
    app.use(beforeRoutes);
  }

  app.get('/', (_req, res) => {
    res.json({
      name: 'SAFFRON & STONE API',
      tagline: 'A Taste Worth Remembering.',
      health: '/api/health'
    });
  });

  app.use('/api/health', healthRoutes);
  app.use('/api/public', publicRoutes);
  app.use('/api/reservations', reservationRoutes);
  app.use('/api/chat', chatRoutes);
  app.use('/api/webhooks/whatsapp', whatsappRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
