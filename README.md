# SAFFRON & STONE — Full-Stack AI-Powered Restaurant Platform

**Tagline:** *A Taste Worth Remembering.*  
**Business Type:** Premium Modern Indian Restaurant (Configurable Demo Brand)

SAFFRON & STONE is a complete, production-ready, full-stack restaurant web application configured out of the box in **Free Demo Mode** — featuring an editorial dark-charcoal UI, real-time MongoDB table reservations with atomic concurrency control, a rule-based Virtual Restaurant Assistant powered by live database data (zero paid AI key required), simulated **DEMO** owner & customer notification logs inside the Admin Dashboard and Customer Booking Status view, free official `wa.me` WhatsApp click-to-chat enquiry links, and modular adapters ready for optional future OpenAI and Meta WhatsApp Business Cloud API upgrades.

---

## Architecture Overview

- **Frontend (`frontend/`):** React 18, Vite, Tailwind CSS, React Router v7, Framer Motion, Lucide React
- **Backend (`backend/`):** Node.js (ESM), Express.js, Helmet, CORS, Express Rate Limit, Zod validation
- **Database:** Neon Serverless PostgreSQL (`pg`) — 8 relational tables (`admins`, `menu_items`, `reservations`, `slot_allocations`, `customer_enquiries`, `chat_conversations`, `restaurant_settings`, `notification_logs`) with ACID row-level slot capacity locking
- **AI Integration:** Free Demo Mode rule-based assistant ([ruleBasedAssistant.js](backend/src/services/ruleBasedAssistant.js)) grounded in live `RestaurantSettings` and `MenuItems` + optional future OpenAI SDK adapter ([aiService.js](backend/src/services/aiService.js)) enabled via `ENABLE_LIVE_OPENAI=true`
- **Messaging & Notifications:** Free Demo Mode simulated owner & customer notification logs (`status: 'demo_simulated'`, clearly labeled **DEMO**) + free `wa.me` click-to-chat floating button + optional future Meta WhatsApp Business Cloud API adapter ([whatsappService.js](backend/src/services/whatsappService.js)) enabled via `ENABLE_LIVE_WHATSAPP=true`

---

## 1. Local Installation & Development

