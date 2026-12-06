import crypto from 'node:crypto';
import {
  env,
  isWhatsAppConfigured,
  isWhatsAppOwnerConfigured
} from '../config/env.js';
import { query } from '../config/db.js';
import { mapNotificationLog } from '../db/mappers.js';

function formatOwnerNewBookingText(reservation, restaurantName) {
  return [
    'NEW TABLE BOOKING REQUEST',
    `Restaurant: ${restaurantName}`,
    `Booking ID: ${reservation.bookingRef}`,
    `Customer Name: ${reservation.customerName}`,
    `Phone: +${reservation.mobile}`,
    `WhatsApp: +${reservation.whatsappNumber}`,
    `Date: ${reservation.date}`,
    `Time: ${reservation.timeSlot}`,
    `Guests: ${reservation.guests}`,
    `Occasion: ${reservation.occasion || 'Not specified'}`,
    `Special Request: ${reservation.specialRequests || 'None'}`,
    `Status: ${reservation.status}`,
    'Please review this reservation in your Admin Dashboard.'
  ].join('\n');
}

function formatCustomerStatusText(reservation, messageType, restaurantName) {
  if (messageType === 'customer_pending') {
    return [
      `Hello ${reservation.customerName}!`,
      `Thank you for choosing ${restaurantName}.`,
      'We have received your table reservation request.',
      `Booking ID: ${reservation.bookingRef}`,
      `Date: ${reservation.date}`,
      `Time: ${reservation.timeSlot}`,
      `Guests: ${reservation.guests}`,
      'Your booking is currently pending confirmation.',
      'We will notify you once the restaurant confirms it.'
    ].join('\n');
  }

  if (messageType === 'customer_confirmed') {
    return [
      `Hello ${reservation.customerName}!`,
      `Your table reservation at ${restaurantName} is CONFIRMED.`,
      `Booking ID: ${reservation.bookingRef}`,
      `Date: ${reservation.date}`,
      `Time: ${reservation.timeSlot}`,
      `Guests: ${reservation.guests}`,
      'We look forward to hosting you. Please arrive within 15 minutes of your reservation time.'
    ].join('\n');
  }

  if (messageType === 'customer_rejected') {
    return [
      `Hello ${reservation.customerName},`,
      `We are unable to confirm your table reservation request at ${restaurantName} for ${reservation.date} at ${reservation.timeSlot}.`,
      `Booking ID: ${reservation.bookingRef}`,
      reservation.ownerNotes
        ? `Note from restaurant: ${reservation.ownerNotes}`
        : 'Please visit our reservations page to choose another available time slot.'
    ].join('\n');
  }

  return [
    `Hello ${reservation.customerName},`,
    `Your reservation (${reservation.bookingRef}) at ${restaurantName} for ${reservation.date} at ${reservation.timeSlot} has been marked as ${reservation.status}.`
  ].join('\n');
}

function buildTemplateParameters(reservation, messageType, restaurantName) {
  if (messageType === 'owner_new_booking') {
    return [
      restaurantName,
      reservation.bookingRef,
      reservation.customerName,
      `+${reservation.mobile}`,
      `+${reservation.whatsappNumber}`,
      reservation.date,
      reservation.timeSlot,
      String(reservation.guests),
      reservation.specialRequests || 'None',
      reservation.status
    ];
  }

  return [
    reservation.customerName,
    restaurantName,
    reservation.bookingRef,
    reservation.date,
    reservation.timeSlot,
    String(reservation.guests)
  ];
}

function getTemplateNameForType(messageType) {
  switch (messageType) {
    case 'owner_new_booking':
      return env.whatsapp.templates.ownerBooking;
    case 'customer_pending':
      return env.whatsapp.templates.customerPending;
    case 'customer_confirmed':
      return env.whatsapp.templates.customerConfirmed;
    case 'customer_rejected':
      return env.whatsapp.templates.customerRejected;
    case 'customer_cancelled':
      return env.whatsapp.templates.customerCancelled;
    default:
      return '';
  }
}

async function insertNotificationLog(record) {
  const res = await query(
    `INSERT INTO notification_logs (
      id, reservation_id, booking_ref, recipient_type, recipient_phone,
      channel, mode, is_demo_simulated, is_read_by_admin, message_type,
      template_name, status, provider_message_id, error_code, error_message,
      message_preview
    ) VALUES (
      $1, $2, $3, $4, $5,
      $6, $7, $8, $9, $10,
      $11, $12, $13, $14, $15,
      $16
    )
    RETURNING *`,
    [
      crypto.randomUUID(),
      record.reservationId || null,
      record.bookingRef || null,
      record.recipientType,
      record.recipientPhone,
      record.channel || 'demo_dashboard',
      record.mode || 'demo',
      Boolean(record.isDemoSimulated),
      Boolean(record.isReadByAdmin),
      record.messageType,
      record.templateName || '',
      record.status,
      record.providerMessageId || '',
      record.errorCode || '',
      record.errorMessage || '',
      (record.messagePreview || '').slice(0, 1400)
    ]
  );
  return mapNotificationLog(res.rows[0]);
}

