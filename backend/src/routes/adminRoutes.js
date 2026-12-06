import crypto from 'node:crypto';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { query } from '../config/db.js';
import {
  MENU_CATEGORIES,
  RESERVATION_STATUSES,
  mapAdmin,
  mapMenuItem,
  mapReservation,
  mapEnquiry,
  mapNotificationLog,
  mapSettings
} from '../db/mappers.js';
import {
  AppError,
  requireAdmin,
  requireRole,
  signAdminToken
} from '../middleware/auth.js';
import { authLoginLimiter } from '../middleware/rateLimit.js';
import { validateBody } from '../middleware/validate.js';
import { updateReservationStatus } from '../services/reservationService.js';
import { notifyCustomerStatusChange } from '../services/whatsappService.js';
import { ensureRestaurantSettings } from '../services/seedService.js';

const router = Router();

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required.'),
  password: z.string().min(6, 'Password is required.')
});

const statusUpdateSchema = z.object({
  status: z.enum(RESERVATION_STATUSES),
  ownerNotes: z.string().trim().max(500).optional()
});

const menuItemSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(5).max(500),
  priceInr: z.coerce.number().min(1).max(100000),
  category: z.enum(MENU_CATEGORIES),
  isVegetarian: z.boolean(),
  isAvailable: z.boolean().optional().default(true),
  isBestseller: z.boolean().optional().default(false),
  spiceLevel: z.enum(['Mild', 'Medium', 'Rich & Spiced', 'Fiery', 'None']).optional().default('Medium'),
  imageUrl: z.string().trim().min(1).max(500),
  allergens: z.array(z.string().trim().max(40)).optional().default([]),
  sortOrder: z.coerce.number().int().optional().default(0)
});

const enquiryUpdateSchema = z.object({
  status: z.enum(['New', 'In Progress', 'Resolved']),
  adminNotes: z.string().trim().max(500).optional()
});

const settingsUpdateSchema = z.object({
  restaurantName: z.string().trim().min(2).max(100).optional(),
  tagline: z.string().trim().min(2).max(160).optional(),
  demoNotice: z.string().trim().max(400).optional(),
  address: z.string().trim().min(5).max(300).optional(),
  phone: z.string().trim().min(5).max(30).optional(),
  whatsappNumber: z.string().trim().min(8).max(20).optional(),
  email: z.string().trim().email().max(160).optional(),
  mapEmbedUrl: z.string().trim().max(500).optional(),
  mapDirectionsUrl: z.string().trim().max(500).optional(),
  openingHours: z
    .array(
      z.object({
        day: z.string(),
        isOpen: z.boolean(),
        openTime: z.string().regex(/^\d{2}:\d{2}$/),
        closeTime: z.string().regex(/^\d{2}:\d{2}$/)
      })
    )
    .optional(),
  timeSlots: z.array(z.string().regex(/^\d{2}:\d{2}$/)).min(1).optional(),
  totalCapacityPerSlot: z.coerce.number().int().min(2).max(500).optional(),
  maxGuestsPerBooking: z.coerce.number().int().min(1).max(30).optional(),
  advanceBookingDays: z.coerce.number().int().min(1).max(365).optional(),
  requireOwnerApproval: z.boolean().optional(),
  bookingPolicyText: z.string().trim().max(800).optional(),
  story: z.string().trim().max(1500).optional(),
  chefName: z.string().trim().max(120).optional(),
  chefBio: z.string().trim().max(1000).optional(),
  servicesAndFacilities: z.array(z.string().trim().max(200)).optional()
});

function slugify(text) {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '') +
    '-' +
    Math.random().toString(36).slice(2, 6)
  );
}

router.post('/login', authLoginLimiter, validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.validatedBody;
    const result = await query('SELECT * FROM admins WHERE email = $1 LIMIT 1', [
      email.toLowerCase()
    ]);
    const row = result.rows[0];
    if (!row || !row.is_active) {
      return next(new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS'));
    }

    const matches = await bcrypt.compare(password, row.password_hash);
    if (!matches) {
      return next(new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS'));
    }

    const updated = await query(
      'UPDATE admins SET last_login_at = NOW(), updated_at = NOW() WHERE id = $1 RETURNING *',
      [row.id]
    );
    const admin = mapAdmin(updated.rows[0]);
    const token = signAdminToken(admin);

    return res.json({ token, admin });
  } catch (err) {
    return next(err);
  }
});

router.use(requireAdmin);

router.get('/me', (req, res) => {
  res.json({ admin: req.admin });
});

