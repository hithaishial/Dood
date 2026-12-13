# CampusBite — College Canteen Web App Prototype

A mobile-first college canteen ordering prototype with two interfaces:

- **Customer View** (dark cinematic theme with red accents): browse menu by category or search, see unavailable items clearly, build a cart with a Dine-in / Takeaway toggle, see per-item takeaway packaging charges (`charge × quantity`), a separate ₹1 Platform fee, simulated demo payments (UPI, Card, Cash at takeaway), and 3-stage live order tracking with cancellation before preparation starts.
- **Owner Dashboard** (calm white theme with red accents): designed for first-time software users with plain language, immediate attention alerts, customer cancellation notices, pause/resume ordering toggle, large action buttons (`Accept order`, `Decline order`, `Start preparing`, `Mark ready`, `Mark cash received`), today's order/sales summary, and simple menu + availability management.

---

## Architecture & Hosting Recommendation

- **Frontend**: Mobile-first HTML/Tailwind CSS/Vanilla JS (`public/index.html`) — zero build-step complexity, fast load on campus mobile networks.
- **Backend & Hosting**: **Vercel** static hosting + Vercel Serverless Functions (`/api/*.js`) using Node 18+ built-in `fetch` and `crypto` (zero third-party runtime dependencies).
- **Database**: **Supabase Postgres** accessed strictly from server-side `/api/*` routes using `SUPABASE_SERVICE_ROLE_KEY`.
  - Prices, takeaway packaging charges, ₹1 platform fee, and totals are calculated **server-side** from the trusted `menu_items` table.
  - Owner endpoints (`/api/menu`, `/api/settings`, `/api/reset-demo`, and owner order transitions in `/api/orders`) require an `HttpOnly` HMAC-SHA256 signed session cookie issued by `/api/owner-auth` after verifying `OWNER_PASSCODE`.
  - No database keys or owner credentials are ever exposed in browser code.

---

## Required Environment Variables

Copy `.env.example` to `.env` for local runs, or add these in **Vercel -> Project Settings -> Environment Variables**:

| Variable | Required | Description |
| :--- | :--- | :--- |
| `SUPABASE_URL` | Yes (production) | Your Supabase project URL (`https://<project-ref>.supabase.co`). |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes (production) | Server-only Supabase Service Role key (keep secret; never expose to frontend). |
| `OWNER_PASSCODE` | Yes (production) | Passcode required to sign in to the Owner Dashboard and reset demo data. Defaults to `1234` only in local non-production mode. |
| `SESSION_SECRET` | Yes (production) | Random secret string (at least 32 characters) used to sign owner session cookies. |
| `PORT` | Optional | Local dev server port (default `3000`). |

---

## Local Run Instructions

Requires **Node.js 18 or newer** (no `npm install` needed).

1. Unzip or clone the project and open a terminal in the project folder.
2. Start the local server:
   ```bash
   npm run dev
   ```
3. Open `http://localhost:3000` in your browser.
   - Without `SUPABASE_URL`, the app automatically stores data in `.local-demo-data.json` so you can test the full Customer + Owner flow immediately.
   - Local default owner passcode (when `OWNER_PASSCODE` is unset in non-production): `1234`.

---

## Deployment Steps (Supabase + Vercel)

### Step 1: Set up Supabase Postgres
1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in your Supabase dashboard.
3. Paste and run `supabase/schema.sql` to create `canteen_settings`, `menu_items`, and `orders` with Row Level Security (RLS) enabled.
4. Paste and run `supabase/seed.sql` to insert the starter menu and sample orders.
5. Go to **Project Settings -> API** and copy your **Project URL** (`SUPABASE_URL`) and **service_role secret** (`SUPABASE_SERVICE_ROLE_KEY`).

### Step 2: Deploy to Vercel
1. Push this project folder to a GitHub, GitLab, or Bitbucket repository (verify `.env` is ignored and never committed).
2. Go to [vercel.com](https://vercel.com), click **Add New -> Project**, and import your repository.
3. Leave **Framework Preset** as **Other**, **Build Command** empty, and **Output Directory** as `public`.
4. Under **Environment Variables**, add:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `OWNER_PASSCODE` (choose a strong passcode you will share only with the canteen owner/testers)
   - `SESSION_SECRET` (generate a random 32+ character string, e.g. `openssl rand -hex 32`)
5. Click **Deploy**. Vercel will serve `public/` and automatically deploy all `/api/*.js` serverless functions.

---

## Post-Deployment Verification Checklist

1. **Customer View**: Open the deployed URL on a phone and desktop. Confirm menu items load, unavailable items cannot be added, Takeaway adds `packaging_charge × quantity`, and the bill shows Subtotal + Packaging (when Takeaway) + ₹1 Platform fee = Total.
2. **Owner Sign-In Protection**: Switch to **Owner Dashboard** using the Demo Access bar. Verify you are prompted for `OWNER_PASSCODE`, and that entering a wrong passcode is rejected. Verify an unauthenticated browser cannot call `POST /api/reset-demo` (returns `401`).
3. **Cross-Device Shared Updates**:
   - Place a test order (Cash at takeaway) on your phone.
   - Confirm it appears within a few seconds under **New orders** on a second device signed into the Owner Dashboard.
   - Click **Accept order** -> verify customer tracking updates to **Order confirmed** (and **Cancel order** is still available).
   - Click **Start preparing** -> verify customer tracking updates to **Getting prepared** and cancellation is locked with an explanation.
   - Click **Mark ready** and **Mark cash received** -> verify customer tracking updates to **Ready for collection** and **Cash received**.
4. **Menu & Pause Controls**: Toggle an item unavailable and toggle **Pause new orders**; confirm both changes immediately block ordering on the Customer View.
5. **Reset Demo Data**: While signed in as Owner, click **Reset demo data** and confirm. Verify the menu and sample orders restore cleanly to the starter seed data.

---

## Prototype Limitations (Not Production-Ready)

- **Simulated payments only**: Online UPI and Card options are labeled as simulated demos. No real payment gateway, bank settlement, or PCI-DSS handling is implemented, and no card numbers, CVVs, or UPI PINs are ever collected or stored.
- **Demo access switcher**: The top Customer/Owner switcher is labeled as demo access for easy testing. While owner mutations are protected by a server-verified passcode cookie in deployment, a production rollout should use individual staff accounts (e.g., Supabase Auth with MFA), audit logs, rate limiting, and per-customer order authentication so customers only view their own orders.
- **Polling sync**: Cross-device updates poll `/api/state` every 4 seconds; a high-traffic campus canteen in production should upgrade to Supabase Realtime WebSockets and push/SMS notifications.