### Prerequisites
- Node.js `>= 20.0.0` and npm
- A free [Neon](https://neon.tech) Serverless PostgreSQL project (`DATABASE_URL` and `DATABASE_URL_UNPOOLED`)
- Optional for live external integrations: OpenAI API key, Meta WhatsApp Cloud API credentials

### Step 1: Install Dependencies
```bash
cd saffron-and-stone
npm run install:all
```

### Step 2: Configure Environment Variables
1. Copy `backend/.env.example` to `backend/.env`:
   ```bash
   cp backend/.env.example backend/.env
   ```
2. Fill in at minimum:
   - `DATABASE_URL` (Neon pooled connection string)
   - `DATABASE_URL_UNPOOLED` (Neon direct connection string for migrations)
   - `JWT_SECRET` (64+ random characters)
   - `ADMIN_SEED_NAME`, `ADMIN_SEED_EMAIL`, `ADMIN_SEED_PASSWORD` (for initial owner account creation)
3. Copy `frontend/.env.example` to `frontend/.env`:
   ```bash
   cp frontend/.env.example frontend/.env
   ```
   Set `VITE_API_URL=http://localhost:5000/api` (or leave `/api` when using Vite's dev proxy).

### Step 3: Seed Initial Data & Run
```bash
# Optional explicit seed (also auto-seeds on server startup if empty)
npm run seed

# Terminal 1: Start Backend API (http://localhost:5000)
npm run dev:backend

# Terminal 2: Start React Frontend (http://localhost:5173)
npm run dev:frontend
```

---

## 2. Environment Variable Reference

### Backend (`backend/.env`)
| Variable | Required | Description |
| --- | --- | --- |
| `NODE_ENV` | Yes | `development` or `production` |
| `PORT` | Yes | Express port (default `5000`) |
| `CORS_ORIGIN` | Yes | Comma-separated allowed frontend origins (e.g., `https://your-app.vercel.app`) |
| `RESTAURANT_TIMEZONE` | Yes | IANA timezone for date/slot validation (default `Asia/Kolkata`) |
| `DATABASE_URL` | Yes | Neon PostgreSQL **pooled** connection string (`-pooler` hostname) |
| `DATABASE_URL_UNPOOLED` | Recommended | Neon PostgreSQL **direct** connection string for schema migrations |
| `JWT_SECRET` | Yes | Secret key used to sign admin JWT tokens |
| `JWT_EXPIRES_IN` | No | Token expiry (default `12h`) |
| `ADMIN_SEED_NAME` | First run | Owner display name |
| `ADMIN_SEED_EMAIL` | First run | Owner login email |
| `ADMIN_SEED_PASSWORD` | First run | Owner login password (hashed with `bcryptjs` 12 rounds) |
| `OPENAI_API_KEY` | For AI Chat | OpenAI API secret key (backend-only) |
| `OPENAI_MODEL` | No | OpenAI chat model (default `gpt-4o-mini`) |
| `WHATSAPP_API_VERSION` | No | Meta Graph API version (default `v21.0`) |
| `WHATSAPP_ACCESS_TOKEN` | For WhatsApp | Meta Permanent/System User WhatsApp Cloud API Token |
| `WHATSAPP_PHONE_NUMBER_ID` | For WhatsApp | Meta WhatsApp Business Phone Number ID |
| `WHATSAPP_OWNER_PHONE` | For WhatsApp | Owner WhatsApp number with country code, digits only (e.g. `919876543210`) |
| `WHATSAPP_WEBHOOK_VERIFY_TOKEN` | For Webhooks | Random secret string configured in Meta App Webhooks |
| `WHATSAPP_APP_SECRET` | Recommended | Meta App Secret for `X-Hub-Signature-256` verification |
| `WHATSAPP_TEMPLATE_*` | Production WA | Approved Meta template names for business-initiated messages |

---

## 3. Meta WhatsApp Business Cloud API Setup Guide

1. Go to [Meta for Developers](https://developers.facebook.com/) and create an App (type: **Business**).
2. Add the **WhatsApp** product to your app.
3. Under **WhatsApp → API Setup**, copy:
   - **Phone Number ID** → set as `WHATSAPP_PHONE_NUMBER_ID`
   - **Temporary Access Token** (for testing) or generate a **Permanent System User Token** under **Business Settings → System Users** with `whatsapp_business_messaging` and `whatsapp_business_management` permissions → set as `WHATSAPP_ACCESS_TOKEN`.
4. Set `WHATSAPP_OWNER_PHONE` (country code + number, no `+` or spaces, e.g., `919876543210`).
5. **Approved Templates (Required outside 24h customer care window):**
   Create utility templates in **WhatsApp Manager → Message Templates** matching these ordered body variables:
   - `WHATSAPP_TEMPLATE_OWNER_BOOKING`: 10 variables (`{{1}}` Restaurant, `{{2}}` Booking ID, `{{3}}` Customer Name, `{{4}}` Phone, `{{5}}` WhatsApp, `{{6}}` Date, `{{7}}` Time, `{{8}}` Guests, `{{9}}` Special Request, `{{10}}` Status)
   - `WHATSAPP_TEMPLATE_CUSTOMER_PENDING`, `WHATSAPP_TEMPLATE_CUSTOMER_CONFIRMED`, `WHATSAPP_TEMPLATE_CUSTOMER_REJECTED`, `WHATSAPP_TEMPLATE_CUSTOMER_CANCELLED`: 6 variables (`{{1}}` Customer Name, `{{2}}` Restaurant, `{{3}}` Booking ID, `{{4}}` Date, `{{5}}` Time, `{{6}}` Guests)
   *(If template env vars are left blank, the backend sends standard Cloud API text payloads; any rejection from Meta outside the 24-hour window is accurately logged in `NotificationLogs` with Meta's error code.)*
6. **Webhook Configuration:**
   - Callback URL: `https://<your-backend-domain>/api/webhooks/whatsapp`
   - Verify Token: exact value of `WHATSAPP_WEBHOOK_VERIFY_TOKEN`
   - Subscribe to the `messages` webhook field to receive `sent`, `delivered`, `read`, and `failed` status updates in **Admin → Notification Logs**.

---

## 4. OpenAI API Setup Guide

1. Generate an API key at [platform.openai.com](https://platform.openai.com/api-keys).
2. Set `OPENAI_API_KEY` in `backend/.env` (never expose it in `frontend/.env`).
3. The backend loads live `RestaurantSettings` and `MenuItems` on every chat request so answers reflect real prices, availability, and opening hours, and strictly prevents the AI from falsely confirming bookings.

---

## 5. Admin Login Setup

1. Configure `ADMIN_SEED_EMAIL` and `ADMIN_SEED_PASSWORD` in `backend/.env` before first startup (or run `npm run seed`).
2. Navigate to `/admin/login` on the frontend (or click **Owner Admin Portal** in the footer).
3. Sign in to manage Reservations, Menu Items, Customer Enquiries, Restaurant Settings, and WhatsApp Notification Logs.

---

## 6. Deployment Guide (Neon PostgreSQL + Render + Vercel)

### A. Neon PostgreSQL (Free Tier)
1. Open your project in [console.neon.tech](https://console.neon.tech).
2. Click **Connect** and copy both:
   - **Pooled connection string** (`-pooler` in host) → `DATABASE_URL`
   - **Direct connection string** (without `-pooler`) → `DATABASE_URL_UNPOOLED`
   *(Or run `npx neonctl auth` followed by `npx neonctl connection-string --project-id <project-id> --pooled` locally.)*

### B. Backend on Vercel (Free Hobby Plan — No Credit Card Required)
1. Sign in at [vercel.com/new](https://vercel.com/new) with GitHub and import **`divya1829/saffron-and-stone`**.
2. Set **Root Directory** to `backend` (Framework Preset: **Other**).
3. Add Environment Variables:
   - `NODE_ENV` = `production`
   - `APP_MODE` = `demo`
   - `ENABLE_LIVE_OPENAI` = `false`
   - `ENABLE_LIVE_WHATSAPP` = `false`
   - `RESTAURANT_TIMEZONE` = `Asia/Kolkata`
   - `DATABASE_URL` = *(Neon pooled URL)*
   - `DATABASE_URL_UNPOOLED` = *(Neon direct URL)*
   - `JWT_SECRET` = *(strong random 48+ char string)*
   - `ADMIN_SEED_NAME` = `Restaurant Owner`
   - `ADMIN_SEED_EMAIL` = `owner@saffronandstone.demo`
   - `ADMIN_SEED_PASSWORD` = `<your chosen password>`
   - `CORS_ORIGIN` = `http://localhost:5173` *(update after deploying the frontend)*
4. Deploy and copy your live backend URL (e.g., `https://saffron-and-stone-api.vercel.app`).

*(Alternative: [render.yaml](render.yaml) is also included if you prefer deploying the backend on Render.)*

### C. Frontend on Vercel
1. In Vercel, import the repository and set **Root Directory** to `frontend` (Framework: Vite).
2. Add environment variable:
   - `VITE_API_URL=https://saffron-and-stone-api.onrender.com/api`
3. Deploy! `frontend/vercel.json` handles SPA client-side routing automatically.
4. Finally, update `CORS_ORIGIN` on Render to your deployed Vercel URL (e.g., `https://saffron-and-stone.vercel.app`) and update the Meta Webhook URL if using WhatsApp Cloud API.

---

## 7. Automated Testing

Run the full backend integration & concurrency test suite (uses Vitest, Supertest, and `mongodb-memory-server`):
```bash
npm run test:backend
```

Build the production frontend bundle:
```bash
npm run build:frontend
```
