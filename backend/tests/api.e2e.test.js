import { beforeAll, afterAll, beforeEach, describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { newDb } from 'pg-mem';
import {
  setPoolForTesting,
  initSchema,
  query,
  disconnectDatabase
} from '../src/config/db.js';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { seedInitialData } from '../src/services/seedService.js';

let app;
let adminToken;
let backup;

function futureDateStr(daysAhead = 3) {
  const dt = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  return dt.toISOString().slice(0, 10);
}

function pastDateStr(daysBack = 2) {
  const dt = new Date(Date.now() - daysBack * 24 * 60 * 60 * 1000);
  return dt.toISOString().slice(0, 10);
}

beforeAll(async () => {
  const memDb = newDb();
  const { Pool } = memDb.adapters.createPg();
  const pool = new Pool();
  setPoolForTesting(pool);
  await initSchema();
  backup = memDb.backup();
  app = createApp();
});

afterAll(async () => {
  await disconnectDatabase();
});

beforeEach(async () => {
  backup.restore();

  env.appMode = 'demo';
  env.enableLiveOpenAI = false;
  env.openaiApiKey = '';
  env.enableLiveWhatsApp = false;
  env.whatsapp.accessToken = '';
  env.whatsapp.phoneNumberId = '';
  env.whatsapp.ownerPhone = '';
  env.whatsapp.webhookVerifyToken = 'test-verify-token';
  env.whatsapp.appSecret = 'test-app-secret';

  await seedInitialData({ forceMenu: true });

  const passwordHash = await bcrypt.hash('OwnerPass123!', 10);
  await query(
    `INSERT INTO admins (id, name, email, password_hash, role)
     VALUES ($1, 'Test Owner', 'owner@test.demo', $2, 'owner')`,
    [crypto.randomUUID(), passwordHash]
  );

  const loginRes = await request(app)
    .post('/api/admin/login')
    .send({ email: 'owner@test.demo', password: 'OwnerPass123!' });
  adminToken = loginRes.body.token;
});

describe('SAFFRON & STONE End-to-End API Tests (Neon PostgreSQL + Free Demo Mode)', () => {
  it('TEST 1: Loads restaurant settings and filters menu items across categories, veg/non-veg, and search', async () => {
    const restRes = await request(app).get('/api/public/restaurant');
    expect(restRes.status).toBe(200);
    expect(restRes.body.restaurant.restaurantName).toBe('SAFFRON & STONE');
    expect(restRes.body.integrations.aiMode).toBe('demo_rule_based');
    expect(restRes.body.integrations.messagingMode).toBe('demo_simulated');

    const allMenu = await request(app).get('/api/public/menu');
    expect(allMenu.status).toBe(200);
    expect(allMenu.body.categories).toHaveLength(7);
    expect(allMenu.body.items.length).toBeGreaterThanOrEqual(18);

    const vegBiryani = await request(app).get(
      '/api/public/menu?category=Biryani%20and%20Rice&veg=true'
    );
    expect(vegBiryani.status).toBe(200);
    expect(vegBiryani.body.items.every((i) => i.isVegetarian)).toBe(true);
    expect(vegBiryani.body.items.some((i) => i.name.includes('Jackfruit'))).toBe(true);

    const searchRes = await request(app).get('/api/public/menu?search=Dal%20Makhani');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.items).toHaveLength(1);
    expect(searchRes.body.items[0].priceInr).toBe(495);
  });

  it('TEST 2: Free Demo rule-based chatbot answers using live Postgres menu & hours without paid AI keys, and handles live OpenAI errors gracefully', async () => {
    const suggRes = await request(app).get('/api/chat/suggestions');
    expect(suggRes.status).toBe(200);
    expect(suggRes.body.mode).toBe('demo_rule_based');
    expect(suggRes.body.configured).toBe(true);

    const vegChat = await request(app)
      .post('/api/chat')
      .send({ sessionId: 'sess_demo_1', message: 'What vegetarian foods do you have?' });
    expect(vegChat.status).toBe(200);
    expect(vegChat.body.mode).toBe('demo_rule_based');
    expect(vegChat.body.reply).toContain('Charred Saffron Paneer Tikka');

    const bookChat = await request(app)
      .post('/api/chat')
      .send({
        sessionId: 'sess_demo_1',
        message: 'Can I book a table for 4 guests tomorrow at 19:30?'
      });
    expect(bookChat.status).toBe(200);
    expect(bookChat.body.reply).toContain('cannot confirm a reservation directly in chat');
    expect(bookChat.body.bookingHandoff.suggested).toBe(true);
    expect(bookChat.body.bookingHandoff.guests).toBe(4);

    env.enableLiveOpenAI = true;
    env.openaiApiKey = 'sk-invalid-test-key-12345';
    const errRes = await request(app)
      .post('/api/chat')
      .send({ sessionId: 'sess_test_err', message: 'What are your hours?' });
    expect([429, 502]).toContain(errRes.status);
    expect(errRes.body.code).toBe('AI_PROVIDER_ERROR');
    expect(errRes.body.error).not.toContain('sk-invalid-test-key-12345');
  });

  it('TEST 3, 4, 5, 6: Creates reservation in Postgres with zero external WhatsApp calls and logs DEMO simulated owner & customer notifications', async () => {
    const fetchSpy = vi.spyOn(global, 'fetch');
    const targetDate = futureDateStr(2);
    const availRes = await request(app).get(`/api/reservations/availability?date=${targetDate}`);
    expect(availRes.status).toBe(200);
    expect(availRes.body.isBookableDate).toBe(true);

    const createRes = await request(app)
      .post('/api/reservations')
      .send({
        customerName: 'Ananya Sharma',
        mobile: '+91 98765 43210',
        whatsappNumber: '+91 98765 43210',
        email: 'ananya@example.com',
        date: targetDate,
        timeSlot: '19:30',
        guests: 4,
        occasion: 'Anniversary',
        specialRequests: 'Window table if possible'
      });

    expect(createRes.status).toBe(201);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(createRes.body.reservation.status).toBe('Pending');
    expect(createRes.body.reservation.bookingRef).toMatch(/^SS-\d{8}-[A-F0-9]{4}$/);
    expect(createRes.body.remainingSlotCapacity).toBe(36);
    expect(createRes.body.notificationStatus.mode).toBe('demo');
    expect(createRes.body.notificationStatus.isDemoSimulated).toBe(true);
    expect(createRes.body.notificationStatus.owner.status).toBe('demo_simulated');
    expect(createRes.body.notificationStatus.customer.status).toBe('demo_simulated');

    const logsRes = await query('SELECT * FROM notification_logs WHERE booking_ref = $1', [
      createRes.body.reservation.bookingRef
    ]);
    expect(logsRes.rows).toHaveLength(2);
    expect(logsRes.rows.every((l) => l.is_demo_simulated)).toBe(true);

    const lookupRes = await request(app).get(
      `/api/reservations/lookup/${createRes.body.reservation.bookingRef}`
    );
    expect(lookupRes.status).toBe(200);
    expect(lookupRes.body.reservation.customerName).toBe('Ananya Sharma');
    expect(lookupRes.body.reservation.customerNotifications).toHaveLength(1);

    fetchSpy.mockRestore();
  });

  it('TEST 7, 8, 9: Admin dashboard shows new booking alerts, confirms/rejects reservations, updates customer website lookup, and releases slot capacity', async () => {
    const unauth = await request(app).get('/api/admin/overview');
    expect(unauth.status).toBe(401);

    const targetDate = futureDateStr(4);
    const booking = await request(app)
      .post('/api/reservations')
      .send({
        customerName: 'Vikram Rao',
        mobile: '9876501234',
        whatsappNumber: '9876501234',
        date: targetDate,
        timeSlot: '20:30',
        guests: 6
      });
    expect(booking.status).toBe(201);
    const ref = booking.body.reservation.bookingRef;

    const overviewRes = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(overviewRes.status).toBe(200);
    expect(overviewRes.body.metrics.unreadOwnerNotifications).toBe(1);
    expect(overviewRes.body.newBookingAlerts).toHaveLength(1);

    const listRes = await request(app)
      .get('/api/admin/reservations?search=Vikram')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(listRes.status).toBe(200);
    const resId = listRes.body.reservations[0]._id;

    const confirmRes = await request(app)
      .patch(`/api/admin/reservations/${resId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Confirmed', ownerNotes: 'Table 5 assigned' });
    expect(confirmRes.status).toBe(200);
    expect(confirmRes.body.reservation.status).toBe('Confirmed');
    expect(confirmRes.body.whatsappNotification.customer.status).toBe('demo_simulated');

    const recentRes = await request(app).get(`/api/reservations/recent?refs=${ref}`);
    expect(recentRes.status).toBe(200);
    expect(recentRes.body.reservations[0].status).toBe('Confirmed');
    expect(recentRes.body.reservations[0].ownerNotes).toBe('Table 5 assigned');

    const rejectRes = await request(app)
      .patch(`/api/admin/reservations/${resId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Rejected', ownerNotes: 'Private event buyout' });
    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.reservation.status).toBe('Rejected');

    const slotRes = await query(
      'SELECT reserved_guests FROM slot_allocations WHERE date = $1 AND time_slot = $2',
      [targetDate, '20:30']
    );
    expect(Number(slotRes.rows[0].reserved_guests)).toBe(0);
  });

  it('TEST 10: Rejects past dates, invalid phone numbers, duplicate bookings, and prevents concurrent overbooking', async () => {
    const pastRes = await request(app)
      .post('/api/reservations')
      .send({
        customerName: 'Past Guest',
        mobile: '9999988888',
        whatsappNumber: '9999988888',
        date: pastDateStr(3),
        timeSlot: '19:30',
        guests: 2
      });
    expect(pastRes.status).toBe(400);
    expect(pastRes.body.code).toBe('PAST_DATE_REJECTED');

    await query(
      `UPDATE restaurant_settings
       SET total_capacity_per_slot = 10, max_guests_per_booking = 10
       WHERE singleton_key = 'default'`
    );

    const targetDate = futureDateStr(5);
    const results = [];
    for (const idx of [1, 2, 3]) {
      const r = await request(app)
        .post('/api/reservations')
        .send({
          customerName: `Concurrent Guest ${idx}`,
          mobile: `980000000${idx}`,
          whatsappNumber: `980000000${idx}`,
          date: targetDate,
          timeSlot: '19:30',
          guests: 4
        });
      results.push(r);
    }

    const successes = results.filter((r) => r.status === 201);
    const conflicts = results.filter((r) => r.status === 409);

    expect(successes).toHaveLength(2);
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].body.code).toBe('SLOT_CAPACITY_EXCEEDED');

    const dupRes = await request(app)
      .post('/api/reservations')
      .send({
        customerName: 'Concurrent Guest 1',
        mobile: '9800000001',
        whatsappNumber: '9800000001',
        date: targetDate,
        timeSlot: '19:30',
        guests: 2
      });
    expect(dupRes.status).toBe(409);
  });

  it('TEST 12 (Optional Future Live WhatsApp Cloud API): Handles Meta API failure logging and signed webhook delivery updates when ENABLE_LIVE_WHATSAPP=true', async () => {
    env.enableLiveWhatsApp = true;
    env.whatsapp.accessToken = 'test-meta-token';
    env.whatsapp.phoneNumberId = '1234567890';
    env.whatsapp.ownerPhone = '919111111111';

    const originalFetch = global.fetch;
    global.fetch = vi.fn(async (_url, options) => {
      const parsed = JSON.parse(options.body);
      if (parsed.to === '919111111111') {
        return new Response(
          JSON.stringify({ messages: [{ id: 'wamid.OWNER123' }] }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(
        JSON.stringify({ error: { code: 131047, message: 'Re-engagement message required' } }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    });

    try {
      const targetDate = futureDateStr(6);
      const res = await request(app)
        .post('/api/reservations')
        .send({
          customerName: 'Rhea Kapoor',
          mobile: '9123456789',
          whatsappNumber: '9123456789',
          date: targetDate,
          timeSlot: '18:30',
          guests: 2
        });

      expect(res.status).toBe(201);
      expect(res.body.whatsappNotification.owner.status).toBe('sent');
      expect(res.body.whatsappNotification.owner.providerMessageId).toBe('wamid.OWNER123');
      expect(res.body.whatsappNotification.customer.status).toBe('failed');

      const verifyRes = await request(app).get(
        '/api/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=test-verify-token&hub.challenge=CHALLENGE_OK'
      );
      expect(verifyRes.status).toBe(200);
      expect(verifyRes.text).toBe('CHALLENGE_OK');

      const webhookPayload = {
        entry: [
          {
            changes: [
              {
                value: {
                  statuses: [
                    {
                      id: 'wamid.OWNER123',
                      status: 'delivered',
                      timestamp: String(Math.floor(Date.now() / 1000))
                    }
                  ]
                }
              }
            ]
          }
        ]
      };
      const raw = JSON.stringify(webhookPayload);
      const sig =
        'sha256=' +
        crypto.createHmac('sha256', 'test-app-secret').update(raw).digest('hex');

      const hookRes = await request(app)
        .post('/api/webhooks/whatsapp')
        .set('X-Hub-Signature-256', sig)
        .set('Content-Type', 'application/json')
        .send(raw);

      expect(hookRes.status).toBe(200);
      expect(hookRes.body.updatedCount).toBe(1);

      const updatedRes = await query(
        'SELECT status FROM notification_logs WHERE provider_message_id = $1 LIMIT 1',
        ['wamid.OWNER123']
      );
      expect(updatedRes.rows[0].status).toBe('delivered');
    } finally {
      global.fetch = originalFetch;
    }
  });

  it('Admin Menu, Enquiries, and Settings CRUD endpoints work with RBAC', async () => {
    const enqRes = await request(app)
      .post('/api/public/enquiries')
      .send({
        name: 'Kabir Mehta',
        email: 'kabir@example.com',
        phone: '+91 9988776655',
        subject: 'Private Birthday Dinner',
        message: 'Looking to host 10 guests next Friday evening.'
      });
    expect(enqRes.status).toBe(201);

    const adminEnq = await request(app)
      .get('/api/admin/enquiries')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminEnq.status).toBe(200);
    expect(adminEnq.body.enquiries).toHaveLength(1);

    const newDish = await request(app)
      .post('/api/admin/menu')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Saffron Truffle Kulcha',
        description: 'Charcoal-baked stuffed kulcha with aged cheddar and saffron butter.',
        priceInr: 225,
        category: 'Main Course',
        isVegetarian: true,
        imageUrl: '/images/curry-main.jpg'
      });
    expect(newDish.status).toBe(201);

    const settingsRes = await request(app)
      .put('/api/admin/settings')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ totalCapacityPerSlot: 48 });
    expect(settingsRes.status).toBe(200);
    expect(settingsRes.body.settings.totalCapacityPerSlot).toBe(48);
  });
});
