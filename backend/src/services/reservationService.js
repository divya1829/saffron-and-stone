import crypto from 'node:crypto';
import { query, withTransaction } from '../config/db.js';
import { ACTIVE_CAPACITY_STATUSES, mapReservation } from '../db/mappers.js';
import { ensureRestaurantSettings } from './seedService.js';
import { env } from '../config/env.js';
import { AppError } from '../middleware/auth.js';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function getNowInTimezone(tz = env.restaurantTimezone) {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).formatToParts(now);

  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const hour = map.hour === '24' ? '00' : map.hour;
  return {
    dateStr: `${map.year}-${map.month}-${map.day}`,
    timeStr: `${hour}:${map.minute}`,
    minutesSinceMidnight: Number(hour) * 60 + Number(map.minute)
  };
}

export function isValidCalendarDate(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function getDayName(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return WEEKDAYS[dt.getUTCDay()];
}

export function timeToMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function normalizePhone(raw) {
  const cleaned = String(raw || '').replace(/[\s\-()]/g, '');
  if (!/^\+?\d{10,15}$/.test(cleaned)) {
    return null;
  }
  if (cleaned.startsWith('+')) {
    return cleaned.slice(1);
  }
  if (cleaned.length === 10) {
    return `91${cleaned}`;
  }
  return cleaned;
}

function addDaysToDateStr(dateStr, days) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

function generateBookingRef(dateStr) {
  const compactDate = dateStr.replace(/-/g, '');
  const randomSuffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `SS-${compactDate}-${randomSuffix}`;
}

export async function getAvailabilityForDate(dateStr) {
  if (!isValidCalendarDate(dateStr)) {
    throw new AppError('Please provide a valid date in YYYY-MM-DD format.', 400, 'INVALID_DATE');
  }

  const settings = await ensureRestaurantSettings();
  const now = getNowInTimezone();
  const maxDateStr = addDaysToDateStr(now.dateStr, settings.advanceBookingDays || 60);

  if (dateStr < now.dateStr) {
    return {
      date: dateStr,
      isBookableDate: false,
      reason: 'Past dates cannot be booked.',
      totalCapacityPerSlot: settings.totalCapacityPerSlot,
      maxGuestsPerBooking: settings.maxGuestsPerBooking,
      slots: []
    };
  }

  if (dateStr > maxDateStr) {
    return {
      date: dateStr,
      isBookableDate: false,
      reason: `Reservations can only be made up to ${settings.advanceBookingDays} days in advance.`,
      totalCapacityPerSlot: settings.totalCapacityPerSlot,
      maxGuestsPerBooking: settings.maxGuestsPerBooking,
      slots: []
    };
  }

  const dayName = getDayName(dateStr);
  const dayHours = settings.openingHours.find((h) => h.day === dayName);
  if (dayHours && !dayHours.isOpen) {
    return {
      date: dateStr,
      isBookableDate: false,
      reason: `The restaurant is closed on ${dayName}.`,
      totalCapacityPerSlot: settings.totalCapacityPerSlot,
      maxGuestsPerBooking: settings.maxGuestsPerBooking,
      slots: []
    };
  }

  const allocRes = await query(
    'SELECT time_slot, reserved_guests FROM slot_allocations WHERE date = $1',
    [dateStr]
  );
  const allocationMap = new Map(
    allocRes.rows.map((a) => [a.time_slot, Number(a.reserved_guests)])
  );

  const slots = (settings.timeSlots || []).map((slot) => {
    const reservedGuests = allocationMap.get(slot) || 0;
    const remainingCapacity = Math.max(0, settings.totalCapacityPerSlot - reservedGuests);

    const slotMins = timeToMinutes(slot);
    const isPastSlot = dateStr === now.dateStr && slotMins <= now.minutesSinceMidnight;

    let withinOpeningHours = true;
    if (dayHours) {
      const openMins = timeToMinutes(dayHours.openTime);
      const closeMins = timeToMinutes(dayHours.closeTime);
      withinOpeningHours = slotMins >= openMins && slotMins <= closeMins;
    }

    return {
      timeSlot: slot,
      reservedGuests,
      remainingCapacity,
      isPastSlot,
      withinOpeningHours,
      available: !isPastSlot && withinOpeningHours && remainingCapacity > 0
    };
  });

  return {
    date: dateStr,
    dayName,
    isBookableDate: slots.some((s) => s.available),
    totalCapacityPerSlot: settings.totalCapacityPerSlot,
    maxGuestsPerBooking: settings.maxGuestsPerBooking,
    requireOwnerApproval: settings.requireOwnerApproval,
    slots
  };
}

export async function createReservation(input) {
  const settings = await ensureRestaurantSettings();
  const {
    customerName,
    mobile,
    whatsappNumber,
    email = '',
    date,
    timeSlot,
    guests,
    occasion = '',
    specialRequests = '',
    source = 'web'
  } = input;

  if (!isValidCalendarDate(date)) {
    throw new AppError('Invalid calendar date.', 400, 'INVALID_DATE');
  }

  const now = getNowInTimezone();
  if (date < now.dateStr) {
    throw new AppError('Past dates cannot be selected for reservations.', 400, 'PAST_DATE_REJECTED');
  }

  const maxDateStr = addDaysToDateStr(now.dateStr, settings.advanceBookingDays || 60);
  if (date > maxDateStr) {
    throw new AppError(
      `Reservations are only open up to ${settings.advanceBookingDays} days in advance.`,
      400,
      'DATE_OUT_OF_RANGE'
    );
  }

  const dayName = getDayName(date);
  const dayHours = settings.openingHours.find((h) => h.day === dayName);
  if (dayHours && !dayHours.isOpen) {
    throw new AppError(`The restaurant is closed on ${dayName}.`, 400, 'RESTAURANT_CLOSED');
  }

  if (!settings.timeSlots.includes(timeSlot)) {
    throw new AppError('Selected time slot is not offered by the restaurant.', 400, 'INVALID_TIME_SLOT');
  }

  const slotMins = timeToMinutes(timeSlot);
  if (date === now.dateStr && slotMins <= now.minutesSinceMidnight) {
    throw new AppError('Past time slots cannot be booked.', 400, 'PAST_TIME_SLOT_REJECTED');
  }

  if (dayHours) {
    const openMins = timeToMinutes(dayHours.openTime);
    const closeMins = timeToMinutes(dayHours.closeTime);
    if (slotMins < openMins || slotMins > closeMins) {
      throw new AppError('Selected time slot is outside configured opening hours.', 400, 'OUTSIDE_OPENING_HOURS');
    }
  }

  if (guests < 1 || guests > settings.maxGuestsPerBooking) {
    throw new AppError(
      `Party size must be between 1 and ${settings.maxGuestsPerBooking} guests.`,
      400,
      'INVALID_GUEST_COUNT'
    );
  }

  const normalizedMobile = normalizePhone(mobile);
  const normalizedWhatsapp = normalizePhone(whatsappNumber);
  if (!normalizedMobile || !normalizedWhatsapp) {
    throw new AppError(
      'Please enter valid 10-to-15-digit mobile and WhatsApp numbers.',
      400,
      'INVALID_PHONE_NUMBER'
    );
  }

  const initialStatus = settings.requireOwnerApproval ? 'Pending' : 'Confirmed';

  return withTransaction(async (client) => {
    const dupRes = await client.query(
      `SELECT booking_ref FROM reservations
       WHERE date = $1 AND time_slot = $2
         AND status IN ('Pending', 'Confirmed')
         AND (mobile = $3 OR whatsapp_number = $4)
       LIMIT 1`,
      [date, timeSlot, normalizedMobile, normalizedWhatsapp]
    );
    if (dupRes.rows[0]) {
      throw new AppError(
        `An active reservation (${dupRes.rows[0].booking_ref}) already exists for this phone number at ${timeSlot} on ${date}.`,
        409,
        'DUPLICATE_RESERVATION'
      );
    }

    await client.query(
      `INSERT INTO slot_allocations (id, date, time_slot, reserved_guests)
       VALUES ($1, $2, $3, 0)
       ON CONFLICT (date, time_slot) DO NOTHING`,
      [crypto.randomUUID(), date, timeSlot]
    );

    const lockedSlot = await client.query(
      `UPDATE slot_allocations
       SET reserved_guests = reserved_guests + $3, updated_at = NOW()
       WHERE date = $1 AND time_slot = $2 AND (reserved_guests + $3) <= $4
       RETURNING reserved_guests`,
      [date, timeSlot, guests, settings.totalCapacityPerSlot]
    );

    if (lockedSlot.rows.length === 0) {
      throw new AppError(
        `Sorry, there is insufficient capacity remaining for ${guests} guests at ${timeSlot} on ${date}.`,
        409,
        'SLOT_CAPACITY_EXCEEDED'
      );
    }

    const statusHistory = [
      {
        status: initialStatus,
        changedAt: new Date().toISOString(),
        changedBy: 'customer',
        note: settings.requireOwnerApproval
          ? 'Reservation submitted and awaiting owner confirmation.'
          : 'Auto-confirmed under current restaurant settings.'
      }
    ];

    let createdRow = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      const bookingRef = generateBookingRef(date);
      try {
        const insertRes = await client.query(
          `INSERT INTO reservations (
            id, booking_ref, customer_name, mobile, whatsapp_number, email,
            date, time_slot, guests, occasion, special_requests, status,
            owner_notes, status_history, source
          ) VALUES (
            $1, $2, $3, $4, $5, $6,
            $7, $8, $9, $10, $11, $12,
            '', $13::jsonb, $14
          )
          RETURNING *`,
          [
            crypto.randomUUID(),
            bookingRef,
            customerName.trim(),
            normalizedMobile,
            normalizedWhatsapp,
            email ? email.trim().toLowerCase() : '',
            date,
            timeSlot,
            guests,
            occasion ? occasion.trim() : '',
            specialRequests ? specialRequests.trim() : '',
            initialStatus,
            JSON.stringify(statusHistory),
            source
          ]
        );
        createdRow = insertRes.rows[0];
        break;
      } catch (err) {
        if (err.code === '23505' && attempt < 4) {
          continue;
        }
        throw err;
      }
    }

    const newReserved = Number(lockedSlot.rows[0].reserved_guests);
    return {
      reservation: mapReservation(createdRow),
      remainingSlotCapacity: Math.max(0, settings.totalCapacityPerSlot - newReserved)
    };
  });
}

