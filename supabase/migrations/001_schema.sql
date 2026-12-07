-- ============================================================================
-- THE BIG LEAGUE 2026 - NIAT X CDU PLAYER AUCTION PLATFORM
-- Migration 001: Core Relational Schema
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. SIX HOUSES
CREATE TABLE IF NOT EXISTS public.houses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL UNIQUE,
  tagline TEXT NOT NULL,
  primary_color TEXT NOT NULL,
  secondary_color TEXT NOT NULL,
  emblem TEXT NOT NULL,
  captain_name TEXT NOT NULL,
  captain_email TEXT NOT NULL,
  initial_purse BIGINT NOT NULL DEFAULT 10000000 CHECK (initial_purse >= 0),
  remaining_purse BIGINT NOT NULL DEFAULT 10000000 CHECK (remaining_purse >= 0),
  total_spent BIGINT NOT NULL DEFAULT 0 CHECK (total_spent >= 0),
  players_acquired INTEGER NOT NULL DEFAULT 0 CHECK (players_acquired >= 0),
  max_players INTEGER NOT NULL DEFAULT 15 CHECK (max_players > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. USER PROFILES (RBAC)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('ADMIN', 'HOUSE_CAPTAIN', 'STUDENT')),
  house_id UUID REFERENCES public.houses(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. PLAYERS & STUDENTS
CREATE TABLE IF NOT EXISTS public.players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  student_id TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  semester INTEGER NOT NULL CHECK (semester BETWEEN 1 AND 8),
  classification TEXT NOT NULL CHECK (classification IN ('SENIOR', 'JUNIOR')),
  is_star_player BOOLEAN NOT NULL DEFAULT TRUE,
  original_house_id UUID REFERENCES public.houses(id) ON DELETE SET NULL,
  photo_url TEXT,
  primary_sport TEXT NOT NULL,
  secondary_sport TEXT,
  playing_position TEXT NOT NULL,
  years_experience NUMERIC(4,1) NOT NULL DEFAULT 1.0 CHECK (years_experience >= 0),
  previous_tournaments TEXT,
  achievements TEXT,
  certificates JSONB NOT NULL DEFAULT '[]'::jsonb,
  certificates_verified BOOLEAN NOT NULL DEFAULT FALSE,
  preferred_category TEXT NOT NULL DEFAULT 'B' CHECK (preferred_category IN ('A', 'B', 'C')),
  assigned_category TEXT CHECK (assigned_category IN ('A', 'B', 'C')),
  base_price BIGINT NOT NULL DEFAULT 150000 CHECK (base_price >= 0),
  registration_status TEXT NOT NULL DEFAULT 'PENDING'
    CHECK (registration_status IN ('PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED')),
  review_notes TEXT,
  auction_status TEXT NOT NULL DEFAULT 'NOT_ELIGIBLE'
    CHECK (auction_status IN ('NOT_ELIGIBLE', 'IN_POOL', 'ON_BLOCK', 'SOLD', 'UNSOLD')),
  sold_house_id UUID REFERENCES public.houses(id) ON DELETE SET NULL,
  sold_price BIGINT CHECK (sold_price IS NULL OR sold_price >= 0),
  sold_at TIMESTAMPTZ,
  assigned_house_id UUID REFERENCES public.houses(id) ON DELETE SET NULL,
  allocation_type TEXT CHECK (allocation_type IN (
    'AUCTION_WIN',
    'SENIOR_RETAINED',
    'SENIOR_RETURNED',
    'JUNIOR_BALANCED_RANDOM',
    'MANUAL_ADMIN'
  )),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_players_registration_status ON public.players(registration_status);
CREATE INDEX IF NOT EXISTS idx_players_auction_status ON public.players(auction_status);
CREATE INDEX IF NOT EXISTS idx_players_classification ON public.players(classification);
CREATE INDEX IF NOT EXISTS idx_players_sold_house ON public.players(sold_house_id);
CREATE INDEX IF NOT EXISTS idx_players_assigned_house ON public.players(assigned_house_id);

-- 4. AUCTION SETTINGS (Singleton row id = 1)
CREATE TABLE IF NOT EXISTS public.auction_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  initial_budget BIGINT NOT NULL DEFAULT 10000000 CHECK (initial_budget > 0),
  base_price_a BIGINT NOT NULL DEFAULT 500000 CHECK (base_price_a > 0),
  base_price_b BIGINT NOT NULL DEFAULT 300000 CHECK (base_price_b > 0),
  base_price_c BIGINT NOT NULL DEFAULT 150000 CHECK (base_price_c > 0),
  bid_increment BIGINT NOT NULL DEFAULT 50000 CHECK (bid_increment > 0),
  max_players_per_house INTEGER NOT NULL DEFAULT 15 CHECK (max_players_per_house > 0),
  countdown_duration INTEGER NOT NULL DEFAULT 30 CHECK (countdown_duration BETWEEN 5 AND 180),
  auto_close_on_timer BOOLEAN NOT NULL DEFAULT FALSE,
  event_title TEXT NOT NULL DEFAULT 'THE BIG LEAGUE 2026',
  event_subtitle TEXT NOT NULL DEFAULT 'NIAT X CDU – HOUSE FORMATION & STAR PLAYER AUCTION',
  event_date TEXT NOT NULL DEFAULT 'March 28, 2026',
  event_venue TEXT NOT NULL DEFAULT 'NIAT X CDU Main Auditorium',
  announcement_banner TEXT NOT NULL DEFAULT 'Player Registrations Open • Live Auction Broadcast Ready',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. LIVE AUCTION STATE (Singleton row id = 1)
CREATE TABLE IF NOT EXISTS public.auction_state (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  status TEXT NOT NULL DEFAULT 'IDLE'
    CHECK (status IN ('IDLE', 'READY', 'LIVE', 'PAUSED', 'SOLD', 'UNSOLD', 'COMPLETED')),
  current_player_id UUID REFERENCES public.players(id) ON DELETE SET NULL,
  current_bid BIGINT NOT NULL DEFAULT 0 CHECK (current_bid >= 0),
  highest_house_id UUID REFERENCES public.houses(id) ON DELETE SET NULL,
  timer_ends_at TIMESTAMPTZ,
  paused_remaining_seconds INTEGER,
  round_number INTEGER NOT NULL DEFAULT 1,
  last_event_message TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. BIDS HISTORY
CREATE TABLE IF NOT EXISTS public.bids (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  house_id UUID NOT NULL REFERENCES public.houses(id) ON DELETE CASCADE,
  captain_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  amount BIGINT NOT NULL CHECK (amount > 0),
  is_winning_bid BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bids_player_id ON public.bids(player_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bids_house_id ON public.bids(house_id, created_at DESC);

-- 7. AUDITABLE HOUSE ALLOCATIONS
CREATE TABLE IF NOT EXISTS public.house_allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  house_id UUID NOT NULL REFERENCES public.houses(id) ON DELETE CASCADE,
  allocation_type TEXT NOT NULL,
  reason TEXT NOT NULL,
  allocated_by TEXT NOT NULL,
  batch_id UUID NOT NULL DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. SPORT PARTICIPATIONS (Enforces max 2 sports per student)
CREATE TABLE IF NOT EXISTS public.sport_participations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  house_id UUID NOT NULL REFERENCES public.houses(id) ON DELETE CASCADE,
  sport TEXT NOT NULL,
  role_in_team TEXT NOT NULL DEFAULT 'Player',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (player_id, sport)
);

-- Trigger function to enforce max 2 distinct sports per student
CREATE OR REPLACE FUNCTION public.enforce_two_sport_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  sport_count INTEGER;
  student_house UUID;
BEGIN
  SELECT assigned_house_id INTO student_house FROM public.players WHERE id = NEW.player_id;
  IF student_house IS NULL THEN
    RAISE EXCEPTION 'Student must belong to an official house before participating in a sport';
  END IF;
  IF student_house <> NEW.house_id THEN
    RAISE EXCEPTION 'Student can only represent their assigned official house';
  END IF;

  SELECT COUNT(DISTINCT sport) INTO sport_count
  FROM public.sport_participations
  WHERE player_id = NEW.player_id;

  IF sport_count >= 2 THEN
    RAISE EXCEPTION 'Participation Rule Violation: A student cannot represent their house in more than 2 different sports';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_two_sport_limit ON public.sport_participations;
CREATE TRIGGER trg_enforce_two_sport_limit
BEFORE INSERT ON public.sport_participations
FOR EACH ROW
EXECUTE FUNCTION public.enforce_two_sport_limit();

-- Enable Realtime on live auction tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.auction_state;
ALTER PUBLICATION supabase_realtime ADD TABLE public.bids;
ALTER PUBLICATION supabase_realtime ADD TABLE public.houses;
ALTER PUBLICATION supabase_realtime ADD TABLE public.players;
