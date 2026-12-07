-- ============================================================================
-- THE BIG LEAGUE 2026 - NIAT X CDU PLAYER AUCTION PLATFORM
-- Migration 002: Row Level Security (RLS) & Transactional Auction RPCs
-- ============================================================================

-- Helper functions for RLS
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.current_user_house_id()
RETURNS UUID
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT house_id FROM public.profiles WHERE id = auth.uid();
$$;

-- Enable RLS on all tables
ALTER TABLE public.houses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auction_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auction_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bids ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.house_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sport_participations ENABLE ROW LEVEL SECURITY;

-- HOUSES: Publicly readable, Admin writable
CREATE POLICY "houses_public_read" ON public.houses
  FOR SELECT USING (true);

CREATE POLICY "houses_admin_all" ON public.houses
  FOR ALL USING (public.current_user_role() = 'ADMIN')
  WITH CHECK (public.current_user_role() = 'ADMIN');

-- PROFILES: Own profile readable, Admin manages all
CREATE POLICY "profiles_self_read" ON public.profiles
  FOR SELECT USING (id = auth.uid() OR public.current_user_role() = 'ADMIN');

CREATE POLICY "profiles_admin_all" ON public.profiles
  FOR ALL USING (public.current_user_role() = 'ADMIN')
  WITH CHECK (public.current_user_role() = 'ADMIN');

-- PLAYERS:
-- 1) Public visitors & captains can read APPROVED players only (sensitive private emails masked via view/API)
-- 2) Students can read & insert their own registration
-- 3) Admin has full read/write
CREATE POLICY "players_public_approved_read" ON public.players
  FOR SELECT USING (
    registration_status = 'APPROVED'
    OR user_id = auth.uid()
    OR public.current_user_role() = 'ADMIN'
  );

CREATE POLICY "players_student_insert" ON public.players
  FOR INSERT WITH CHECK (
    auth.uid() IS NOT NULL AND (user_id = auth.uid() OR public.current_user_role() = 'ADMIN')
  );

CREATE POLICY "players_admin_update" ON public.players
  FOR UPDATE USING (public.current_user_role() = 'ADMIN')
  WITH CHECK (public.current_user_role() = 'ADMIN');

CREATE POLICY "players_admin_delete" ON public.players
  FOR DELETE USING (public.current_user_role() = 'ADMIN');

-- AUCTION SETTINGS: Readable by all, Admin writable
CREATE POLICY "settings_public_read" ON public.auction_settings
  FOR SELECT USING (true);

CREATE POLICY "settings_admin_all" ON public.auction_settings
  FOR ALL USING (public.current_user_role() = 'ADMIN')
  WITH CHECK (public.current_user_role() = 'ADMIN');

-- AUCTION STATE: Readable by all (live broadcast & projector), Admin writable
CREATE POLICY "auction_state_public_read" ON public.auction_state
  FOR SELECT USING (true);

CREATE POLICY "auction_state_admin_all" ON public.auction_state
  FOR ALL USING (public.current_user_role() = 'ADMIN')
  WITH CHECK (public.current_user_role() = 'ADMIN');

-- BIDS: Readable by all, inserts only via atomic RPC
CREATE POLICY "bids_public_read" ON public.bids
  FOR SELECT USING (true);

-- HOUSE ALLOCATIONS: Readable by authenticated & public results, Admin writable
CREATE POLICY "allocations_public_read" ON public.house_allocations
  FOR SELECT USING (true);

CREATE POLICY "allocations_admin_all" ON public.house_allocations
  FOR ALL USING (public.current_user_role() = 'ADMIN')
  WITH CHECK (public.current_user_role() = 'ADMIN');

-- SPORT PARTICIPATIONS: Readable by all, Admin or Captain for own house can manage
CREATE POLICY "participations_public_read" ON public.sport_participations
  FOR SELECT USING (true);