router.get('/overview', async (_req, res, next) => {
  try {
    const [
      resCounts,
      recentRes,
      recentEnq,
      notifCounts,
      newAlerts,
      menuCountRes
    ] = await Promise.all([
      query(`
        SELECT
          COUNT(*)::int AS total,
          COALESCE(SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END), 0)::int AS pending,
          COALESCE(SUM(CASE WHEN status = 'Confirmed' THEN 1 ELSE 0 END), 0)::int AS confirmed,
          COALESCE(SUM(CASE WHEN status = 'Cancelled' THEN 1 ELSE 0 END), 0)::int AS cancelled,
          COALESCE(SUM(CASE WHEN status = 'Rejected' THEN 1 ELSE 0 END), 0)::int AS rejected,
          COALESCE(SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END), 0)::int AS completed
        FROM reservations
      `),
      query('SELECT * FROM reservations ORDER BY created_at DESC LIMIT 6'),
      query('SELECT * FROM customer_enquiries ORDER BY created_at DESC LIMIT 5'),
      query(`
        SELECT
          COALESCE(SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END), 0)::int AS failed,
          COALESCE(SUM(CASE WHEN status = 'demo_simulated' THEN 1 ELSE 0 END), 0)::int AS demo_simulated,
          COALESCE(SUM(CASE WHEN recipient_type = 'owner' AND is_read_by_admin = FALSE THEN 1 ELSE 0 END), 0)::int AS unread_owner
        FROM notification_logs
      `),
      query(`
        SELECT * FROM notification_logs
        WHERE recipient_type = 'owner' AND message_type = 'owner_new_booking'
        ORDER BY created_at DESC
        LIMIT 8
      `),
      query('SELECT COUNT(*)::int AS cnt FROM menu_items')
    ]);

    const r = resCounts.rows[0] || {};
    const n = notifCounts.rows[0] || {};

    res.json({
      metrics: {
        totalReservations: r.total || 0,
        pendingBookings: r.pending || 0,
        confirmedBookings: r.confirmed || 0,
        cancelledBookings: r.cancelled || 0,
        rejectedBookings: r.rejected || 0,
        completedBookings: r.completed || 0,
        failedNotifications: n.failed || 0,
        demoSimulatedNotifications: n.demo_simulated || 0,
        unreadOwnerNotifications: n.unread_owner || 0,
        menuCount: menuCountRes.rows[0]?.cnt || 0
      },
      recentReservations: recentRes.rows.map(mapReservation),
      recentEnquiries: recentEnq.rows.map(mapEnquiry),
      newBookingAlerts: newAlerts.rows.map(mapNotificationLog)
    });
  } catch (err) {
    next(err);
  }
});

