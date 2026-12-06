import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/db.js';
import { MENU_CATEGORIES, mapMenuItem, mapEnquiry } from '../db/mappers.js';
import { ensureRestaurantSettings } from '../services/seedService.js';
import { validateBody } from '../middleware/validate.js';
import { bookingLimiter } from '../middleware/rateLimit.js';
import { env, isOpenAIConfigured, isWhatsAppConfigured } from '../config/env.js';

const router = Router();

const enquirySchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(100),
  email: z.string().trim().email('Please provide a valid email address.').max(160),
  phone: z.string().trim().max(20).optional().default(''),
  subject: z.string().trim().min(3, 'Subject must be at least 3 characters.').max(150),
  message: z.string().trim().min(10, 'Message must be at least 10 characters.').max(1500)
});

router.get('/restaurant', async (_req, res, next) => {
  try {
    const settings = await ensureRestaurantSettings();
    res.json({
      restaurant: settings,
      integrations: {
        appMode: env.appMode,
        aiMode: isOpenAIConfigured() ? 'openai_live' : 'demo_rule_based',
        messagingMode: isWhatsAppConfigured() ? 'whatsapp_cloud_live' : 'demo_simulated',
        openaiConfigured: isOpenAIConfigured(),
        whatsappConfigured: isWhatsAppConfigured()
      }
    });
  } catch (err) {
    next(err);
  }
});

router.get('/menu', async (req, res, next) => {
  try {
    const { category, veg, search, includeUnavailable } = req.query;
    const conditions = [];
    const params = [];

    if (includeUnavailable !== 'true') {
      conditions.push('is_available = TRUE');
    }
    if (category && category !== 'All' && MENU_CATEGORIES.includes(category)) {
      params.push(category);
      conditions.push(`category = $${params.length}`);
    }
    if (veg === 'true') {
      conditions.push('is_vegetarian = TRUE');
    } else if (veg === 'false') {
      conditions.push('is_vegetarian = FALSE');
    }
    if (search && String(search).trim()) {
      params.push(`%${String(search).trim()}%`);
      const idx = params.length;
      conditions.push(
        `(name ILIKE $${idx} OR description ILIKE $${idx} OR category ILIKE $${idx})`
      );
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await query(
      `SELECT * FROM menu_items ${whereClause} ORDER BY sort_order ASC, name ASC`,
      params
    );

    const items = result.rows.map(mapMenuItem);
    res.json({
      categories: MENU_CATEGORIES,
      count: items.length,
      items
    });
  } catch (err) {
    next(err);
  }
});

router.post('/enquiries', bookingLimiter, validateBody(enquirySchema), async (req, res, next) => {
  try {
    const { name, email, phone, subject, message } = req.validatedBody;
    const result = await query(
      `INSERT INTO customer_enquiries (id, name, email, phone, subject, message)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [crypto.randomUUID(), name, email.toLowerCase(), phone || '', subject, message]
    );
    const enquiry = mapEnquiry(result.rows[0]);
    res.status(201).json({
      message: 'Your enquiry has been received. Our team will review it shortly.',
      enquiryId: enquiry.id,
      createdAt: enquiry.createdAt
    });
  } catch (err) {
    next(err);
  }
});

export default router;