CREATE POLICY "participations_admin_or_captain" ON public.sport_participations
  FOR ALL USING (
    public.current_user_role() = 'ADMIN'
    OR (public.current_user_role() = 'HOUSE_CAPTAIN' AND house_id = public.current_user_house_id())
  )
  WITH CHECK (
    public.current_user_role() = 'ADMIN'
    OR (public.current_user_role() = 'HOUSE_CAPTAIN' AND house_id = public.current_user_house_id())
  );

-- ============================================================================
-- ATOMIC SERVER-SIDE BIDDING RPC (SERIALIZED WITH ROW LOCKS)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.place_bid_atomic(
  p_house_id UUID,
  p_amount BIGINT,
  p_captain_user_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_state public.auction_state%ROWTYPE;
  v_settings public.auction_settings%ROWTYPE;
  v_player public.players%ROWTYPE;
  v_house public.houses%ROWTYPE;
  v_min_required BIGINT;
  v_new_timer TIMESTAMPTZ;
  v_bid_id UUID;
BEGIN
  -- Lock singleton auction state first to serialize all concurrent bids
  SELECT * INTO v_state FROM public.auction_state WHERE id = 1 FOR UPDATE;
  IF NOT FOUND OR v_state.status <> 'LIVE' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Auction is not currently LIVE');
  END IF;

  IF v_state.current_player_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'No player is currently on the block');
  END IF;

  IF v_state.timer_ends_at IS NOT NULL AND NOW() > v_state.timer_ends_at THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Countdown timer has expired. Waiting for auctioneer decision.');
  END IF;

  -- Load settings
  SELECT * INTO v_settings FROM public.auction_settings WHERE id = 1;

  -- Lock current player
  SELECT * INTO v_player FROM public.players WHERE id = v_state.current_player_id FOR UPDATE;
  IF NOT FOUND OR v_player.registration_status <> 'APPROVED' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Player is not approved for auction');
  END IF;

  IF v_player.auction_status = 'SOLD' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Player has already been SOLD');
  END IF;

  -- Lock bidding house
  SELECT * INTO v_house FROM public.houses WHERE id = p_house_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Invalid house');
  END IF;

  -- Prevent self-outbidding
  IF v_state.highest_house_id = p_house_id THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Your house already holds the highest bid');
  END IF;

  -- Check max players limit
  IF v_house.players_acquired >= LEAST(v_house.max_players, v_settings.max_players_per_house) THEN
    RETURN jsonb_build_object('ok', false, 'error', v_house.name || ' has reached the maximum squad size limit');
  END IF;

  -- Determine minimum valid bid
  IF v_state.highest_house_id IS NULL THEN
    v_min_required := v_player.base_price;
  ELSE
    v_min_required := v_state.current_bid + v_settings.bid_increment;
  END IF;

  IF p_amount < v_min_required THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'Invalid bid increment. Minimum valid bid is ' || v_min_required
    );
  END IF;

  IF v_state.highest_house_id IS NOT NULL AND (p_amount - v_state.current_bid) % v_settings.bid_increment <> 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Bid must follow configured increment step of ' || v_settings.bid_increment);
  END IF;

  -- Prevent bidding beyond remaining purse
  IF p_amount > v_house.remaining_purse THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'Insufficient purse. Remaining budget for ' || v_house.name || ' is ' || v_house.remaining_purse
    );
  END IF;

  -- Record bid
  INSERT INTO public.bids (player_id, house_id, captain_user_id, amount, is_winning_bid)
  VALUES (v_player.id, p_house_id, p_captain_user_id, p_amount, false)
  RETURNING id INTO v_bid_id;

  -- Reset timer on valid bid
  v_new_timer := NOW() + make_interval(secs => v_settings.countdown_duration);

  UPDATE public.auction_state
  SET current_bid = p_amount,
      highest_house_id = p_house_id,
      timer_ends_at = v_new_timer,
      last_event_message = v_house.name || ' bid ' || p_amount || ' PTS for ' || v_player.full_name,
      updated_at = NOW()
  WHERE id = 1;

  RETURN jsonb_build_object(
    'ok', true,
    'bid_id', v_bid_id,
    'current_bid', p_amount,
    'highest_house_id', p_house_id,
    'timer_ends_at', v_new_timer
  );
