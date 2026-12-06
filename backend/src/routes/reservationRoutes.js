import { Router } from 'express';
import { z } from 'zod';
import {
  createReservation,
  getAvailabilityForDate
} from '../services/reservationService.js';
import { notifyBookingCreated } from '../services/whatsappService.js';
import { ensureRestaurantSettings } from '../services/seedService.js';
import { query } from '../config/db.js';
import { mapNotificationLog, mapReservation } from '../db/mappers.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import { bookingLimiter } from '../middleware/rateLimit.js';
import { AppError } from '../middleware/auth.js';

const router = Router();

const availabilityQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format.')
});

const createReservationSchema = z.object({
  customerName: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(100),
  mobile: z.string().trim().min(10, 'Mobile number is required.').max(20),
  whatsappNumber: z.string().trim().min(10, 'WhatsApp number is required.').max(20),
  email: z.string().trim().email('Invalid email address.').max(160).optional().or(z.literal('')),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD.'),
  timeSlot: z.string().regex(/^\d{2}:\d{2}$/, 'Time slot must be HH:mm.'),
  guests: z.coerce.number().int().min(1).max(30),
  occasion: z.string().trim().max(80).optional().default(''),
  specialRequests: z.string().trim().max(500).optional().default(''),
  source: z.enum(['web', 'chatbot_handoff']).optional().default('web')
});

router.get('/availability', validateQuery(availabilityQuerySchema), async (req, res, next) => {
  try {
    const availability = await getAvailabilityForDate(req.validatedQuery.date);
    res.json(availability);
  } catch (err) {
    next(err);
  }
});

router.post('/', bookingLimiter, validateBody(createReservationSchema), async (req, res, next) => {
  try {
    const settings = await ensureRestaurantSettings();
    const { reservation, remainingSlotCapacity } = await createReservation(req.validatedBody);

    const notificationStatus = await notifyBookingCreated(reservation, settings.restaurantName);

    res.status(201).json({
      message:
        reservation.status === 'Pending'
          ? 'Your table reservation request has been submitted and is pending owner confirmation.'
          : 'Your table reservation has been confirmed.',
      reservation: {
        bookingRef: reservation.bookingRef,
        customerName: reservation.customerName,
        date: reservation.date,
        timeSlot: reservation.timeSlot,
        guests: reservation.guests,
        occasion: reservation.occasion,
        specialRequests: reservation.specialRequests,
        status: reservation.status,
        statusHistory: reservation.statusHistory,
        createdAt: reservation.createdAt
      },
      remainingSlotCapacity,
      notificationStatus,
      whatsappNotification: notificationStatus
    });
  } catch (err) {
    next(err);
  }
});

router.get('/recent', async (req, res, next) => {
  try {
    const rawRefs = String(req.query.refs || '')
      .split(',')
      .map((r) => r.trim().toUpperCase())
      .filter((r) => /^SS-\d{8}-[A-F0-9]{4}$/.test(r))
      .slice(0, 10);

    if (rawRefs.length === 0) {
      return res.json({ reservations: [] });
    }

    const placeholders = rawRefs.map((_, idx) => `$${idx + 1}`).join(', ');
    const resQuery = await query(
      `SELECT * FROM reservations
       WHERE booking_ref IN (${placeholders})
       ORDER BY created_at DESC`,
      rawRefs
    );
    const reservations = resQuery.rows.map(mapReservation);

    const logsQuery = await query(
      `SELECT * FROM notification_logs
       WHERE booking_ref IN (${placeholders}) AND recipient_type = 'customer'
       ORDER BY created_at DESC`,
      rawRefs
    );

    const logsByRef = new Map();
    for (const row of logsQuery.rows) {
      const mapped = mapNotificationLog(row);
      if (!logsByRef.has(mapped.bookingRef)) logsByRef.set(mapped.bookingRef, []);
      logsByRef.get(mapped.bookingRef).push({
        bookingRef: mapped.bookingRef,
        messageType: mapped.messageType,
        status: mapped.status,
        isDemoSimulated: mapped.isDemoSimulated,
        messagePreview: mapped.messagePreview,
        createdAt: mapped.createdAt
      });
    }

    return res.json({
      reservations: reservations.map((r) => ({
        bookingRef: r.bookingRef,
        customerName: r.customerName,
        date: r.date,
        timeSlot: r.timeSlot,
        guests: r.guests,
        occasion: r.occasion,
        status: r.status,
        ownerNotes: r.ownerNotes,
        statusHistory: r.statusHistory,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
        customerNotifications: logsByRef.get(r.bookingRef) || []
      }))
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/lookup/:bookingRef', async (req, res, next) => {
  try {
    const ref = String(req.params.bookingRef || '').trim().toUpperCase();
    const resQuery = await query(
      'SELECT * FROM reservations WHERE booking_ref = $1 LIMIT 1',
      [ref]
    );
    const reservation = mapReservation(resQuery.rows[0]);
    if (!reservation) {
      return next(new AppError('Reservation reference not found.', 404, 'RESERVATION_NOT_FOUND'));
    }

    const logsQuery = await query(
      `SELECT * FROM notification_logs
       WHERE booking_ref = $1 AND recipient_type = 'customer'
       ORDER BY created_at DESC`,
      [ref]
    );

    return res.json({
      reservation: {
        bookingRef: reservation.bookingRef,
        customerName: reservation.customerName,
        date: reservation.date,
        timeSlot: reservation.timeSlot,
        guests: reservation.guests,
        occasion: reservation.occasion,
        specialRequests: reservation.specialRequests,
        status: reservation.status,
        ownerNotes: reservation.ownerNotes,
        statusHistory: reservation.statusHistory,
        createdAt: reservation.createdAt,
        updatedAt: reservation.updatedAt,
        customerNotifications: logsQuery.rows.map((row) => {
          const m = mapNotificationLog(row);
          return {
            messageType: m.messageType,
            status: m.status,
            isDemoSimulated: m.isDemoSimulated,
            mode: m.mode,
            messagePreview: m.messagePreview,
            createdAt: m.createdAt
          };
        })
      }
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