export async function updateReservationStatus({
  reservationId,
  newStatus,
  ownerNotes = '',
  adminEmail = 'admin'
}) {
  const settings = await ensureRestaurantSettings();

  return withTransaction(async (client) => {
    const existingRes = await client.query(
      'SELECT * FROM reservations WHERE id = $1 LIMIT 1',
      [reservationId]
    );
    const currentRow = existingRes.rows[0];
    if (!currentRow) {
      throw new AppError('Reservation not found.', 404, 'RESERVATION_NOT_FOUND');
    }

    const previousStatus = currentRow.status;
    if (previousStatus === newStatus) {
      if (ownerNotes !== undefined && ownerNotes !== currentRow.owner_notes) {
        const upd = await client.query(
          'UPDATE reservations SET owner_notes = $2, updated_at = NOW() WHERE id = $1 RETURNING *',
          [reservationId, ownerNotes]
        );
        return {
          reservation: mapReservation(upd.rows[0]),
          previousStatus,
          statusChanged: false
        };
      }
      return {
        reservation: mapReservation(currentRow),
        previousStatus,
        statusChanged: false
      };
    }

    const wasOccupyingCapacity = ACTIVE_CAPACITY_STATUSES.includes(previousStatus);
    const willOccupyCapacity = ACTIVE_CAPACITY_STATUSES.includes(newStatus);
    const guests = Number(currentRow.guests);

    if (wasOccupyingCapacity && !willOccupyCapacity && ['Rejected', 'Cancelled'].includes(newStatus)) {
      await client.query(
        `UPDATE slot_allocations
         SET reserved_guests = GREATEST(0, reserved_guests - $3), updated_at = NOW()
         WHERE date = $1 AND time_slot = $2`,
        [currentRow.date, currentRow.time_slot, guests]
      );
    }

    if (!wasOccupyingCapacity && willOccupyCapacity) {
      await client.query(
        `INSERT INTO slot_allocations (id, date, time_slot, reserved_guests)
         VALUES ($1, $2, $3, 0)
         ON CONFLICT (date, time_slot) DO NOTHING`,
        [crypto.randomUUID(), currentRow.date, currentRow.time_slot]
      );
      const relocked = await client.query(
        `UPDATE slot_allocations
         SET reserved_guests = reserved_guests + $3, updated_at = NOW()
         WHERE date = $1 AND time_slot = $2 AND (reserved_guests + $3) <= $4
         RETURNING reserved_guests`,
        [currentRow.date, currentRow.time_slot, guests, settings.totalCapacityPerSlot]
      );
      if (relocked.rows.length === 0) {
        throw new AppError(
          'Cannot re-activate this reservation because slot capacity is now full.',
          409,
          'SLOT_CAPACITY_EXCEEDED'
        );
      }
    }

    const history = Array.isArray(currentRow.status_history) ? [...currentRow.status_history] : [];
    history.push({
      status: newStatus,
      changedAt: new Date().toISOString(),
      changedBy: adminEmail,
      note: ownerNotes ? ownerNotes.trim() : `Status updated from ${previousStatus} to ${newStatus}.`
    });

    const nextNotes = ownerNotes ? ownerNotes.trim() : currentRow.owner_notes;
    const updatedRes = await client.query(
      `UPDATE reservations
       SET status = $2, owner_notes = $3, status_history = $4::jsonb, updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [reservationId, newStatus, nextNotes, JSON.stringify(history)]
    );

    return {
      reservation: mapReservation(updatedRes.rows[0]),
      previousStatus,
      statusChanged: true
    };
  });
}
