# Hearth & Pour — 3D QR/NFC Cafe Ordering System

Boutique, mobile-first 3D cafe ordering experience for 8 oak tables (`T1`–`T8`) paired with a unified Counter Operations, Kitchen Queue, Loyalty Billing, and Google Sheets Ledger Admin Panel.

- **Design System & Motion Spec:** [`DESIGN.md`](DESIGN.md)
- **Custom 3D GLB & Draco/Meshopt Guide:** [`docs/3d-models.md`](docs/3d-models.md)

---

## 1. Architecture & Strict Data Rules

| Store | Purpose | Tables / Tabs |
|---|---|---|
| **Supabase (Permanent)** | Menu catalog, add-ons, photos/GLB URLs, cafe & GST settings | `cafe_settings`, `categories`, `menu_items`, `menu_addons`, `menu_item_addons` |
| **Supabase (`live_*` Transient)** | Real-time table status, shared table sessions, carts, kitchen tickets, server-only PIN vault & rate limits | `live_tables`, `live_table_sessions`, `live_cart_items`, `live_orders`, plus server-only `live_table_secrets` & `live_rate_limits` |
| **Google Sheets (CRM & Ledgers)** | Customer profiles, 6th-visit coffee loyalty, invoices & race-safe in-place sales summaries | `Customers`, `Orders / Invoices`, `Today's Sales`, `Daily History`, `Monthly Sales`, `Overall Sales`, `Top Items` |

### Why `live_*` Tables Are Kept Separate
- Permanent catalog tables never mix with transient dining state.
- `live_table_secrets` (PIN hashes, plaintext counter PINs, failed attempt counts) and `live_rate_limits` have Row Level Security enabled with **zero** `anon` or `authenticated` policies—they are accessible exclusively inside Next.js server API routes via `SUPABASE_SERVICE_ROLE_KEY`.
- Customer names and mobile numbers are **never** requested at the table; they are collected by the manager only during counter billing.

---

## 2. Local Development Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Copy environment template:**
   ```bash
   cp .env.example .env.local
   ```
   > **Instant Local Preview:** Even before filling in Supabase or Google Sheets keys, the app runs against an in-memory parity store (`T1`–`T8` dev PINs `1401`–`1408`, Counter passcode `counter123`) so you can inspect both panels right away.
3. **Start dev server:**
   ```bash
   npm run dev
   ```
   - Entrance & table links: `http://localhost:3000`
   - Table `T1`: `http://localhost:3000/hearth-and-pour/T1`
   - Counter Admin: `http://localhost:3000/admin`

---

## 3. Supabase Setup (Production)

1. Create a new project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and execute [`supabase/schema.sql`](supabase/schema.sql) in full.
   - Creates permanent catalog tables, `live_*` realtime tables, RLS policies, Storage bucket `cafe-assets`, and `supabase_realtime` publication entries.
3. Execute [`supabase/seed.sql`](supabase/seed.sql) in the SQL Editor to populate 5 categories, 12 sample dishes (including wood-fired pizzas and specialty coffees with add-ons), and tables `T1`–`T8`.
4. Open **Authentication → Users → Add User** and create your counter/staff email & password login (used on `/admin`).
5. Copy **Project URL**, **anon public key**, and **service_role secret key** from **Project Settings → API** into `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`

---

## 4. Google Sheets API Setup

1. In [Google Cloud Console](https://console.cloud.google.com), create a project and enable the **Google Sheets API**.
2. Go to **IAM & Admin → Service Accounts**, create a service account, and generate a **JSON private key**.
3. Create a blank Google Spreadsheet in Google Drive and copy its ID from the URL (`https://docs.google.com/spreadsheets/d/<SPREADSHEET_ID>/edit`).
4. Click **Share** on the spreadsheet and grant **Editor** access to the service account's `client_email`.
5. Add these values to `.env.local`:
   - `GOOGLE_SHEETS_SPREADSHEET_ID`
   - `GOOGLE_SERVICE_ACCOUNT_EMAIL`
   - `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` (keep `\n` escaped inside quotes)
6. Run the automatic tab & header setup script:
   ```bash
   npm run sheets:setup
   ```
   This verifies/creates all 7 tabs (`Customers`, `Orders / Invoices`, `Today's Sales`, `Daily History`, `Monthly Sales`, `Overall Sales`, `Top Items`) with exact column headers.

---

## 5. Security Secrets & Vercel Deployment

1. Generate two cryptographically random 64-hex secrets:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
   Assign distinct values to `SESSION_SIGNING_SECRET` and `PIN_HASH_PEPPER`.
2. Push this repository to GitHub and import it in [Vercel](https://vercel.com).
3. Add all environment variables from `.env.example` in **Vercel → Project Settings → Environment Variables**, setting `NEXT_PUBLIC_APP_URL` to your production domain (e.g., `https://hearthandpour.vercel.app`).
4. Deploy. Once live, open `/admin` → **QR & NFC Stands**, print the 8 table cards (`T1`–`T8`), and write each table's URL onto NTAG213/NTAG215 NFC stickers using **NFC Tools**.

---

## 6. Verification & Testing Checklist

Run the automated checks locally before every deploy:
```bash
npm run typecheck
npm test
npm run lint
npm run build
```

### Manual Functional Checklist
- [ ] **Table Routing & 404:** `/hearth-and-pour/T1` through `/T8` load; `/hearth-and-pour/T9`, `/T0`, or wrong slugs show the custom 404 page.
- [ ] **PIN Gate & Lockout:** Enter wrong 4-digit PIN 5 times -> table locks (`423`) with brass lock message; regenerate PIN in `/admin` -> table unlocks immediately and resets attempt counter.
- [ ] **Global PIN Toggle:** Turn `PIN Gate` OFF in `/admin` -> scanning `/T2` joins the shared table session directly without PIN screen.
- [ ] **Shared Multi-Phone Sync:** Open `/hearth-and-pour/T1` in two browsers/phones -> add an item on Phone A -> appears in Phone B's board; place Order #1 -> both see live status progress (`Received → Preparing → Ready → Served`); place Order #2 -> running total accumulates cleanly.
- [ ] **3D Interactive Menu:** Open a pizza or coffee -> drag to orbit, pinch to zoom, toggle add-ons (`Extra Cheese`, `Capsicum`, `Whipped Cream`, `Caramel Drizzle`, `Latte Art`) and watch live 3D topping animations + live price updates; verify `2.5D Lite` toggle and `prefers-reduced-motion`.
- [ ] **Daily Stock Toggle:** Toggle an item `Sold Out` in `/admin` -> customer card grays out with `Not available today` and server blocks cart/checkout additions.
- [ ] **Loyalty, Sheets & Invoice:** Settle a table for a mobile number across 5 visits -> 5th invoice displays *"Come again, your 6th visit gets a FREE coffee!"*; on 6th visit lookup shows `5/5` stamps & free coffee discount toggle; settling updates `Customers`, `Today's Sales`, `Monthly Sales`, `Overall Sales`, and `Top Items` in place without duplicate summary rows.
- [ ] **Session Invalidation:** After settling a table bill, previously open customer browsers see `"Table is settled"` and cannot place further orders until re-admitted.
