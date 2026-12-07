import type {
  AuctionSettings,
  AuctionState,
  BidRecord,
  House,
  HouseAllocationRecord,
  Player,
  SportParticipation,
} from "@/types/auction";

/* eslint-disable @typescript-eslint/no-explicit-any */
export function mapHouseRow(r: any): House {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    tagline: r.tagline,
    primaryColor: r.primary_color,
    secondaryColor: r.secondary_color,
    emblem: r.emblem,
    captainName: r.captain_name,
    captainEmail: r.captain_email,
    initialPurse: Number(r.initial_purse),
    remainingPurse: Number(r.remaining_purse),
    totalSpent: Number(r.total_spent),
    playersAcquired: Number(r.players_acquired),
    maxPlayers: Number(r.max_players),
    createdAt: r.created_at,
  };
}

export function mapPlayerRow(r: any): Player {
  return {
    id: r.id,
    userId: r.user_id,
    fullName: r.full_name,
    studentId: r.student_id,
    email: r.email,
    semester: Number(r.semester),
    classification: r.classification,
    isStarPlayer: Boolean(r.is_star_player),
    originalHouseId: r.original_house_id,
    photoUrl: r.photo_url ?? "",
    primarySport: r.primary_sport,
    secondarySport: r.secondary_sport,
    playingPosition: r.playing_position,
    yearsExperience: Number(r.years_experience),
    previousTournaments: r.previous_tournaments ?? "",
    achievements: r.achievements ?? "",
    certificates: Array.isArray(r.certificates) ? r.certificates : [],
    certificatesVerified: Boolean(r.certificates_verified),
    preferredCategory: r.preferred_category,
    assignedCategory: r.assigned_category,
    basePrice: Number(r.base_price),
    registrationStatus: r.registration_status,
    reviewNotes: r.review_notes,
    auctionStatus: r.auction_status,
    soldHouseId: r.sold_house_id,
    soldPrice: r.sold_price !== null && r.sold_price !== undefined ? Number(r.sold_price) : null,
    soldAt: r.sold_at,
    assignedHouseId: r.assigned_house_id,
    allocationType: r.allocation_type,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export function mapSettingsRow(r: any): AuctionSettings {
  return {
    id: Number(r.id),
    initialBudget: Number(r.initial_budget),
    basePriceA: Number(r.base_price_a),
    basePriceB: Number(r.base_price_b),
    basePriceC: Number(r.base_price_c),
    bidIncrement: Number(r.bid_increment),
    maxPlayersPerHouse: Number(r.max_players_per_house),
    countdownDuration: Number(r.countdown_duration),
    autoCloseOnTimer: Boolean(r.auto_close_on_timer),
    eventTitle: r.event_title,
    eventSubtitle: r.event_subtitle,
    eventDate: r.event_date,
    eventVenue: r.event_venue,
    announcementBanner: r.announcement_banner,
    updatedAt: r.updated_at,
  };
}

export function mapAuctionStateRow(r: any): AuctionState {
  return {
    id: Number(r.id),
    status: r.status,
    currentPlayerId: r.current_player_id,
    currentBid: Number(r.current_bid),
    highestHouseId: r.highest_house_id,
    timerEndsAt: r.timer_ends_at,
    pausedRemainingSeconds:
      r.paused_remaining_seconds !== null && r.paused_remaining_seconds !== undefined
        ? Number(r.paused_remaining_seconds)
        : null,
    roundNumber: Number(r.round_number),
    lastEventMessage: r.last_event_message,
    updatedAt: r.updated_at,
  };
}

export function mapBidRow(r: any): BidRecord {
  return {
    id: r.id,
    playerId: r.player_id,
    houseId: r.house_id,
    captainUserId: r.captain_user_id,
    amount: Number(r.amount),
    isWinningBid: Boolean(r.is_winning_bid),
    createdAt: r.created_at,
  };
}

export function mapAllocationRow(r: any): HouseAllocationRecord {
  return {
    id: r.id,
    playerId: r.player_id,
    houseId: r.house_id,
    allocationType: r.allocation_type,
    reason: r.reason,
    allocatedBy: r.allocated_by,
    batchId: r.batch_id,
    createdAt: r.created_at,
  };
}

export function mapParticipationRow(r: any): SportParticipation {
  return {
    id: r.id,
    playerId: r.player_id,
    houseId: r.house_id,
    sport: r.sport,
    roleInTeam: r.role_in_team,
    createdAt: r.created_at,
  };
}