// Reservations Management
router.get('/reservations', async (req, res, next) => {
  try {
    const { status, date, search } = req.query;
    const conditions = [];
    const params = [];

    if (status && status !== 'All' && RESERVATION_STATUSES.includes(status)) {
      params.push(status);
      conditions.push(`status = $${params.length}`);
    }
    if (date && /^\d{4}-\d{2}-\d{2}$/.test(String(date))) {
      params.push(String(date));
      conditions.push(`date = $${params.length}`);
    }
    if (search && String(search).trim()) {
      params.push(`%${String(search).trim()}%`);
      const idx = params.length;
      conditions.push(
        `(customer_name ILIKE $${idx} OR booking_ref ILIKE $${idx} OR mobile ILIKE $${idx} OR whatsapp_number ILIKE $${idx})`
      );
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await query(
      `SELECT * FROM reservations ${whereClause} ORDER BY date DESC, time_slot ASC, created_at DESC LIMIT 200`,
      params
    );
    const reservations = result.rows.map(mapReservation);

    res.json({ count: reservations.length, reservations });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/reservations/:id/status',
  requireRole(['owner', 'manager']),
  validateBody(statusUpdateSchema),
  async (req, res, next) => {
    try {
      const settings = await ensureRestaurantSettings();
      const { reservation, previousStatus, statusChanged } = await updateReservationStatus({
        reservationId: req.params.id,
        newStatus: req.validatedBody.status,
        ownerNotes: req.validatedBody.ownerNotes,
        adminEmail: req.admin.email
      });

      let whatsappNotification = null;
      if (statusChanged && ['Confirmed', 'Rejected', 'Cancelled'].includes(reservation.status)) {
        whatsappNotification = await notifyCustomerStatusChange(
          reservation,
          settings.restaurantName
        );
      }

      res.json({
        message: `Reservation ${reservation.bookingRef} updated from ${previousStatus} to ${reservation.status}.`,
        reservation,
        whatsappNotification
      });
    } catch (err) {
      next(err);
    }
  }
);

// Menu Management
router.get('/menu', async (_req, res, next) => {
  try {
    const result = await query(
      'SELECT * FROM menu_items ORDER BY category ASC, sort_order ASC, name ASC'
    );
    res.json({ categories: MENU_CATEGORIES, items: result.rows.map(mapMenuItem) });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/menu',
  requireRole(['owner', 'manager']),
  validateBody(menuItemSchema),
  async (req, res, next) => {
    try {
      const d = req.validatedBody;
      const result = await query(
        `INSERT INTO menu_items (
          id, name, slug, description, price_inr, category, is_vegetarian,
          is_available, is_bestseller, spice_level, image_url, allergens,
          is_demo_data, sort_order
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7,
          $8, $9, $10, $11, $12::jsonb,
          FALSE, $13
        )
        RETURNING *`,
        [
          crypto.randomUUID(),
          d.name,
          slugify(d.name),
          d.description,
          d.priceInr,
          d.category,
          d.isVegetarian,
          d.isAvailable,
          d.isBestseller,
          d.spiceLevel,
          d.imageUrl,
          JSON.stringify(d.allergens || []),
          d.sortOrder || 0
        ]
      );
      res.status(201).json({ item: mapMenuItem(result.rows[0]) });
    } catch (err) {
      next(err);
    }
  }
);

router.put(
  '/menu/:id',
  requireRole(['owner', 'manager']),
  validateBody(menuItemSchema.partial()),
  async (req, res, next) => {
    try {
      const d = req.validatedBody;
      const fieldMap = {
        name: ['name', d.name],
        description: ['description', d.description],
        priceInr: ['price_inr', d.priceInr],
        category: ['category', d.category],
        isVegetarian: ['is_vegetarian', d.isVegetarian],
        isAvailable: ['is_available', d.isAvailable],
        isBestseller: ['is_bestseller', d.isBestseller],
        spiceLevel: ['spice_level', d.spiceLevel],
        imageUrl: ['image_url', d.imageUrl],
        allergens: ['allergens', d.allergens !== undefined ? JSON.stringify(d.allergens) : undefined],
        sortOrder: ['sort_order', d.sortOrder]
      };

      const setClauses = [];
      const params = [req.params.id];
      for (const [key, [col, val]] of Object.entries(fieldMap)) {
        if (val !== undefined) {
          params.push(val);
          setClauses.push(
            key === 'allergens'
              ? `${col} = $${params.length}::jsonb`
              : `${col} = $${params.length}`
          );
        }
      }

      if (setClauses.length === 0) {
        const cur = await query('SELECT * FROM menu_items WHERE id = $1 LIMIT 1', [req.params.id]);
        if (!cur.rows[0]) return next(new AppError('Menu item not found.', 404, 'MENU_ITEM_NOT_FOUND'));
        return res.json({ item: mapMenuItem(cur.rows[0]) });
      }

      setClauses.push('updated_at = NOW()');
      const result = await query(
        `UPDATE menu_items SET ${setClauses.join(', ')} WHERE id = $1 RETURNING *`,
        params
      );
      if (!result.rows[0]) {
        return next(new AppError('Menu item not found.', 404, 'MENU_ITEM_NOT_FOUND'));
      }
      return res.json({ item: mapMenuItem(result.rows[0]) });
    } catch (err) {
      return next(err);
    }
  }
);

router.delete('/menu/:id', requireRole(['owner']), async (req, res, next) => {
  try {
    const deleted = await query('DELETE FROM menu_items WHERE id = $1 RETURNING id', [
      req.params.id
    ]);
    if (!deleted.rows[0]) {
      return next(new AppError('Menu item not found.', 404, 'MENU_ITEM_NOT_FOUND'));
    }
    return res.json({ message: 'Menu item deleted.', id: deleted.rows[0].id });
  } catch (err) {
    return next(err);
  }
});

// Enquiries Management
router.get('/enquiries', async (req, res, next) => {
  try {
    const params = [];
    let whereClause = '';
    if (req.query.status && ['New', 'In Progress', 'Resolved'].includes(req.query.status)) {
      params.push(req.query.status);
      whereClause = 'WHERE status = $1';
    }
    const result = await query(
      `SELECT * FROM customer_enquiries ${whereClause} ORDER BY created_at DESC LIMIT 150`,
      params
    );
    res.json({ enquiries: result.rows.map(mapEnquiry) });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/enquiries/:id',
  requireRole(['owner', 'manager']),
  validateBody(enquiryUpdateSchema),
  async (req, res, next) => {
    try {
      const { status, adminNotes } = req.validatedBody;
      const result = await query(
        `UPDATE customer_enquiries
         SET status = $2,
             admin_notes = COALESCE($3, admin_notes),
             updated_at = NOW()
         WHERE id = $1
         RETURNING *`,
        [req.params.id, status, adminNotes !== undefined ? adminNotes : null]
      );
      if (!result.rows[0]) {
        return next(new AppError('Customer enquiry not found.', 404, 'ENQUIRY_NOT_FOUND'));
      }
      return res.json({ enquiry: mapEnquiry(result.rows[0]) });
    } catch (err) {
      return next(err);
    }
  }
);

// Restaurant Settings
router.get('/settings', async (_req, res, next) => {
  try {
    const settings = await ensureRestaurantSettings();
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

router.put(
  '/settings',
  requireRole(['owner']),
  validateBody(settingsUpdateSchema),
  async (req, res, next) => {
    try {
      await ensureRestaurantSettings();
      const d = { ...req.validatedBody };
      if (d.whatsappNumber) {
        d.whatsappNumber = d.whatsappNumber.replace(/[^\d]/g, '');
      }

      const columnMap = {
        restaurantName: ['restaurant_name', d.restaurantName, false],
        tagline: ['tagline', d.tagline, false],
        demoNotice: ['demo_notice', d.demoNotice, false],
        address: ['address', d.address, false],
        phone: ['phone', d.phone, false],
        whatsappNumber: ['whatsapp_number', d.whatsappNumber, false],
        email: ['email', d.email, false],
        mapEmbedUrl: ['map_embed_url', d.mapEmbedUrl, false],
        mapDirectionsUrl: ['map_directions_url', d.mapDirectionsUrl, false],
        openingHours: ['opening_hours', d.openingHours ? JSON.stringify(d.openingHours) : undefined, true],
        timeSlots: ['time_slots', d.timeSlots ? JSON.stringify(d.timeSlots) : undefined, true],
        totalCapacityPerSlot: ['total_capacity_per_slot', d.totalCapacityPerSlot, false],
        maxGuestsPerBooking: ['max_guests_per_booking', d.maxGuestsPerBooking, false],
        advanceBookingDays: ['advance_booking_days', d.advanceBookingDays, false],
        requireOwnerApproval: ['require_owner_approval', d.requireOwnerApproval, false],
        bookingPolicyText: ['booking_policy_text', d.bookingPolicyText, false],
        story: ['story', d.story, false],
        chefName: ['chef_name', d.chefName, false],
        chefBio: ['chef_bio', d.chefBio, false],
        servicesAndFacilities: [
          'services_and_facilities',
          d.servicesAndFacilities ? JSON.stringify(d.servicesAndFacilities) : undefined,
          true
        ]
      };

      const setClauses = [];
      const params = [];
      for (const [col, val, isJson] of Object.values(columnMap)) {
        if (val !== undefined) {
          params.push(val);
          setClauses.push(isJson ? `${col} = $${params.length}::jsonb` : `${col} = $${params.length}`);
        }
      }

      if (setClauses.length === 0) {
        const settings = await ensureRestaurantSettings();
        return res.json({ message: 'No settings changed.', settings });
      }

      setClauses.push('updated_at = NOW()');
      const result = await query(
        `UPDATE restaurant_settings
         SET ${setClauses.join(', ')}
         WHERE singleton_key = 'default'
         RETURNING *`,
        params
      );
      return res.json({
        message: 'Restaurant settings updated.',
        settings: mapSettings(result.rows[0])
      });
    } catch (err) {
      return next(err);
    }
  }
);

// Notification Logs
router.get('/notifications', async (req, res, next) => {
  try {
    const conditions = [];
    const params = [];
    if (req.query.status && req.query.status !== 'All') {
      params.push(req.query.status);
      conditions.push(`status = $${params.length}`);
    }
    if (req.query.recipientType && ['owner', 'customer'].includes(req.query.recipientType)) {
      params.push(req.query.recipientType);
      conditions.push(`recipient_type = $${params.length}`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await query(
      `SELECT * FROM notification_logs ${whereClause} ORDER BY created_at DESC LIMIT 200`,
      params
    );
    res.json({ logs: result.rows.map(mapNotificationLog) });
  } catch (err) {
    next(err);
  }
});

router.patch('/notifications/mark-read', async (_req, res, next) => {
  try {
    const result = await query(
      `UPDATE notification_logs
       SET is_read_by_admin = TRUE, updated_at = NOW()
       WHERE recipient_type = 'owner' AND is_read_by_admin = FALSE`
    );
    res.json({ markedRead: result.rowCount || 0 });
  } catch (err) {
    next(err);
  }
});

export default router;
