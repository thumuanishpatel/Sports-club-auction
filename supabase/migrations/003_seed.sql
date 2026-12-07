-- ============================================================================
-- THE BIG LEAGUE 2026 - NIAT X CDU PLAYER AUCTION PLATFORM
-- Migration 003: Development Seed Data (6 Houses, Settings, 60 Sample Players)
-- ============================================================================

INSERT INTO public.auction_settings (
  id, initial_budget, base_price_a, base_price_b, base_price_c,
  bid_increment, max_players_per_house, countdown_duration, auto_close_on_timer,
  event_title, event_subtitle, event_date, event_venue, announcement_banner
) VALUES (
  1, 10000000, 500000, 300000, 150000,
  50000, 15, 30, false,
  'THE BIG LEAGUE 2026',
  'NIAT X CDU – HOUSE FORMATION & STAR PLAYER AUCTION',
  'March 28, 2026',
  'NIAT X CDU Main Auditorium',
  'LIVE EVENT READY • 6 Houses • 10M PTS Virtual Purse • Player Registrations Open'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.houses (
  id, slug, name, tagline, primary_color, secondary_color, emblem,
  captain_name, captain_email, initial_purse, remaining_purse, total_spent, players_acquired, max_players
) VALUES
  ('11111111-1111-4111-8111-111111111101', 'himadri', 'Himadri House', 'Unbreakable Peaks • Relentless Precision', '#38BDF8', '#0284C7', 'mountain', 'Aarav Sharma', 'captain.himadri@niatcdu.edu', 10000000, 10000000, 0, 0, 15),
  ('11111111-1111-4111-8111-111111111102', 'agni', 'Agni House', 'Ignite the Arena • Fearless Dominance', '#EF4444', '#F97316', 'flame', 'Rohan Verma', 'captain.agni@niatcdu.edu', 10000000, 10000000, 0, 0, 15),
  ('11111111-1111-4111-8111-111111111103', 'prithvi', 'Prithvi House', 'Rooted Strength • Tactical Supremacy', '#10B981', '#059669', 'shield', 'Ananya Reddy', 'captain.prithvi@niatcdu.edu', 10000000, 10000000, 0, 0, 15),
  ('11111111-1111-4111-8111-111111111104', 'vajra', 'Vajra House', 'Strike Like Thunder • Speed & Power', '#8B5CF6', '#6366F1', 'zap', 'Karthikeya Nair', 'captain.vajra@niatcdu.edu', 10000000, 10000000, 0, 0, 15),
  ('11111111-1111-4111-8111-111111111105', 'samudra', 'Samudra House', 'Deep Strategy • Unstoppable Tide', '#06B6D4', '#0EA5E9', 'waves', 'Meera Krishnan', 'captain.samudra@niatcdu.edu', 10000000, 10000000, 0, 0, 15),
  ('11111111-1111-4111-8111-111111111106', 'vayu', 'Vayu House', 'Swift as the Wind • Championship Spirit', '#F59E0B', '#FBBF24', 'wind', 'Vikramaditya Joshi', 'captain.vayu@niatcdu.edu', 10000000, 10000000, 0, 0, 15)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.auction_state (
  id, status, current_player_id, current_bid, highest_house_id, timer_ends_at, paused_remaining_seconds, round_number, last_event_message
) VALUES (
  1, 'IDLE', NULL, 0, NULL, NULL, NULL, 1, 'Auction Stage Initialized • Ready for Admin to select the first Star Player'
) ON CONFLICT (id) DO NOTHING;

-- Generate 64 realistic student/player records for development testing (zero fake auction results)
DO $$
DECLARE
  v_first TEXT[] := ARRAY['Aarav','Vivaan','Aditya','Vihaan','Arjun','Sai','Reyansh','Krishna','Ishaan','Shaurya','Atharv','Pranav','Kabir','Rishabh','Devansh','Nikhil','Siddharth','Yash','Harsh','Karan','Ananya','Diya','Saanvi','Aadhya','Kavya','Ira','Meera','Riya','Nandini','Tanvi','Shreya','Pooja'];
  v_last TEXT[] := ARRAY['Sharma','Reddy','Verma','Nair','Patel','Rao','Kulkarni','Iyer','Choudhary','Gupta','Menon','Joshi','Mishra','Desai','Bhat','Pillai'];
  v_sports TEXT[] := ARRAY['Cricket','Football','Basketball','Volleyball','Badminton','Table Tennis','Athletics','Kabaddi','Chess','Kho-Kho'];
  v_houses UUID[] := ARRAY[
    '11111111-1111-4111-8111-111111111101'::uuid,
    '11111111-1111-4111-8111-111111111102'::uuid,
    '11111111-1111-4111-8111-111111111103'::uuid,
    '11111111-1111-4111-8111-111111111104'::uuid,
    '11111111-1111-4111-8111-111111111105'::uuid,
    '11111111-1111-4111-8111-111111111106'::uuid
  ];
  i INTEGER;
  v_name TEXT;
  v_sid TEXT;
  v_email TEXT;
  v_reg_status TEXT;
  v_is_star BOOLEAN;
  v_class TEXT;
  v_cat TEXT;
  v_base BIGINT;
  v_orig_house UUID;
  v_auc_status TEXT;
BEGIN
  FOR i IN 1..64 LOOP
    v_name := v_first[((i - 1) % array_length(v_first, 1)) + 1] || ' ' || v_last[((i * 3) % array_length(v_last, 1)) + 1];
    v_sid := CASE WHEN i % 2 = 1 THEN 'NIAT26-' ELSE 'CDU26-' END || LPAD(i::text, 3, '0');
    v_email := LOWER(REPLACE(v_name, ' ', '.')) || '.' || LPAD(i::text, 3, '0') || '@student.niatcdu.edu';
    v_is_star := i <= 60;
    v_reg_status := CASE
      WHEN i <= 52 THEN 'APPROVED'
      WHEN i <= 55 THEN 'PENDING'
      WHEN i <= 58 THEN 'UNDER_REVIEW'
      WHEN i <= 60 THEN 'REJECTED'
      ELSE 'APPROVED'
    END;
    v_class := CASE WHEN (i - 1) % 3 = 0 AND i <= 56 THEN 'SENIOR' ELSE 'JUNIOR' END;
    v_orig_house := CASE WHEN v_class = 'SENIOR' THEN v_houses[((i - 1) % 6) + 1] ELSE NULL END;
    v_cat := CASE WHEN i <= 14 THEN 'A' WHEN i <= 36 THEN 'B' ELSE 'C' END;
    v_base := CASE WHEN v_cat = 'A' THEN 500000 WHEN v_cat = 'B' THEN 300000 ELSE 150000 END;
    v_auc_status := CASE WHEN v_reg_status = 'APPROVED' AND v_is_star THEN 'IN_POOL' ELSE 'NOT_ELIGIBLE' END;

    INSERT INTO public.players (
      full_name, student_id, email, semester, classification, is_star_player,
      original_house_id, primary_sport, secondary_sport, playing_position,
      years_experience, previous_tournaments, achievements, certificates_verified,
      preferred_category, assigned_category, base_price, registration_status,
      auction_status, assigned_house_id, allocation_type
    ) VALUES (
      v_name, v_sid, v_email,
      CASE WHEN v_class = 'SENIOR' THEN 5 + (i % 4) ELSE 1 + (i % 4) END,
      v_class, v_is_star, v_orig_house,
      v_sports[((i - 1) % 10) + 1],
      CASE WHEN i % 4 = 0 THEN NULL ELSE v_sports[((i + 2) % 10) + 1] END,
      'Specialist',
      1.5 + (i % 5) * 0.5,
      'Inter-University South Zone Championship 2025',
      'Gold Medalist • MVP of Tournament',
      (v_reg_status = 'APPROVED'),
      v_cat,
      CASE WHEN v_reg_status = 'APPROVED' AND v_is_star THEN v_cat ELSE NULL END,
      v_base,
      v_reg_status,
      v_auc_status,
      v_orig_house,
      CASE WHEN v_class = 'SENIOR' THEN 'SENIOR_RETAINED' ELSE NULL END
    ) ON CONFLICT (student_id) DO NOTHING;
  END LOOP;
END $$;