async function sendViaMetaCloudApi({ toPhone, textBody, templateName, templateParams }) {
  const endpoint = `https://graph.facebook.com/${env.whatsapp.apiVersion}/${env.whatsapp.phoneNumberId}/messages`;

  const payload = templateName
    ? {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: toPhone,
        type: 'template',
        template: {
          name: templateName,
          language: { code: env.whatsapp.templateLang || 'en' },
          components: [
            {
              type: 'body',
              parameters: templateParams.map((val) => ({
                type: 'text',
                text: String(val)
              }))
            }
          ]
        }
      }
    : {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: toPhone,
        type: 'text',
        text: {
          preview_url: false,
          body: textBody
        }
      };

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.whatsapp.accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(12000)
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errObj = data?.error || {};
    return {
      ok: false,
      errorCode: String(errObj.code || response.status),
      errorMessage: errObj.message || `Meta Graph API returned HTTP ${response.status}`
    };
  }

  const providerMessageId = data?.messages?.[0]?.id || '';
  if (!providerMessageId) {
    return {
      ok: false,
      errorCode: 'MISSING_MESSAGE_ID',
      errorMessage: 'Meta Cloud API responded 200 without returning a message ID.'
    };
  }

  return {
    ok: true,
    providerMessageId
  };
}

async function dispatchAndLog({
  reservation,
  recipientType,
  recipientPhone,
  messageType,
  textBody
}) {
  const liveWhatsAppEnabled =
    recipientType === 'owner' ? isWhatsAppOwnerConfigured() : isWhatsAppConfigured();

  if (!liveWhatsAppEnabled) {
    const demoMessagePreview = `[DEMO SIMULATED NOTIFICATION — No external WhatsApp message sent]\n${textBody}`;
    const log = await insertNotificationLog({
      reservationId: reservation.id || reservation._id,
      bookingRef: reservation.bookingRef,
      recipientType,
      recipientPhone: recipientPhone || 'demo-recipient',
      channel: 'demo_dashboard',
      mode: 'demo',
      isDemoSimulated: true,
      isReadByAdmin: recipientType === 'customer',
      messageType,
      templateName: '',
      status: 'demo_simulated',
      messagePreview: demoMessagePreview
    });

    return {
      recipientType,
      mode: 'demo',
      isDemoSimulated: true,
      status: 'demo_simulated',
      delivered: false,
      reason:
        'Free Demo Mode active: simulated notification logged in Admin Dashboard (no real WhatsApp message sent).',
      messagePreview: demoMessagePreview,
      logId: log.id
    };
  }

  const templateName = getTemplateNameForType(messageType);
  try {
    const templateParams = buildTemplateParameters(
      reservation,
      messageType,
      'SAFFRON & STONE'
    );
    const result = await sendViaMetaCloudApi({
      toPhone: recipientPhone,
      textBody,
      templateName,
      templateParams
    });

    if (!result.ok) {
      const log = await insertNotificationLog({
        reservationId: reservation.id || reservation._id,
        bookingRef: reservation.bookingRef,
        recipientType,
        recipientPhone,
        channel: 'whatsapp',
        mode: 'live',
        isDemoSimulated: false,
        isReadByAdmin: true,
        messageType,
        templateName,
        status: 'failed',
        errorCode: result.errorCode,
        errorMessage: result.errorMessage,
        messagePreview: textBody
      });

      return {
        recipientType,
        mode: 'live',
        isDemoSimulated: false,
        status: 'failed',
        delivered: false,
        reason: result.errorMessage,
        errorCode: result.errorCode,
        logId: log.id
      };
    }

    const log = await insertNotificationLog({
      reservationId: reservation.id || reservation._id,
      bookingRef: reservation.bookingRef,
      recipientType,
      recipientPhone,
      channel: 'whatsapp',
      mode: 'live',
      isDemoSimulated: false,
      isReadByAdmin: true,
      messageType,
      templateName,
      status: 'sent',
      providerMessageId: result.providerMessageId,
      messagePreview: textBody
    });

    return {
      recipientType,
      mode: 'live',
      isDemoSimulated: false,
      status: 'sent',
      delivered: false,
      providerMessageId: result.providerMessageId,
      logId: log.id
    };
  } catch (err) {
    const log = await insertNotificationLog({
      reservationId: reservation.id || reservation._id,
      bookingRef: reservation.bookingRef,
      recipientType,
      recipientPhone,
      channel: 'whatsapp',
      mode: 'live',
      isDemoSimulated: false,
      isReadByAdmin: true,
      messageType,
      templateName,
      status: 'failed',
      errorCode: err.name || 'NETWORK_ERROR',
      errorMessage: err.message || 'Failed to reach Meta WhatsApp Cloud API.',
      messagePreview: textBody
    });

    return {
      recipientType,
      mode: 'live',
      isDemoSimulated: false,
      status: 'failed',
      delivered: false,
      reason: err.message,
      logId: log.id
    };
  }
}

