# THE BIG LEAGUE 2026 – NIAT X CDU Player Auction Platform

A full-stack, production-ready IPL-style virtual sports player auction & house formation platform built with **Next.js (App Router)**, **React**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, **Recharts**, and **Supabase** (PostgreSQL + Auth + Realtime + Storage).

---

## Features & Architecture

- **Six Official Houses**: Himadri, Agni, Prithvi, Vajra, Samudra, and Vayu — each with custom identity, colors, crest, House Dashboard, and Captain Login.
- **Role-Based Authentication & Access Control**:
  - **Admin**: Full control over student registration review, certificate verification, Category A/B/C & base price assignment, live auctioneer console, budgets, Junior House SOP allocation, 2-sport participation management, and Excel/PDF exports.
  - **House Captain**: Exclusive access to their assigned house dashboard, live bidding console, and house sport roster.
  - **Student**: Star Player registration with photo/certificate uploads and live status tracking (`PENDING → UNDER REVIEW → APPROVED / REJECTED`).
  - **Public Visitor**: Landing page, About SOP, Six Houses overview, Live Auction viewer, Auditorium Projector display, Auction Results, and Leaderboard.
- **Atomic Real-Time Auction Engine**:
  - Server-side transactional validation (`place_bid_atomic` / `close_bidding_atomic` PostgreSQL RPCs with `FOR UPDATE` locks in Supabase mode; serialized mutex queue in Local Development mode).
  - Prevents bidding beyond remaining purse, duplicate purchases, invalid bid increments, self-outbidding, simultaneous race conflicts, and exceeding max house squad size.
  - Live countdown timer resets on every valid bid, with Pause/Resume and Hammer SOLD/UNSOLD controls.
- **Junior House Allocation Engine (SOP)**:
  - Auctioned Junior Star Players join winning houses.
  - Unsold Junior Star Players & general Juniors are distributed randomly and evenly across all 6 houses.
  - Existing Senior students & Senior Star Players retain/return to their original houses post-auction.
  - Full immutable audit ledger (`house_allocations`).
- **2-Sport Participation Rule**:
  - Enforced via PostgreSQL trigger (`enforce_two_sport_limit`) and server validation during sports participation management (students may register multiple sports, while house representation is capped at 2 distinct sports).
- **Excel (`.xlsx`) & PDF (`.pdf`) Exports**:
  - All 9 official reports downloadable by Admin via `/api/reports/export`.

---

## Quick Start (Local Development)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy environment template:
   ```bash
   cp .env.example .env.local
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000).

> **Note**: When Supabase environment variables are left blank in `.env.local`, the platform automatically operates in **Local Development Mode** with a server-side persistent store (`.local-data/db.json`), HMAC-SHA256 HTTP-only session cookies, and Server-Sent Events (`/api/auction/stream`) for real-time cross-window sync — allowing immediate end-to-end testing of all 6 houses, captains, admin controls, and projector mode.

---

## Development Seed Credentials

All seeded local development accounts share the password `BigLeague@2026`:

- **Admin**: `admin@niatcdu.edu`
- **Himadri Captain**: `captain.himadri@niatcdu.edu`
- **Agni Captain**: `captain.agni@niatcdu.edu`
- **Prithvi Captain**: `captain.prithvi@niatcdu.edu`
- **Vajra Captain**: `captain.vajra@niatcdu.edu`
- **Samudra Captain**: `captain.samudra@niatcdu.edu`
- **Vayu Captain**: `captain.vayu@niatcdu.edu`
- **Sample Approved Student**: `aarav.iyer.001@student.niatcdu.edu`

---

## Pages Implemented

1. `/` — Landing Page
2. `/about` — About the Event & SOP
3. `/houses` & `/houses/[slug]` — Six Houses & Individual House Dashboards
4. `/register` — Student Star Player Registration
5. `/login/student` — Student Login
6. `/student/dashboard` — Student Status & Results Dashboard
7. `/login/captain` — House Captain Login
8. `/captain/dashboard` — House Captain Dashboard
9. `/login/admin` — Admin Login
10. `/admin` — Centralized Admin Control Center
11. `/admin/players` — Player Management & Verification
12. `/auction` — Live Auction Stage
13. `/projector` — Auditorium Projector Display
14. `/results` — Auction Results & Directory
15. `/leaderboard` — Leaderboard & Spending Analytics
16. `/contact` — Contact & Help Center

---

## Verification Commands

```bash
npm run typecheck
npm test
npm run build
```

See [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) for configuring Supabase PostgreSQL, RLS, Realtime, Storage, and Vercel deployment.
# Sports-club-auction
# Sports-club-auction