END;
$$;

-- ============================================================================
-- ATOMIC CLOSE BIDDING / HAMMER RPC
-- ============================================================================
CREATE OR REPLACE FUNCTION public.close_bidding_atomic(p_admin_email TEXT DEFAULT 'admin')
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_state public.auction_state%ROWTYPE;
  v_player public.players%ROWTYPE;
  v_house public.houses%ROWTYPE;
BEGIN
  SELECT * INTO v_state FROM public.auction_state WHERE id = 1 FOR UPDATE;
  IF NOT FOUND OR v_state.current_player_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'No active player on the block');
  END IF;

  IF v_state.status NOT IN ('LIVE', 'PAUSED', 'READY') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Auction round is not open for closing');
  END IF;

  SELECT * INTO v_player FROM public.players WHERE id = v_state.current_player_id FOR UPDATE;
  IF v_player.auction_status = 'SOLD' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Player already finalized as SOLD');
  END IF;

  IF v_state.highest_house_id IS NOT NULL THEN
    SELECT * INTO v_house FROM public.houses WHERE id = v_state.highest_house_id FOR UPDATE;

    IF v_house.remaining_purse < v_state.current_bid THEN
      RETURN jsonb_build_object('ok', false, 'error', 'Winning house has insufficient purse');
    END IF;

    -- Deduct budget & update house counts atomically
    UPDATE public.houses
    SET remaining_purse = remaining_purse - v_state.current_bid,
        total_spent = total_spent + v_state.current_bid,
        players_acquired = players_acquired + 1
    WHERE id = v_house.id;

    -- Mark player SOLD
    UPDATE public.players
    SET auction_status = 'SOLD',
        sold_house_id = v_house.id,
        sold_price = v_state.current_bid,
        sold_at = NOW(),
        assigned_house_id = CASE
          WHEN classification = 'JUNIOR' THEN v_house.id
          ELSE assigned_house_id
        END,
        allocation_type = CASE
          WHEN classification = 'JUNIOR' THEN 'AUCTION_WIN'
          ELSE allocation_type
        END,
        updated_at = NOW()
    WHERE id = v_player.id;

    -- Mark winning bid
    UPDATE public.bids
    SET is_winning_bid = true
    WHERE id = (
      SELECT id FROM public.bids
      WHERE player_id = v_player.id AND house_id = v_house.id
      ORDER BY created_at DESC LIMIT 1
    );

    -- Log allocation if Junior
    IF v_player.classification = 'JUNIOR' THEN
      INSERT INTO public.house_allocations (player_id, house_id, allocation_type, reason, allocated_by)
      VALUES (v_player.id, v_house.id, 'AUCTION_WIN', 'Junior Star Player won in live auction', p_admin_email);
    END IF;

    UPDATE public.auction_state
    SET status = 'SOLD',
        timer_ends_at = NULL,
        paused_remaining_seconds = NULL,
        last_event_message = 'SOLD! ' || v_player.full_name || ' acquired by ' || v_house.name || ' for ' || v_state.current_bid || ' PTS',
        updated_at = NOW()
    WHERE id = 1;

    RETURN jsonb_build_object('ok', true, 'result', 'SOLD', 'house_id', v_house.id, 'price', v_state.current_bid);
  ELSE
    -- Mark UNSOLD
    UPDATE public.players
    SET auction_status = 'UNSOLD',
        updated_at = NOW()
    WHERE id = v_player.id;

    UPDATE public.auction_state
    SET status = 'UNSOLD',
        timer_ends_at = NULL,
        paused_remaining_seconds = NULL,
        last_event_message = 'UNSOLD: ' || v_player.full_name || ' received no bids',
        updated_at = NOW()
    WHERE id = 1;

    RETURN jsonb_build_object('ok', true, 'result', 'UNSOLD');
  END IF;
END;
$$;

-- Storage buckets setup (for Supabase Storage)
INSERT INTO storage.buckets (id, name, public)
VALUES ('player-photos', 'player-photos', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('player-certificates', 'player-certificates', false)
ON CONFLICT (id) DO NOTHING;
