# SAFFRON & STONE — Testing & Verification Matrix

This document maps the 12 end-to-end test workflows to automated test cases (`backend/tests/api.e2e.test.js`) and UI/build checks.

| Test ID | Scenario | Verification Method |
| --- | --- | --- |
| TEST 1 | Customer opens website & explores menu | `GET /api/public/restaurant`, `GET /api/public/menu` (7 categories, Veg/Non-Veg, search) + Vite build + live browser render |
| TEST 2 | Customer asks AI chatbot & gets grounded answer / honest error | `POST /api/chat` grounded prompt builder + `AI_NOT_CONFIGURED` / `AI_PROVIDER_ERROR` handling |
| TEST 3 | Customer submits reservation | `POST /api/reservations` + UI form validation + confirmation view |
| TEST 4 | Reservation saved in MongoDB with unique bookingRef | Verified in Mongoose `Reservation` collection + `GET /api/reservations/lookup/:bookingRef` |
| TEST 5 | Owner WhatsApp booking notification | `notifyBookingCreated` + Meta Cloud API dispatch + `NotificationLog` audit |
| TEST 6 | Customer WhatsApp pending notification | `notifyBookingCreated` + honest `not_configured` / `sent` / `failed` status |
| TEST 7 | Owner logs into Admin Dashboard | `POST /api/admin/login` (bcrypt + JWT) + `ProtectedRoute` + `GET /api/admin/overview` |
| TEST 8 | Owner confirms or rejects booking | `PATCH /api/admin/reservations/:id/status` + atomic slot release on rejection/cancellation |
| TEST 9 | Customer receives status update via WhatsApp | `notifyCustomerStatusChange` + Meta webhook delivery confirmation (`POST /api/webhooks/whatsapp`) |
| TEST 10 | Invalid dates, past slots, duplicates, concurrent overbooking | `PAST_DATE_REJECTED`, `INVALID_PHONE_NUMBER`, `DUPLICATE_RESERVATION`, `SLOT_CAPACITY_EXCEEDED` under parallel `Promise.all` |
| TEST 11 | Responsive design (mobile & desktop) | Tailwind responsive grid/drawer + browser viewport inspection |
| TEST 12 | API failure, AI failure & WhatsApp failure handling | Mocked Meta 400 error logging, missing OpenAI 503 handling, Zod 400 validation errors |
