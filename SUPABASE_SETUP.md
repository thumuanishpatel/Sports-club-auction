# Supabase & Vercel Production Setup Guide

## 1. Create Supabase Project

1. Sign in to [Supabase](https://supabase.com) and create a new project.
2. Open the **SQL Editor** in your Supabase Dashboard and execute the migration scripts in order:
   1. `supabase/migrations/001_schema.sql` — Tables, indexes, constraints, 2-sport trigger, and Realtime publication.
   2. `supabase/migrations/002_rls_and_rpcs.sql` — Row Level Security (RLS) policies, `place_bid_atomic` / `close_bidding_atomic` RPCs, and storage buckets (`player-photos`, `player-certificates`).
   3. `supabase/migrations/003_seed.sql` *(optional for staging/testing)* — Seeds the 6 houses, default auction settings, and 64 sample student records.

## 2. Provision Admin & House Captain Auth Users

In **Supabase Authentication → Users**:
1. Create your Admin user and the 6 House Captain users (`captain.himadri@niatcdu.edu`, etc.).
2. Insert matching rows into `public.profiles` linking each `auth.users.id` to their `role` (`'ADMIN'` or `'HOUSE_CAPTAIN'`) and `house_id` (for captains).

Example SQL:
```sql
INSERT INTO public.profiles (id, email, full_name, role, house_id)
VALUES (
  '<AUTH_USER_UUID>',
  'admin@niatcdu.edu',
  'Auction Commissioner',
  'ADMIN',
  NULL
);
```

## 3. Configure Storage Policies

In **Supabase Storage**:
- `player-photos` is public-read for displaying player cards on the auction stage and projector.
- `player-certificates` is private; server-side Admin routes use the `SUPABASE_SERVICE_ROLE_KEY` to access verification documents.

## 4. Environment Variables

Set these variables in `.env.local` (and in **Vercel → Project Settings → Environment Variables**):

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-secret-key
AUTH_SESSION_SECRET=replace-with-a-long-random-32-char-secret
```

> **Security**: Never prefix `SUPABASE_SERVICE_ROLE_KEY` or `AUTH_SESSION_SECRET` with `NEXT_PUBLIC_`. They are strictly server-only.

## 5. Deploy to Vercel

1. Push the repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com).
3. Add the environment variables above.
4. Deploy.
