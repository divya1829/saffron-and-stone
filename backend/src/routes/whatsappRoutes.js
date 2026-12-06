import { Router } from 'express';
import { env } from '../config/env.js';
import {
  processWhatsAppWebhookPayload,
  verifyMetaWebhookSignature
} from '../services/whatsappService.js';

const router = Router();

// Meta WhatsApp Webhook Verification (GET)
router.get('/', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (!env.whatsapp.webhookVerifyToken) {
    return res.status(503).send('Webhook verify token not configured.');
  }

  if (mode === 'subscribe' && token === env.whatsapp.webhookVerifyToken) {
    return res.status(200).send(challenge);
  }

  return res.status(403).send('Forbidden');
});

// Meta WhatsApp Webhook Delivery Status Callback (POST)
router.post('/', async (req, res, next) => {
  try {
    const signature = req.headers['x-hub-signature-256'];
    const valid = verifyMetaWebhookSignature(req.rawBody, signature);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid webhook signature.' });
    }

    const result = await processWhatsAppWebhookPayload(req.body);
    return res.status(200).json({ received: true, ...result });
  } catch (err) {
    return next(err);
  }
});

export default router;
