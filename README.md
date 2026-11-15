# 🧑‍💼 FreshBasket — Grocery Admin Panel

The management dashboard for the FreshBasket grocery store: orders, products, categories, coupons, customers, reviews, messages and store settings, behind an admin-only sign-in.

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres_%2B_Auth-3FCF8E?logo=supabase&logoColor=white)

This is the back-office half of FreshBasket. Customers shop on a separate app, the [FreshBasket Storefront](https://github.com/imamhossenbu/grocery-store), which shares the same Supabase project.

## Table of contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [How it works](#how-it-works)
- [Getting started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [1. Install](#1-install)
  - [2. Environment variables](#2-environment-variables)
  - [3. Create the database](#3-create-the-database)
  - [4. Create the first admin](#4-create-the-first-admin)
  - [5. Run](#5-run)
- [Scripts](#scripts)
- [Admin access](#admin-access)
  - [Who counts as an admin](#who-counts-as-an-admin)
  - [How it is enforced](#how-it-is-enforced)
  - [Managing the team](#managing-the-team)
- [Pages](#pages)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [API](#api)
  - [POST /api/store](#post-apistore)
  - [Other endpoints](#other-endpoints)
  - [Errors](#errors)
- [Storefront cache refresh](#storefront-cache-refresh)
- [Image uploads](#image-uploads)
- [Project structure](#project-structure)
- [Good to know](#good-to-know)
- [Related repository](#related-repository)

## Features

**Sales**

- Overview dashboard with KPIs and charts
- Orders: filters, bulk status changes, CSV export, and a detail page with status history
- Order pipeline: Pending → Confirmed → Packed → Out for delivery → Delivered, or Cancelled (stock is put back)
- Online payment status, with a **Needs refund** flag and a "mark refunded" action
- Customers list and customer profiles

**Catalog**

- Products: create, edit, activate, feature, quick stock update, and bulk actions (delete, activate, move category)
- Categories as a two-level tree with drag-and-drop ordering
- Coupons: percentage or fixed-amount discounts
- Image upload to Cloudinary, with a fallback to Supabase Storage

**Engagement**

- Review moderation (approve, hide, delete)
- Contact message inbox with read and unread state
- Newsletter subscribers with CSV export

**Settings and shell**

- Delivery charges for Dhaka and for other districts, applied to the storefront at once
- Team management: add admins and change roles from the panel
- Profile page: display name, photo and password change
- Command palette (`⌘K` / `Ctrl K`) that searches orders, products and customers
- Notification bell and sidebar badges for pending orders and low stock, refreshed every 30 seconds
- Collapsible sidebar, keyboard shortcuts and loading skeletons on every page

## Tech stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router, Cache Components), React 19 |
| Language | TypeScript 5 |
| Styling | Tailwind CSS 4, Radix UI primitives, `motion`, `lucide-react` |
| Forms and validation | `react-hook-form`, `zod` |
| Tables and charts | TanStack Table, Recharts |
| Other UI | `cmdk`, `@dnd-kit`, `react-day-picker`, `react-dropzone`, `sonner` |
| Database and auth | Supabase (Postgres with Row Level Security, Supabase Auth) |
| Images | Cloudinary, Supabase Storage fallback |

## How it works

- **One database, two apps.** The admin panel and the storefront use the same Supabase project. The schema is in [`supabase/schema.sql`](supabase/schema.sql); the same file lives in the storefront repository and the two copies must stay identical.
- **The secret key never reaches the browser.** Row Level Security is on for every table. The panel reads and writes on the server with `SUPABASE_SECRET_KEY`, through server components and its own API routes.
- **Each action changes only the row it concerns.** Order status changes go through the `set_order_status` SQL function, which records the status history and puts stock back when an order is cancelled.
- **Reads are cached briefly.** Admin pages use short stale-while-revalidate caching, and every write clears it, so a change made in the panel shows on the next render.
- **The storefront is told about changes.** After a write, the panel calls the storefront's revalidate endpoint so shoppers see new prices, stock and settings immediately.

## Getting started

### Prerequisites

- Node.js 20.9 or newer, and npm
- A [Supabase](https://supabase.com) project, shared with the storefront
- Optional: a Cloudinary account for product images

### 1. Install

```bash
git clone https://github.com/imamhossenbu/grocery-admin-panel.git
cd grocery-admin-panel
npm install
```

### 2. Environment variables

```bash
cp .env.example .env.local
```

`.env.local` is git-ignored. Never commit real keys.

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Public key, used for the admin sign-in |
| `SUPABASE_SECRET_KEY` | Yes | **Server only.** Bypasses Row Level Security. Never prefix it with `NEXT_PUBLIC_` |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` | No | Unsigned upload preset for product images |
| `STOREFRONT_URL` | Recommended | Storefront origin, for example `http://localhost:3000` |
| `REVALIDATE_SECRET` | Recommended | Must match `REVALIDATE_SECRET` in the storefront. Generate with `openssl rand -hex 32` |

Find the Supabase values in **Supabase Dashboard → Project Settings → API**.

### 3. Create the database

Open **Supabase Dashboard → SQL Editor**, paste the whole of [`supabase/schema.sql`](supabase/schema.sql) and run it. It is safe to re-run. Skip this step if you already ran it for the storefront.

Until the schema exists, the panel shows a "Database is not set up yet" notice instead of data. To fill an empty database with sample data, run `npm run db:seed-demo` in the storefront repository.

### 4. Create the first admin

```bash
npm run admin:create -- you@example.com
```

- If the user does not exist yet, it is created with the email already confirmed and a strong random password that is **printed once**. Store it in a password manager.
- To choose the password yourself: `npm run admin:create -- you@example.com --password 'your-long-password'` (8 to 72 characters).
- If the user already exists, for example a storefront account, it is promoted to admin. Its password is left as it is.
- Remove admin access with `npm run admin:create -- --revoke you@example.com`.
- `npm run admin:create -- --help` shows the usage.

The script reads `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SECRET_KEY` from `.env.local` and never prints the secret key.

### 5. Run

```bash
npm run dev                  # http://localhost:3001
npm run build && npm start   # production build, also on port 3001
```

Sign in with the admin account from step 4. The storefront uses port 3000.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server on port 3001 |
| `npm run build` | Production build |
| `npm start` | Serve the production build on port 3001 |
| `npm run lint` | Run ESLint |
| `npm run admin:create -- <email>` | Create, promote or revoke an admin |

## Admin access

### Who counts as an admin

Every page and API route requires an admin sign-in (email and password, Supabase Auth).

Storefront customers sign in to the same Supabase project, so being signed in is not enough. An admin is a user whose **`app_metadata.role` is `"admin"`**. `app_metadata` can only be changed with the secret key, so customers cannot give themselves the role. A non-admin who signs in at `/login` is signed out again and sees "This account does not have admin access".

The panel keeps its session in its own cookie (`fb-admin-auth`), separate from the storefront's customer session.

### How it is enforced

- [`src/proxy.ts`](src/proxy.ts) runs before every request. It refreshes the session cookies and checks the role from the verified token claims. Signed-out visitors and non-admins are redirected to `/login?next=…`; `/api/*` answers `401` (not signed in) or `403` (signed in, not an admin) as JSON.
- The API routes check again with `requireAdmin()` ([`src/lib/auth.ts`](src/lib/auth.ts)), which asks Supabase Auth for the current user. A revoked role therefore blocks every data change immediately.
- Page views verify the session token locally, so a removed admin may still *see* pages until the token expires (up to one hour), but can change nothing.

### Managing the team

Add admins and change roles under **Settings → Team**, or promote a customer from their profile page.

- Adding an email that already has an account promotes it. Otherwise a confirmed account is created with a one-time temporary password to hand over.
- An admin cannot remove their own access.
- The last admin can never be removed.

You can also set the role by hand in **Supabase Dashboard → SQL Editor**:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'
where email = 'you@example.com';
```

## Pages

| Route | Page |
| --- | --- |
| `/` | Overview: KPIs and charts |
| `/orders`, `/orders/[id]` | Orders list and order detail |
| `/customers`, `/customers/[id]` | Customers list and customer profile |
| `/products`, `/products/new`, `/products/[id]` | Products list, new product and edit product |
| `/categories` | Category tree |
| `/coupons` | Coupons |
| `/reviews` | Review moderation |
| `/messages` | Contact message inbox |
| `/newsletter` | Newsletter subscribers |
| `/profile` | Your display name, photo and password |
| `/settings`, `/settings/delivery`, `/settings/team` | Store settings, delivery charges and team |
| `/login` | Admin sign-in |

## Keyboard shortcuts

| Keys | Action |
| --- | --- |
| `⌘K` / `Ctrl K` | Open the command palette |
| `/` | Focus the search box on the current page |
| `[` | Collapse or expand the sidebar |
| `?` | Show the shortcut list |
| `Esc` | Close dialogs, menus and pickers |
| `g` then `d` | Overview |
| `g` then `o` | Orders |
| `g` then `u` | Customers |
| `g` then `p` | Products |
| `g` then `c` | Categories |
| `g` then `k` | Coupons |
| `g` then `r` | Reviews |
| `g` then `m` | Messages |
| `g` then `n` | Newsletter |
| `g` then `a` | Profile |
| `g` then `s` | Settings |

## API

Every endpoint requires an admin session cookie.

### POST /api/store

Takes `{ action, payload }` and returns `{ success: true, result }`. Pages re-read their data through server components.

| Area | Actions |
| --- | --- |
| Products | `SAVE_PRODUCT`, `DELETE_PRODUCT`, `TOGGLE_PRODUCT_ACTIVE`, `TOGGLE_PRODUCT_FEATURED`, `QUICK_STOCK_UPDATE`, `BULK_DELETE_PRODUCTS`, `BULK_SET_PRODUCTS_ACTIVE`, `BULK_SET_PRODUCTS_CATEGORY` |
| Categories | `SAVE_CATEGORY`, `DELETE_CATEGORY`, `REORDER_CATEGORIES` |
| Orders | `UPDATE_ORDER_STATUS`, `BULK_UPDATE_ORDER_STATUS`, `MARK_ORDER_REFUNDED`, `DELETE_ORDER` |
| Coupons | `SAVE_COUPON`, `DELETE_COUPON` |
| Reviews | `SET_REVIEW_APPROVED`, `DELETE_REVIEW` |
| Messages | `SET_MESSAGE_READ` |
| Settings | `SAVE_DELIVERY_SETTINGS`, `REVALIDATE_STOREFRONT` |
| Team | `ADD_ADMIN`, `SET_ADMIN_ROLE` |

### Other endpoints

| Endpoint | Purpose |
| --- | --- |
| `POST /api/upload` | Upload an image (see [Image uploads](#image-uploads)) |
| `GET /api/admin/pulse` | Counts for the sidebar badges and notification bell |
| `GET /api/admin/search?q=` | Command palette lookup: orders, products and customers |
| `GET /api/admin/orders/export` | CSV of every order matching the Orders page filters |
| `GET /api/admin/newsletter/export` | CSV of newsletter subscribers |

### Errors

Errors come back as `{ error: "CODE", message: "text shown to the admin" }`.

| Status | Meaning |
| --- | --- |
| `400` | Invalid input (`VALIDATION_ERROR`) |
| `401` | Not signed in (`UNAUTHENTICATED`) |
| `403` | Signed in, but not an admin (`FORBIDDEN`) |
| `404` | The row no longer exists |
| `409` | Conflict, for example deleting a category that still has products |
| `502` | Supabase Auth could not complete a team change |
| `503` | Database not set up or unreachable |

The admin UI sends you to `/login` when it sees `401` or `403`.

## Storefront cache refresh

The storefront caches its catalog pages. After each change that shoppers can see, the panel calls the storefront's `POST /api/revalidate` with `Authorization: Bearer <REVALIDATE_SECRET>`, so the shop updates immediately. Delivery charges also send the `settings` tag, which expires at once.

- Set `STOREFRONT_URL` and `REVALIDATE_SECRET` to turn this on. Without them the storefront updates when its own cache lifetime ends.
- The call is best effort. A failure is logged and never shown as a failed save.
- **Settings** has a button to refresh the storefront cache by hand.

## Image uploads

`POST /api/upload` accepts JPEG, PNG, WebP, AVIF or GIF images up to 5 MB. The file type is checked from the file's contents, not its name.

1. The image is uploaded to Cloudinary with the unsigned upload preset.
2. If that fails, it falls back to Supabase Storage.

## Project structure

```text
grocery-admin-panel/
├── scripts/
│   └── create-admin.mjs         # create, promote or revoke an admin
├── supabase/
│   └── schema.sql               # tables, RLS policies, functions (same as the storefront)
└── src/
    ├── actions/                 # server actions: sign-in, profile
    ├── app/
    │   ├── (admin)/             # dashboard pages, one route per section
    │   ├── api/                 # store, upload, pulse, search, CSV exports
    │   └── login/
    ├── components/
    │   ├── shell/               # sidebar, top bar, command palette, notifications
    │   ├── ui/                  # UI kit: tables, dialogs, selects, date picker, …
    │   ├── skeletons/           # loading states
    │   └── …                    # one folder per section (orders, products, …)
    ├── lib/
    │   ├── admin-queries.ts     # database reads
    │   ├── cached-queries.ts    # cached versions of those reads
    │   ├── supabase-db.ts       # database writes
    │   ├── store-validation.ts  # payload validation for /api/store
    │   ├── auth.ts              # requireAdmin and page guards
    │   ├── team.ts              # admin team management
    │   └── revalidate-*.ts      # admin and storefront cache refresh
    ├── proxy.ts                 # session refresh and admin gate
    └── types/
```

## Good to know

- A product id is also its storefront URL (`/product/<id>`). New products get a slug of their name (`Fresh Mango` → `fresh-mango`, then `fresh-mango-2` if taken). The id of an existing product never changes.
- A category cannot be deleted while products still belong to it.
- Deleting an order does not put its stock back. To return stock, set the order to `Cancelled` instead.
- A paid online order that was cancelled is flagged **Needs refund**. Refund it in the SSLCommerz merchant panel, then mark it refunded.
- Orders placed on the storefront appear in the lists after the short cache window. The notification bell is not cached, so new-order alerts stay live.

## Related repository

- [grocery-store](https://github.com/imamhossenbu/grocery-store): the customer-facing storefront, with the demo data script and the payment setup guide.