export async function notifyBookingCreated(reservation, restaurantName = 'SAFFRON & STONE') {
  const ownerText = formatOwnerNewBookingText(reservation, restaurantName);
  const customerText = formatCustomerStatusText(
    reservation,
    reservation.status === 'Confirmed' ? 'customer_confirmed' : 'customer_pending',
    restaurantName
  );

  const [ownerResult, customerResult] = await Promise.all([
    dispatchAndLog({
      reservation,
      recipientType: 'owner',
      recipientPhone:
        (env.whatsapp.ownerPhone || 'demo-owner').replace(/[^\d]/g, '') || 'demo-owner',
      messageType: 'owner_new_booking',
      textBody: ownerText
    }),
    dispatchAndLog({
      reservation,
      recipientType: 'customer',
      recipientPhone: reservation.whatsappNumber,
      messageType:
        reservation.status === 'Confirmed' ? 'customer_confirmed' : 'customer_pending',
      textBody: customerText
    })
  ]);

  return {
    mode: isWhatsAppConfigured() ? 'live' : 'demo',
    configured: isWhatsAppConfigured(),
    isDemoSimulated: !isWhatsAppConfigured(),
    owner: ownerResult,
    customer: customerResult
  };
}

export async function notifyCustomerStatusChange(
  reservation,
  restaurantName = 'SAFFRON & STONE'
) {
  let messageType = null;
  if (reservation.status === 'Confirmed') messageType = 'customer_confirmed';
  else if (reservation.status === 'Rejected') messageType = 'customer_rejected';
  else if (reservation.status === 'Cancelled') messageType = 'customer_cancelled';

  if (!messageType) {
    return {
      mode: isWhatsAppConfigured() ? 'live' : 'demo',
      configured: isWhatsAppConfigured(),
      skipped: true,
      reason: `No customer notification required for status ${reservation.status}.`
    };
  }

  const textBody = formatCustomerStatusText(reservation, messageType, restaurantName);
  const result = await dispatchAndLog({
    reservation,
    recipientType: 'customer',
    recipientPhone: reservation.whatsappNumber,
    messageType,
    textBody
  });

  return {
    mode: isWhatsAppConfigured() ? 'live' : 'demo',
    configured: isWhatsAppConfigured(),
    isDemoSimulated: !isWhatsAppConfigured(),
    customer: result
  };
}

export function verifyMetaWebhookSignature(rawBodyBuffer, signatureHeader) {
  if (!env.whatsapp.appSecret) {
    return true;
  }
  if (!signatureHeader || !signatureHeader.startsWith('sha256=')) {
    return false;
  }
  const expected = crypto
    .createHmac('sha256', env.whatsapp.appSecret)
    .update(rawBodyBuffer || Buffer.from(''))
    .digest('hex');
  const received = signatureHeader.slice(7);

  const expectedBuf = Buffer.from(expected, 'hex');
  const receivedBuf = Buffer.from(received, 'hex');
  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

export async function processWhatsAppWebhookPayload(payload) {
  const entries = Array.isArray(payload?.entry) ? payload.entry : [];
  let updatedCount = 0;

  for (const entry of entries) {
    const changes = Array.isArray(entry?.changes) ? entry.changes : [];
    for (const change of changes) {
      const statuses = Array.isArray(change?.value?.statuses) ? change.value.statuses : [];
      for (const statusEvent of statuses) {
        const messageId = statusEvent.id;
        const statusValue = statusEvent.status;
        if (!messageId || !['sent', 'delivered', 'read', 'failed'].includes(statusValue)) {
          continue;
        }

        const existing = await query(
          'SELECT id, webhook_statuses, error_code, error_message FROM notification_logs WHERE provider_message_id = $1 LIMIT 1',
          [messageId]
        );
        const row = existing.rows[0];
        if (!row) continue;

        const firstError = Array.isArray(statusEvent.errors) ? statusEvent.errors[0] : null;
        const nextWebhookStatuses = Array.isArray(row.webhook_statuses)
          ? [...row.webhook_statuses]
          : [];
        nextWebhookStatuses.push({
          status: statusValue,
          timestamp: statusEvent.timestamp
            ? new Date(Number(statusEvent.timestamp) * 1000).toISOString()
            : new Date().toISOString(),
          rawError: firstError ? JSON.stringify(firstError) : ''
        });

        await query(
          `UPDATE notification_logs
           SET status = $2,
               error_code = $3,
               error_message = $4,
               webhook_statuses = $5::jsonb,
               updated_at = NOW()
           WHERE id = $1`,
          [
            row.id,
            statusValue,
            firstError ? String(firstError.code || '') : row.error_code || '',
            firstError
              ? firstError.title || firstError.message || 'Delivery failed'
              : row.error_message || '',
            JSON.stringify(nextWebhookStatuses)
          ]
        );
        updatedCount += 1;
      }
    }
  }

  return { updatedCount };
}
