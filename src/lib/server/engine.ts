import crypto from "node:crypto";
import { generatePlayerAvatarSvg } from "@/lib/constants";
import { hashPassword, verifyPassword } from "@/lib/seed-data";
import { readLocalDb, withLocalDbTransaction } from "@/lib/server/local-db";
import { publishRealtimeEvent } from "@/lib/server/realtime-bus";
import {
  mapAllocationRow,
  mapAuctionStateRow,
  mapBidRow,
  mapHouseRow,
  mapParticipationRow,
  mapPlayerRow,
  mapSettingsRow,
} from "@/lib/server/supabase-mapper";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";
import type {
  AllocationType,
  AuctionSettings,
  AuctionSnapshot,
  BidRecord,
  House,
  HouseAllocationRecord,
  Player,
  PlayerCategory,
  PublicPlayer,
  RegistrationStatus,
  SessionUser,
  SportParticipation,
} from "@/types/auction";

export function sanitizePublicPlayer(player: Player): PublicPlayer {
  const { email: _email, reviewNotes: _notes, ...rest } = player;
  return rest;
}

function getBasePriceForCategory(
  category: PlayerCategory,
  settings: AuctionSettings
): number {
  if (category === "A") return settings.basePriceA;
  if (category === "B") return settings.basePriceB;
  return settings.basePriceC;
}

// ============================================================================
// AUTHENTICATION (LOCAL + SUPABASE)
// ============================================================================
export async function authenticateLocalUser(
  email: string,
  password: string,
  expectedRole?: "ADMIN" | "HOUSE_CAPTAIN" | "STUDENT"
): Promise<{ ok: true; user: SessionUser } | { ok: false; error: string }> {
  const db = await readLocalDb();
  const normalized = email.trim().toLowerCase();
  const found = db.users.find((u) => u.email.toLowerCase() === normalized);
  if (!found || !found.passwordHash) {
    return { ok: false, error: "Invalid email or password" };
  }
  if (!verifyPassword(password, found.passwordHash)) {
    return { ok: false, error: "Invalid email or password" };
  }
  if (expectedRole && found.role !== expectedRole) {
    return {
      ok: false,
      error: `This portal is restricted to ${expectedRole.replace("_", " ")} accounts`,
    };
  }
  return {
    ok: true,
    user: {
      id: found.id,
      email: found.email,
      fullName: found.fullName,
      role: found.role,
      houseId: found.houseId,
      studentRecordId: found.studentRecordId ?? null,
    },
  };
}

// ============================================================================
// SNAPSHOT & READ QUERIES
// ============================================================================
export async function getAuctionSnapshot(): Promise<AuctionSnapshot> {
  if (isSupabaseAdminConfigured()) {
    const supabase = createSupabaseAdminClient()!;
    const [housesRes, settingsRes, stateRes, playersRes, bidsRes] = await Promise.all([
      supabase.from("houses").select("*").order("name"),
      supabase.from("auction_settings").select("*").eq("id", 1).single(),
      supabase.from("auction_state").select("*").eq("id", 1).single(),
      supabase.from("players").select("*"),
      supabase.from("bids").select("*").order("created_at", { ascending: false }).limit(20),
    ]);

    const houses = (housesRes.data ?? []).map(mapHouseRow);
    const settings = mapSettingsRow(settingsRes.data);
    const auctionState = mapAuctionStateRow(stateRes.data);
    const players = (playersRes.data ?? []).map(mapPlayerRow);
    const current = auctionState.currentPlayerId
      ? players.find((p) => p.id === auctionState.currentPlayerId) ?? null
      : null;

    return {
      houses,
      settings,
      auctionState,
      currentPlayer: current ? sanitizePublicPlayer(current) : null,
      recentBids: (bidsRes.data ?? []).map(mapBidRow),
      poolCount: players.filter((p) => p.auctionStatus === "IN_POOL").length,
      soldCount: players.filter((p) => p.auctionStatus === "SOLD").length,
      unsoldCount: players.filter((p) => p.auctionStatus === "UNSOLD").length,
      serverTime: new Date().toISOString(),
    };
  }

  const db = await readLocalDb();
  const current = db.auctionState.currentPlayerId
    ? db.players.find((p) => p.id === db.auctionState.currentPlayerId) ?? null
    : null;
  const recentBids = [...db.bids]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 20);

  return {
    houses: db.houses,
    settings: db.settings,
    auctionState: db.auctionState,
    currentPlayer: current ? sanitizePublicPlayer(current) : null,
    recentBids,
    poolCount: db.players.filter((p) => p.auctionStatus === "IN_POOL").length,
    soldCount: db.players.filter((p) => p.auctionStatus === "SOLD").length,
    unsoldCount: db.players.filter((p) => p.auctionStatus === "UNSOLD").length,
    serverTime: new Date().toISOString(),
  };
}

export async function getAllPublicData(): Promise<{
  houses: House[];
  players: PublicPlayer[];
  settings: AuctionSettings;
  auctionState: AuctionSnapshot["auctionState"];
  bids: BidRecord[];
  allocations: HouseAllocationRecord[];
  participations: SportParticipation[];
}> {
  if (isSupabaseAdminConfigured()) {
    const supabase = createSupabaseAdminClient()!;
    const [h, p, s, a, b, al, sp] = await Promise.all([
      supabase.from("houses").select("*").order("name"),
      supabase.from("players").select("*").order("created_at", { ascending: false }),
      supabase.from("auction_settings").select("*").eq("id", 1).single(),
      supabase.from("auction_state").select("*").eq("id", 1).single(),
      supabase.from("bids").select("*").order("created_at", { ascending: false }).limit(200),
      supabase.from("house_allocations").select("*").order("created_at", { ascending: false }),
      supabase.from("sport_participations").select("*").order("created_at", { ascending: false }),
    ]);

    return {
      houses: (h.data ?? []).map(mapHouseRow),
      players: (p.data ?? []).map(mapPlayerRow).map(sanitizePublicPlayer),
      settings: mapSettingsRow(s.data),
      auctionState: mapAuctionStateRow(a.data),
      bids: (b.data ?? []).map(mapBidRow),
      allocations: (al.data ?? []).map(mapAllocationRow),
      participations: (sp.data ?? []).map(mapParticipationRow),
    };
  }

  const db = await readLocalDb();
  return {
    houses: db.houses,
    players: db.players.map(sanitizePublicPlayer),
    settings: db.settings,
    auctionState: db.auctionState,
    bids: [...db.bids].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    allocations: [...db.allocations].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    participations: db.participations,
  };
}

export async function getAdminPlayers(): Promise<Player[]> {
  if (isSupabaseAdminConfigured()) {
    const supabase = createSupabaseAdminClient()!;
    const { data } = await supabase
      .from("players")
      .select("*")
      .order("created_at", { ascending: false });
    return (data ?? []).map(mapPlayerRow);
  }
  const db = await readLocalDb();
  return [...db.players].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getStudentOwnRecord(user: SessionUser): Promise<Player | null> {
  if (isSupabaseAdminConfigured()) {
    const supabase = createSupabaseAdminClient()!;
    const { data } = await supabase
      .from("players")
      .select("*")
      .or(`user_id.eq.${user.id},email.eq.${user.email}`)
      .maybeSingle();
    return data ? mapPlayerRow(data) : null;
  }
  const db = await readLocalDb();
  return (
    db.players.find(
      (p) => p.userId === user.id || p.email.toLowerCase() === user.email.toLowerCase()
    ) ?? null
  );
}

// ============================================================================
// STUDENT REGISTRATION
// ============================================================================
export interface RegisterStudentInput {
  fullName: string;
  studentId: string;
  email: string;
  password: string;
  semester: number;
  classification: "SENIOR" | "JUNIOR";
  originalHouseId: string | null;
  photoUrl: string;
  primarySport: string;
  secondarySport: string | null;
  playingPosition: string;
  yearsExperience: number;
  previousTournaments: string;
  achievements: string;
  certificates: Array<{ name: string; url: string }>;
  preferredCategory: PlayerCategory;
}

export async function registerStudent(
  input: RegisterStudentInput
): Promise<{ ok: true; player: Player; sessionUser: SessionUser } | { ok: false; error: string }> {
  const emailNorm = input.email.trim().toLowerCase();
  const studentIdNorm = input.studentId.trim().toUpperCase();

  if (!input.fullName.trim() || !studentIdNorm || !emailNorm || !input.primarySport.trim()) {
    return { ok: false, error: "Full name, Student ID, Email, and Primary Sport are required." };
  }
  if (input.classification === "SENIOR" && !input.originalHouseId) {
    return { ok: false, error: "Senior students must specify their existing original house." };
  }
  if (input.password.length < 6) {
    return { ok: false, error: "Password must be at least 6 characters." };
  }

  const now = new Date().toISOString();
  const photo = input.photoUrl?.trim() || generatePlayerAvatarSvg(input.fullName, "#38BDF8");
  const certs = (input.certificates ?? []).map((c, idx) => ({
    id: `cert-${Date.now()}-${idx}`,
    name: c.name,
    url: c.url,
    verified: false,
    uploadedAt: now,
  }));

  if (isSupabaseAdminConfigured()) {
    const supabase = createSupabaseAdminClient()!;
    const { data: settingsRow } = await supabase
      .from("auction_settings")
      .select("*")
      .eq("id", 1)
      .single();
    const settings = mapSettingsRow(settingsRow);

    const { data: createdUser, error: authErr } = await supabase.auth.admin.createUser({
      email: emailNorm,
      password: input.password,
      email_confirm: true,
      user_metadata: { full_name: input.fullName.trim() },
    });
    if (authErr || !createdUser.user) {
      return { ok: false, error: authErr?.message || "Failed to create student auth account." };
    }

    await supabase.from("profiles").insert({
      id: createdUser.user.id,
      email: emailNorm,
      full_name: input.fullName.trim(),
      role: "STUDENT",
      house_id: input.classification === "SENIOR" ? input.originalHouseId : null,
    });

    const { data: playerRow, error: playerErr } = await supabase
      .from("players")
      .insert({
        user_id: createdUser.user.id,
        full_name: input.fullName.trim(),
        student_id: studentIdNorm,
        email: emailNorm,
        semester: input.semester,
        classification: input.classification,
        is_star_player: true,
        original_house_id: input.classification === "SENIOR" ? input.originalHouseId : null,
        photo_url: photo,
        primary_sport: input.primarySport,
        secondary_sport: input.secondarySport || null,
        playing_position: input.playingPosition.trim() || "All-Rounder",
        years_experience: input.yearsExperience,
        previous_tournaments: input.previousTournaments.trim(),
        achievements: input.achievements.trim(),
        certificates: certs,
        certificates_verified: false,
        preferred_category: input.preferredCategory,
        assigned_category: null,
        base_price: getBasePriceForCategory(input.preferredCategory, settings),
        registration_status: "PENDING",
        auction_status: "NOT_ELIGIBLE",
        assigned_house_id: input.classification === "SENIOR" ? input.originalHouseId : null,
        allocation_type: input.classification === "SENIOR" ? "SENIOR_RETAINED" : null,
      })
      .select("*")
      .single();

    if (playerErr || !playerRow) {
      return { ok: false, error: playerErr?.message || "Student ID or Email already registered." };
    }

    publishRealtimeEvent("player_update", `New registration: ${input.fullName}`);
    return {
      ok: true,
      player: mapPlayerRow(playerRow),
      sessionUser: {
        id: createdUser.user.id,
        email: emailNorm,
        fullName: input.fullName.trim(),
        role: "STUDENT",
        houseId: input.classification === "SENIOR" ? input.originalHouseId : null,
        studentRecordId: playerRow.id,
      },
    };
  }

  return withLocalDbTransaction((db) => {
    const duplicate = db.players.find(
      (p) => p.email.toLowerCase() === emailNorm || p.studentId.toUpperCase() === studentIdNorm
    );
    if (duplicate) {
      return {
        result: { ok: false as const, error: "A student with this Email or Student ID already exists." },
        persist: false,
      };
    }

    const userId = crypto.randomUUID();
    const playerId = crypto.randomUUID();
    const player: Player = {
      id: playerId,
      userId,
      fullName: input.fullName.trim(),
      studentId: studentIdNorm,
      email: emailNorm,
      semester: Number(input.semester),
      classification: input.classification,
      isStarPlayer: true,
      originalHouseId: input.classification === "SENIOR" ? input.originalHouseId : null,
      photoUrl: photo,
      primarySport: input.primarySport,
      secondarySport: input.secondarySport || null,
      playingPosition: input.playingPosition.trim() || "All-Rounder",
      yearsExperience: Number(input.yearsExperience),
      previousTournaments: input.previousTournaments.trim(),
      achievements: input.achievements.trim(),
      certificates: certs,
      certificatesVerified: false,
      preferredCategory: input.preferredCategory,
      assignedCategory: null,
      basePrice: getBasePriceForCategory(input.preferredCategory, db.settings),
      registrationStatus: "PENDING",
      reviewNotes: null,
      auctionStatus: "NOT_ELIGIBLE",
      soldHouseId: null,
      soldPrice: null,
      soldAt: null,
      assignedHouseId: input.classification === "SENIOR" ? input.originalHouseId : null,
      allocationType: input.classification === "SENIOR" ? "SENIOR_RETAINED" : null,
      createdAt: now,
      updatedAt: now,
    };

    db.players.unshift(player);
    const sessionUser: SessionUser = {
      id: userId,
      email: emailNorm,
      fullName: player.fullName,
      role: "STUDENT",
      houseId: player.originalHouseId,
      studentRecordId: playerId,
    };
    db.users.push({
      ...sessionUser,
      passwordHash: hashPassword(input.password),
      createdAt: now,
    });

    publishRealtimeEvent("player_update", `New registration: ${player.fullName}`);
    return {
      result: { ok: true as const, player, sessionUser },
      persist: true,
    };
  });
}

// ============================================================================
// ADMIN PLAYER MANAGEMENT
// ============================================================================
export interface UpdatePlayerAdminInput {
  fullName?: string;
  semester?: number;
  classification?: "SENIOR" | "JUNIOR";
  originalHouseId?: string | null;
  primarySport?: string;
  secondarySport?: string | null;
  playingPosition?: string;
  yearsExperience?: number;
  previousTournaments?: string;
  achievements?: string;
  photoUrl?: string;
  assignedCategory?: PlayerCategory | null;
  basePrice?: number;
  certificatesVerified?: boolean;
  registrationStatus?: RegistrationStatus;
  reviewNotes?: string | null;
  isStarPlayer?: boolean;
}

export async function updatePlayerAdmin(
  playerId: string,
  patch: UpdatePlayerAdminInput
): Promise<{ ok: true; player: Player } | { ok: false; error: string }> {
  if (isSupabaseAdminConfigured()) {
    const supabase = createSupabaseAdminClient()!;
    const { data: existing } = await supabase
      .from("players")
      .select("*")
      .eq("id", playerId)
      .single();
    if (!existing) return { ok: false, error: "Player not found" };

    const { data: settingsRow } = await supabase
      .from("auction_settings")
      .select("*")
      .eq("id", 1)
      .single();
    const settings = mapSettingsRow(settingsRow);

    const nextRegStatus = patch.registrationStatus ?? existing.registration_status;
    const nextCat = patch.assignedCategory ?? existing.assigned_category ?? existing.preferred_category;
    const nextIsStar = patch.isStarPlayer ?? existing.is_star_player;

    let nextAuctionStatus = existing.auction_status;
    if (existing.auction_status !== "SOLD" && existing.auction_status !== "ON_BLOCK") {
      if (nextRegStatus === "APPROVED" && nextIsStar) {
        nextAuctionStatus = existing.auction_status === "UNSOLD" ? "UNSOLD" : "IN_POOL";
      } else {
        nextAuctionStatus = "NOT_ELIGIBLE";
      }
    }

    const nextBasePrice =
      patch.basePrice !== undefined
        ? patch.basePrice
        : patch.assignedCategory
          ? getBasePriceForCategory(patch.assignedCategory, settings)
          : existing.base_price;

    const { data: updated, error } = await supabase
      .from("players")
      .update({
        full_name: patch.fullName ?? existing.full_name,
        semester: patch.semester ?? existing.semester,
        classification: patch.classification ?? existing.classification,
        original_house_id:
          patch.originalHouseId !== undefined ? patch.originalHouseId : existing.original_house_id,
        primary_sport: patch.primarySport ?? existing.primary_sport,
        secondary_sport:
          patch.secondarySport !== undefined ? patch.secondarySport : existing.secondary_sport,
        playing_position: patch.playingPosition ?? existing.playing_position,
        years_experience: patch.yearsExperience ?? existing.years_experience,
        previous_tournaments: patch.previousTournaments ?? existing.previous_tournaments,
        achievements: patch.achievements ?? existing.achievements,
        photo_url: patch.photoUrl ?? existing.photo_url,
        assigned_category: nextRegStatus === "APPROVED" ? nextCat : patch.assignedCategory ?? existing.assigned_category,
        base_price: nextBasePrice,
        certificates_verified: patch.certificatesVerified ?? existing.certificates_verified,
        registration_status: nextRegStatus,
        review_notes: patch.reviewNotes !== undefined ? patch.reviewNotes : existing.review_notes,
        is_star_player: nextIsStar,
        auction_status: nextAuctionStatus,
        updated_at: new Date().toISOString(),
      })
      .eq("id", playerId)
      .select("*")
      .single();

    if (error || !updated) {
      return { ok: false, error: error?.message || "Failed to update player" };
    }
    publishRealtimeEvent("player_update", `Updated ${updated.full_name}`);
    return { ok: true, player: mapPlayerRow(updated) };
  }

  return withLocalDbTransaction((db) => {
    const idx = db.players.findIndex((p) => p.id === playerId);
    if (idx === -1) {
      return { result: { ok: false as const, error: "Player not found" }, persist: false };
    }

    const existing = db.players[idx];
    const nextRegStatus = patch.registrationStatus ?? existing.registrationStatus;
    const nextCat = patch.assignedCategory ?? existing.assignedCategory ?? existing.preferredCategory;
    const nextIsStar = patch.isStarPlayer ?? existing.isStarPlayer;

    let nextAuctionStatus = existing.auctionStatus;
    if (existing.auctionStatus !== "SOLD" && existing.auctionStatus !== "ON_BLOCK") {
      if (nextRegStatus === "APPROVED" && nextIsStar) {
        nextAuctionStatus = existing.auctionStatus === "UNSOLD" ? "UNSOLD" : "IN_POOL";
      } else {
        nextAuctionStatus = "NOT_ELIGIBLE";
      }
    }

    const nextBasePrice =
      patch.basePrice !== undefined
        ? Number(patch.basePrice)
        : patch.assignedCategory
          ? getBasePriceForCategory(patch.assignedCategory, db.settings)
          : existing.basePrice;

    const certs =
      patch.certificatesVerified !== undefined
        ? existing.certificates.map((c) => ({ ...c, verified: Boolean(patch.certificatesVerified) }))
        : existing.certificates;

    const updated: Player = {
      ...existing,
      fullName: patch.fullName ?? existing.fullName,
      semester: patch.semester ?? existing.semester,
      classification: patch.classification ?? existing.classification,
      originalHouseId:
        patch.originalHouseId !== undefined ? patch.originalHouseId : existing.originalHouseId,
      primarySport: patch.primarySport ?? existing.primarySport,
      secondarySport:
        patch.secondarySport !== undefined ? patch.secondarySport : existing.secondarySport,
      playingPosition: patch.playingPosition ?? existing.playingPosition,
      yearsExperience: patch.yearsExperience ?? existing.yearsExperience,
      previousTournaments: patch.previousTournaments ?? existing.previousTournaments,
      achievements: patch.achievements ?? existing.achievements,
      photoUrl: patch.photoUrl ?? existing.photoUrl,
      certificates: certs,
      certificatesVerified: patch.certificatesVerified ?? existing.certificatesVerified,
      assignedCategory: nextRegStatus === "APPROVED" ? nextCat : patch.assignedCategory ?? existing.assignedCategory,
      basePrice: nextBasePrice,
      registrationStatus: nextRegStatus,
      reviewNotes: patch.reviewNotes !== undefined ? patch.reviewNotes : existing.reviewNotes,
      isStarPlayer: nextIsStar,
      auctionStatus: nextAuctionStatus,
      updatedAt: new Date().toISOString(),
    };

    db.players[idx] = updated;
    publishRealtimeEvent("player_update", `Updated ${updated.fullName}`);
    return { result: { ok: true as const, player: updated }, persist: true };
  });
}

export async function bulkImportPlayers(
  rows: Array<{
    fullName: string;
    studentId: string;
    email: string;
    semester?: number;
    classification?: "SENIOR" | "JUNIOR";
    primarySport: string;
    secondarySport?: string;
    playingPosition?: string;
    yearsExperience?: number;
    achievements?: string;
    preferredCategory?: PlayerCategory;
    isStarPlayer?: boolean;
    autoApprove?: boolean;
  }>
): Promise<{ imported: number; skipped: number }> {
  if (isSupabaseAdminConfigured()) {
    const supabase = createSupabaseAdminClient()!;
    const { data: settingsRow } = await supabase.from("auction_settings").select("*").eq("id", 1).single();
    const settings = mapSettingsRow(settingsRow);
    let imported = 0;
    let skipped = 0;

    for (const row of rows) {
      const sid = row.studentId?.trim().toUpperCase();
      const email = row.email?.trim().toLowerCase();
      if (!row.fullName?.trim() || !sid || !email || !row.primarySport?.trim()) {
        skipped++;
        continue;
      }
      const cat: PlayerCategory = row.preferredCategory ?? "C";
      const isStar = row.isStarPlayer ?? true;
      const autoApprove = row.autoApprove ?? false;
      const { error } = await supabase.from("players").insert({
        full_name: row.fullName.trim(),
        student_id: sid,
        email,
        semester: row.semester ?? 2,
        classification: row.classification ?? "JUNIOR",
        is_star_player: isStar,
        photo_url: generatePlayerAvatarSvg(row.fullName.trim(), "#38BDF8"),
        primary_sport: row.primarySport.trim(),
        secondary_sport: row.secondarySport?.trim() || null,
        playing_position: row.playingPosition?.trim() || "All-Rounder",
        years_experience: row.yearsExperience ?? 1.5,
        previous_tournaments: "Campus Selection Trials 2026",
        achievements: row.achievements?.trim() || "Registered Athlete",
        certificates_verified: autoApprove,
        preferred_category: cat,
        assigned_category: autoApprove ? cat : null,
        base_price: getBasePriceForCategory(cat, settings),
        registration_status: autoApprove ? "APPROVED" : "PENDING",
        auction_status: autoApprove && isStar ? "IN_POOL" : "NOT_ELIGIBLE",
      });
      if (error) skipped++;
      else imported++;
    }
    if (imported > 0) publishRealtimeEvent("player_update", `Imported ${imported} records`);
    return { imported, skipped };
  }

  return withLocalDbTransaction((db) => {
    let imported = 0;
    let skipped = 0;
    const now = new Date().toISOString();

    for (const row of rows) {
      const sid = row.studentId?.trim().toUpperCase();
      const email = row.email?.trim().toLowerCase();
      if (!row.fullName?.trim() || !sid || !email || !row.primarySport?.trim()) {
        skipped++;
        continue;
      }
      if (
        db.players.some(
          (p) => p.studentId.toUpperCase() === sid || p.email.toLowerCase() === email
        )
      ) {
        skipped++;
        continue;
      }

      const cat: PlayerCategory = row.preferredCategory ?? "C";
      const isStar = row.isStarPlayer ?? true;
      const autoApprove = row.autoApprove ?? false;
      const classification = row.classification ?? "JUNIOR";

      db.players.unshift({
        id: crypto.randomUUID(),
        userId: null,
        fullName: row.fullName.trim(),
        studentId: sid,
        email,
        semester: row.semester ?? 2,
        classification,
        isStarPlayer: isStar,
        originalHouseId: null,
        photoUrl: generatePlayerAvatarSvg(row.fullName.trim(), "#38BDF8"),
        primarySport: row.primarySport.trim(),
        secondarySport: row.secondarySport?.trim() || null,
        playingPosition: row.playingPosition?.trim() || "All-Rounder",
        yearsExperience: row.yearsExperience ?? 1.5,
        previousTournaments: "Campus Selection Trials 2026",
        achievements: row.achievements?.trim() || "Registered Athlete",
        certificates: [],
        certificatesVerified: autoApprove,
        preferredCategory: cat,
        assignedCategory: autoApprove ? cat : null,
        basePrice: getBasePriceForCategory(cat, db.settings),
        registrationStatus: autoApprove ? "APPROVED" : "PENDING",
        reviewNotes: autoApprove ? "Imported & approved by Admin" : null,
        auctionStatus: autoApprove && isStar ? "IN_POOL" : "NOT_ELIGIBLE",
        soldHouseId: null,
        soldPrice: null,
        soldAt: null,
        assignedHouseId: null,
        allocationType: null,
        createdAt: now,
        updatedAt: now,
      });
      imported++;
    }

    if (imported > 0) publishRealtimeEvent("player_update", `Imported ${imported} records`);
    return { result: { imported, skipped }, persist: imported > 0 };
  });
}

// ============================================================================
// LIVE AUCTION ENGINE (ATOMIC SERVER-SIDE)
// ============================================================================
export async function selectPlayerForAuction(
  playerId: string
): Promise<{ ok: true; state: AuctionSnapshot } | { ok: false; error: string }> {
  if (isSupabaseAdminConfigured()) {
    const supabase = createSupabaseAdminClient()!;
    const { data: player } = await supabase
      .from("players")
      .select("*")
      .eq("id", playerId)
      .single();
    if (!player) return { ok: false, error: "Player not found" };
    if (player.registration_status !== "APPROVED") {
      return { ok: false, error: "Only admin-approved players can enter the auction block" };
    }
    if (player.auction_status === "SOLD") {
      return { ok: false, error: "Player has already been SOLD" };
    }

    // Reset previous ON_BLOCK player back to IN_POOL if not sold
    await supabase
      .from("players")
      .update({ auction_status: "IN_POOL" })
      .eq("auction_status", "ON_BLOCK")
      .neq("id", playerId);

    await supabase
      .from("players")
      .update({ auction_status: "ON_BLOCK", updated_at: new Date().toISOString() })
      .eq("id", playerId);

    await supabase
      .from("auction_state")
      .update({
        status: "READY",
        current_player_id: playerId,
        current_bid: player.base_price,
        highest_house_id: null,
        timer_ends_at: null,
        paused_remaining_seconds: null,
        last_event_message: `${player.full_name} is now on the auction block! Base price: ${player.base_price} PTS`,
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1);

    publishRealtimeEvent("auction_update", `Selected ${player.full_name}`);
    return { ok: true, state: await getAuctionSnapshot() };
  }

  const res = await withLocalDbTransaction((db) => {
    const player = db.players.find((p) => p.id === playerId);
    if (!player) return { result: { ok: false as const, error: "Player not found" }, persist: false };
    if (player.registrationStatus !== "APPROVED") {
      return {
        result: { ok: false as const, error: "Only admin-approved players can enter the auction block" },
        persist: false,
      };
    }
    if (player.auctionStatus === "SOLD") {
      return { result: { ok: false as const, error: "Player has already been SOLD" }, persist: false };
    }

    for (const p of db.players) {
      if (p.auctionStatus === "ON_BLOCK" && p.id !== playerId) {
        p.auctionStatus = "IN_POOL";
      }
    }
    player.auctionStatus = "ON_BLOCK";
    player.updatedAt = new Date().toISOString();

    db.auctionState = {
      ...db.auctionState,
      status: "READY",
      currentPlayerId: player.id,
      currentBid: player.basePrice,
      highestHouseId: null,
      timerEndsAt: null,
      pausedRemainingSeconds: null,
      lastEventMessage: `${player.fullName} is now on the auction block! Base price: ${player.basePrice.toLocaleString("en-IN")} PTS`,
      updatedAt: new Date().toISOString(),
    };

    return { result: { ok: true as const }, persist: true };
  });

  if (!res.ok) return res;
  publishRealtimeEvent("auction_update");
  return { ok: true, state: await getAuctionSnapshot() };
}

export async function controlAuctionPhase(
  action: "START" | "PAUSE" | "RESUME" | "REQUEUE_UNSOLD"
): Promise<{ ok: true; state: AuctionSnapshot } | { ok: false; error: string }> {
  if (isSupabaseAdminConfigured()) {
    const supabase = createSupabaseAdminClient()!;
    const [{ data: stateRow }, { data: settingsRow }] = await Promise.all([
      supabase.from("auction_state").select("*").eq("id", 1).single(),
      supabase.from("auction_settings").select("*").eq("id", 1).single(),
    ]);
    const state = mapAuctionStateRow(stateRow);
    const settings = mapSettingsRow(settingsRow);
    const now = Date.now();

    if (action === "REQUEUE_UNSOLD") {
      await supabase
        .from("players")
        .update({ auction_status: "IN_POOL", updated_at: new Date().toISOString() })
        .eq("auction_status", "UNSOLD");
      await supabase
        .from("auction_state")
        .update({
          round_number: state.roundNumber + 1,
          status: "IDLE",
          current_player_id: null,
          highest_house_id: null,
          current_bid: 0,
          last_event_message: `Accelerated Round ${state.roundNumber + 1}: Unsold players returned to pool`,
          updated_at: new Date().toISOString(),
        })
        .eq("id", 1);
      publishRealtimeEvent("auction_update");
      return { ok: true, state: await getAuctionSnapshot() };
    }

    if (!state.currentPlayerId) {
      return { ok: false, error: "Select a player first before starting the auction" };
    }

    if (action === "START") {
      const endsAt = new Date(now + settings.countdownDuration * 1000).toISOString();
      await supabase
        .from("auction_state")
        .update({
          status: "LIVE",
          timer_ends_at: endsAt,
          paused_remaining_seconds: null,
          last_event_message: "Bidding is LIVE! Houses may place bids now.",
          updated_at: new Date().toISOString(),
        })
        .eq("id", 1);
    } else if (action === "PAUSE") {
      if (state.status !== "LIVE") return { ok: false, error: "Auction is not currently LIVE" };
      const rem = state.timerEndsAt
        ? Math.max(1, Math.ceil((new Date(state.timerEndsAt).getTime() - now) / 1000))
        : settings.countdownDuration;
      await supabase
        .from("auction_state")
        .update({
          status: "PAUSED",
          timer_ends_at: null,
          paused_remaining_seconds: rem,
          last_event_message: `Auction PAUSED with ${rem}s remaining`,
          updated_at: new Date().toISOString(),
        })
        .eq("id", 1);
    } else if (action === "RESUME") {
      if (state.status !== "PAUSED") return { ok: false, error: "Auction is not PAUSED" };
      const rem = state.pausedRemainingSeconds ?? settings.countdownDuration;
      const endsAt = new Date(now + rem * 1000).toISOString();
      await supabase
        .from("auction_state")
        .update({
          status: "LIVE",
          timer_ends_at: endsAt,
          paused_remaining_seconds: null,
          last_event_message: `Auction RESUMED (${rem}s left)`,
          updated_at: new Date().toISOString(),
        })
        .eq("id", 1);
    }

    publishRealtimeEvent("auction_update");
    return { ok: true, state: await getAuctionSnapshot() };
  }

  const res = await withLocalDbTransaction((db) => {
    const now = Date.now();
    if (action === "REQUEUE_UNSOLD") {
      let count = 0;
      for (const p of db.players) {
        if (p.auctionStatus === "UNSOLD") {
          p.auctionStatus = "IN_POOL";
          count++;
        }
      }
      db.auctionState = {
        ...db.auctionState,
        roundNumber: db.auctionState.roundNumber + 1,
        status: "IDLE",
        currentPlayerId: null,
        currentBid: 0,
        highestHouseId: null,
        timerEndsAt: null,
        pausedRemainingSeconds: null,
        lastEventMessage: `Round ${db.auctionState.roundNumber + 1}: ${count} unsold players re-entered pool`,
        updatedAt: new Date().toISOString(),
      };
      return { result: { ok: true as const }, persist: true };
    }

    if (!db.auctionState.currentPlayerId) {
      return {
        result: { ok: false as const, error: "Select a player first before starting the auction" },
        persist: false,
      };
    }

    if (action === "START") {
      if (db.auctionState.status === "SOLD" || db.auctionState.status === "UNSOLD") {
        return {
          result: { ok: false as const, error: "This round is already finalized. Select next player." },
          persist: false,
        };
      }
      db.auctionState.status = "LIVE";
      db.auctionState.timerEndsAt = new Date(
        now + db.settings.countdownDuration * 1000
      ).toISOString();
      db.auctionState.pausedRemainingSeconds = null;
      db.auctionState.lastEventMessage = "Bidding is LIVE! Houses may place bids now.";
    } else if (action === "PAUSE") {
      if (db.auctionState.status !== "LIVE") {
        return { result: { ok: false as const, error: "Auction is not currently LIVE" }, persist: false };
      }
      const rem = db.auctionState.timerEndsAt
        ? Math.max(1, Math.ceil((new Date(db.auctionState.timerEndsAt).getTime() - now) / 1000))
        : db.settings.countdownDuration;
      db.auctionState.status = "PAUSED";
      db.auctionState.timerEndsAt = null;
      db.auctionState.pausedRemainingSeconds = rem;
      db.auctionState.lastEventMessage = `Auction PAUSED (${rem}s remaining)`;
    } else if (action === "RESUME") {
      if (db.auctionState.status !== "PAUSED") {
        return { result: { ok: false as const, error: "Auction is not PAUSED" }, persist: false };
      }
      const rem = db.auctionState.pausedRemainingSeconds ?? db.settings.countdownDuration;
      db.auctionState.status = "LIVE";
      db.auctionState.timerEndsAt = new Date(now + rem * 1000).toISOString();
      db.auctionState.pausedRemainingSeconds = null;
      db.auctionState.lastEventMessage = `Auction RESUMED (${rem}s remaining)`;
    }

    db.auctionState.updatedAt = new Date().toISOString();
    return { result: { ok: true as const }, persist: true };
  });

  if (!res.ok) return res;
  publishRealtimeEvent("auction_update");
  return { ok: true, state: await getAuctionSnapshot() };
}

export async function placeBidAtomic(
  houseId: string,
  amount: number,
  actor: SessionUser
): Promise<{ ok: true; state: AuctionSnapshot; bid: BidRecord } | { ok: false; error: string }> {
  // Strict role & house ownership check
  if (actor.role === "HOUSE_CAPTAIN" && actor.houseId !== houseId) {
    return { ok: false, error: "Forbidden: Captains can only bid on behalf of their assigned house." };
  }
  if (actor.role !== "HOUSE_CAPTAIN" && actor.role !== "ADMIN") {
    return { ok: false, error: "Only authorized House Captains or Admin can place bids." };
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, error: "Bid amount must be a positive number." };
  }

  if (isSupabaseAdminConfigured()) {
    const supabase = createSupabaseAdminClient()!;
    const { data, error } = await supabase.rpc("place_bid_atomic", {
      p_house_id: houseId,
      p_amount: Math.floor(amount),
      p_captain_user_id: actor.id,
    });
    if (error) return { ok: false, error: error.message };
    if (!data?.ok) return { ok: false, error: data?.error || "Bid rejected" };

    publishRealtimeEvent("bid_placed");
    const snap = await getAuctionSnapshot();
    const bid = snap.recentBids[0];
    return { ok: true, state: snap, bid };
  }

  const res = await withLocalDbTransaction((db) => {
    const state = db.auctionState;
    if (state.status !== "LIVE") {
      return { result: { ok: false as const, error: "Auction is not currently LIVE." }, persist: false };
    }
    if (!state.currentPlayerId) {
      return { result: { ok: false as const, error: "No player is currently on the block." }, persist: false };
    }
    if (state.timerEndsAt && Date.now() > new Date(state.timerEndsAt).getTime()) {
      return {
        result: {
          ok: false as const,
          error: "Countdown timer has expired. Waiting for auctioneer hammer decision.",
        },
        persist: false,
      };
    }

    const player = db.players.find((p) => p.id === state.currentPlayerId);
    if (!player || player.registrationStatus !== "APPROVED") {
      return { result: { ok: false as const, error: "Player is not eligible for auction." }, persist: false };
    }
    if (player.auctionStatus === "SOLD") {
      return { result: { ok: false as const, error: "Player has already been SOLD." }, persist: false };
    }

    const house = db.houses.find((h) => h.id === houseId);
    if (!house) {
      return { result: { ok: false as const, error: "Invalid house selected." }, persist: false };
    }

    if (state.highestHouseId === houseId) {
      return {
        result: { ok: false as const, error: `${house.name} already holds the highest bid.` },
        persist: false,
      };
    }

    const maxLimit = Math.min(house.maxPlayers, db.settings.maxPlayersPerHouse);
    if (house.playersAcquired >= maxLimit) {
      return {
        result: {
          ok: false as const,
          error: `${house.name} has reached the maximum squad limit (${maxLimit} players).`,
        },
        persist: false,
      };
    }

    const cleanAmount = Math.floor(amount);
    const increment = db.settings.bidIncrement;
    const minRequired =
      state.highestHouseId === null ? player.basePrice : state.currentBid + increment;

    if (cleanAmount < minRequired) {
      return {
        result: {
          ok: false as const,
          error: `Invalid bid increment. Minimum valid bid is ${minRequired.toLocaleString("en-IN")} PTS.`,
        },
        persist: false,
      };
    }

    if (state.highestHouseId !== null && (cleanAmount - state.currentBid) % increment !== 0) {
      return {
        result: {
          ok: false as const,
          error: `Bid must follow configured increment step of ${increment.toLocaleString("en-IN")} PTS.`,
        },
        persist: false,
      };
    }

    if (cleanAmount > house.remainingPurse) {
      return {
        result: {
          ok: false as const,
          error: `Insufficient budget. ${house.name} only has ${house.remainingPurse.toLocaleString("en-IN")} PTS remaining.`,
        },
        persist: false,
      };
    }

    const nowIso = new Date().toISOString();
    const newTimer = new Date(Date.now() + db.settings.countdownDuration * 1000).toISOString();

    const bid: BidRecord = {
      id: crypto.randomUUID(),
      playerId: player.id,
      houseId: house.id,
      captainUserId: actor.id,
      amount: cleanAmount,
      isWinningBid: false,
      createdAt: nowIso,
    };
    db.bids.unshift(bid);

    state.currentBid = cleanAmount;
    state.highestHouseId = house.id;
    state.timerEndsAt = newTimer;
    state.lastEventMessage = `${house.name} bid ${cleanAmount.toLocaleString("en-IN")} PTS for ${player.fullName}`;
    state.updatedAt = nowIso;

    return { result: { ok: true as const, bid }, persist: true };
  });

  if (!res.ok) return res;
  publishRealtimeEvent("bid_placed");
  return { ok: true, state: await getAuctionSnapshot(), bid: res.bid };
}

export async function closeBiddingAtomic(
  actor: SessionUser
): Promise<
  | { ok: true; outcome: "SOLD" | "UNSOLD"; state: AuctionSnapshot }
  | { ok: false; error: string }
> {
  if (actor.role !== "ADMIN") {
    return { ok: false, error: "Only Admin can close bidding." };
  }

  if (isSupabaseAdminConfigured()) {
    const supabase = createSupabaseAdminClient()!;
    const { data, error } = await supabase.rpc("close_bidding_atomic", {
      p_admin_email: actor.email,
    });
    if (error) return { ok: false, error: error.message };
    if (!data?.ok) return { ok: false, error: data?.error || "Failed to close bidding" };

    publishRealtimeEvent("auction_update");
    publishRealtimeEvent("house_update");
    return {
      ok: true,
      outcome: data.result as "SOLD" | "UNSOLD",
      state: await getAuctionSnapshot(),
    };
  }

  const res = await withLocalDbTransaction((db) => {
    const state = db.auctionState;
    if (!state.currentPlayerId) {
      return { result: { ok: false as const, error: "No active player on the block." }, persist: false };
    }
    if (!["LIVE", "PAUSED", "READY"].includes(state.status)) {
      return {
        result: { ok: false as const, error: "Current auction round is already closed." },
        persist: false,
      };
    }

    const player = db.players.find((p) => p.id === state.currentPlayerId);
    if (!player) {
      return { result: { ok: false as const, error: "Player record missing." }, persist: false };
    }
    if (player.auctionStatus === "SOLD") {
      return { result: { ok: false as const, error: "Duplicate purchase prevented: already SOLD." }, persist: false };
    }

    const nowIso = new Date().toISOString();

    if (state.highestHouseId) {
      const house = db.houses.find((h) => h.id === state.highestHouseId);
      if (!house) {
        return { result: { ok: false as const, error: "Winning house not found." }, persist: false };
      }
      if (house.remainingPurse < state.currentBid) {
        return { result: { ok: false as const, error: "Winning house has insufficient purse." }, persist: false };
      }
      const maxLimit = Math.min(house.maxPlayers, db.settings.maxPlayersPerHouse);
      if (house.playersAcquired >= maxLimit) {
        return { result: { ok: false as const, error: "Winning house has reached max player limit." }, persist: false };
      }

      // Deduct purse & update house squad metrics atomically
      house.remainingPurse -= state.currentBid;
      house.totalSpent += state.currentBid;
      house.playersAcquired += 1;

      player.auctionStatus = "SOLD";
      player.soldHouseId = house.id;
      player.soldPrice = state.currentBid;
      player.soldAt = nowIso;
      player.updatedAt = nowIso;

      // Junior Star Players automatically join winning house per SOP
      if (player.classification === "JUNIOR") {
        player.assignedHouseId = house.id;
        player.allocationType = "AUCTION_WIN";
        db.allocations.unshift({
          id: crypto.randomUUID(),
          playerId: player.id,
          houseId: house.id,
          allocationType: "AUCTION_WIN",
          reason: `Junior Star Player won in live auction for ${state.currentBid.toLocaleString("en-IN")} PTS`,
          allocatedBy: actor.email,
          batchId: crypto.randomUUID(),
          createdAt: nowIso,
        });
      }

      const winningBid = db.bids.find(
        (b) => b.playerId === player.id && b.houseId === house.id && b.amount === state.currentBid
      );
      if (winningBid) winningBid.isWinningBid = true;

      state.status = "SOLD";
      state.timerEndsAt = null;
      state.pausedRemainingSeconds = null;
      state.lastEventMessage = `SOLD! ${player.fullName} acquired by ${house.name} for ${state.currentBid.toLocaleString("en-IN")} PTS`;
      state.updatedAt = nowIso;

      return { result: { ok: true as const, outcome: "SOLD" as const }, persist: true };
    } else {
      player.auctionStatus = "UNSOLD";
      player.updatedAt = nowIso;

      state.status = "UNSOLD";
      state.timerEndsAt = null;
      state.pausedRemainingSeconds = null;
      state.lastEventMessage = `UNSOLD: ${player.fullName} received no bids`;
      state.updatedAt = nowIso;

      return { result: { ok: true as const, outcome: "UNSOLD" as const }, persist: true };
    }
  });

  if (!res.ok) return res;
  publishRealtimeEvent("auction_update");
  publishRealtimeEvent("house_update");
  return { ok: true, outcome: res.outcome, state: await getAuctionSnapshot() };
}

// ============================================================================
// BUDGET & WEBSITE SETTINGS
// ============================================================================
export async function updateAuctionSettings(
  patch: Partial<AuctionSettings> & { applyBudgetToAllHouses?: boolean }
): Promise<{ ok: true; settings: AuctionSettings }> {
  const now = new Date().toISOString();

  if (isSupabaseAdminConfigured()) {
    const supabase = createSupabaseAdminClient()!;
    const { data: current } = await supabase
      .from("auction_settings")
      .select("*")
      .eq("id", 1)
      .single();
    const prev = mapSettingsRow(current);
    const nextBudget = patch.initialBudget ?? prev.initialBudget;
    const nextMaxPlayers = patch.maxPlayersPerHouse ?? prev.maxPlayersPerHouse;

    const { data: updated } = await supabase
      .from("auction_settings")
      .update({
        initial_budget: nextBudget,
        base_price_a: patch.basePriceA ?? prev.basePriceA,
        base_price_b: patch.basePriceB ?? prev.basePriceB,
        base_price_c: patch.basePriceC ?? prev.basePriceC,
        bid_increment: patch.bidIncrement ?? prev.bidIncrement,
        max_players_per_house: nextMaxPlayers,
        countdown_duration: patch.countdownDuration ?? prev.countdownDuration,
        auto_close_on_timer: patch.autoCloseOnTimer ?? prev.autoCloseOnTimer,
        event_title: patch.eventTitle ?? prev.eventTitle,
        event_subtitle: patch.eventSubtitle ?? prev.eventSubtitle,
        event_date: patch.eventDate ?? prev.eventDate,
        event_venue: patch.eventVenue ?? prev.eventVenue,
        announcement_banner: patch.announcementBanner ?? prev.announcementBanner,
        updated_at: now,
      })
      .eq("id", 1)
      .select("*")
      .single();

    if (patch.applyBudgetToAllHouses) {
      const { data: houses } = await supabase.from("houses").select("*");
      for (const h of houses ?? []) {
        await supabase
          .from("houses")
          .update({
            initial_purse: nextBudget,
            remaining_purse: Math.max(0, nextBudget - Number(h.total_spent)),
            max_players: nextMaxPlayers,
          })
          .eq("id", h.id);
      }
    }

    publishRealtimeEvent("house_update");
    return { ok: true, settings: mapSettingsRow(updated) };
  }

  return withLocalDbTransaction((db) => {
    db.settings = {
      ...db.settings,
      ...patch,
      id: 1,
      updatedAt: now,
    };

    for (const h of db.houses) {
      h.maxPlayers = db.settings.maxPlayersPerHouse;
      if (patch.applyBudgetToAllHouses) {
        h.initialPurse = db.settings.initialBudget;
        h.remainingPurse = Math.max(0, db.settings.initialBudget - h.totalSpent);
      }
    }

    publishRealtimeEvent("house_update");
    return { result: { ok: true as const, settings: db.settings }, persist: true };
  });
}

// ============================================================================
// HOUSE & CAPTAIN MANAGEMENT
// ============================================================================
export async function updateHouseDetails(
  houseId: string,
  patch: { captainName?: string; captainEmail?: string; tagline?: string }
): Promise<{ ok: true; house: House } | { ok: false; error: string }> {
  if (isSupabaseAdminConfigured()) {
    const supabase = createSupabaseAdminClient()!;
    const updateData: Record<string, string> = {};
    if (patch.captainName) updateData.captain_name = patch.captainName.trim();
    if (patch.captainEmail) updateData.captain_email = patch.captainEmail.trim().toLowerCase();
    if (patch.tagline) updateData.tagline = patch.tagline.trim();
    const { data, error } = await supabase
      .from("houses")
      .update(updateData)
      .eq("id", houseId)
      .select("*")
      .single();
    if (error || !data) return { ok: false, error: error?.message || "House not found" };
    publishRealtimeEvent("house_update");
    return { ok: true, house: mapHouseRow(data) };
  }

  return withLocalDbTransaction((db) => {
    const house = db.houses.find((h) => h.id === houseId);
    if (!house) return { result: { ok: false as const, error: "House not found" }, persist: false };

    if (patch.captainName) house.captainName = patch.captainName.trim();
    if (patch.captainEmail) house.captainEmail = patch.captainEmail.trim().toLowerCase();
    if (patch.tagline) house.tagline = patch.tagline.trim();

    const captainUser = db.users.find(
      (u) => u.role === "HOUSE_CAPTAIN" && u.houseId === house.id
    );
    if (captainUser) {
      if (patch.captainName) captainUser.fullName = house.captainName;
      if (patch.captainEmail) captainUser.email = house.captainEmail;
    }

    publishRealtimeEvent("house_update");
    return { result: { ok: true as const, house }, persist: true };
  });
}

// ============================================================================
// JUNIOR HOUSE ALLOCATION ENGINE (SOP RULES)
// ============================================================================
function cryptoShuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export async function runJuniorHouseAllocation(
  adminEmail: string
): Promise<{
  ok: true;
  summary: {
    auctionedJuniorsConfirmed: number;
    seniorsReconciled: number;
    juniorsRandomlyAllocated: number;
    houseCounts: Record<string, number>;
    batchId: string;
  };
}> {
  const batchId = crypto.randomUUID();
  const now = new Date().toISOString();

  if (isSupabaseAdminConfigured()) {
    const supabase = createSupabaseAdminClient()!;
    const [{ data: houseRows }, { data: playerRows }] = await Promise.all([
      supabase.from("houses").select("*"),
      supabase.from("players").select("*"),
    ]);
    const houses = (houseRows ?? []).map(mapHouseRow);
    const players = (playerRows ?? []).map(mapPlayerRow);
    let auctionedJuniorsConfirmed = 0;
    let seniorsReconciled = 0;
    let juniorsRandomlyAllocated = 0;

    for (const p of players) {
      if (p.classification === "JUNIOR" && p.auctionStatus === "SOLD" && p.soldHouseId) {
        if (p.assignedHouseId !== p.soldHouseId) {
          await supabase
            .from("players")
            .update({ assigned_house_id: p.soldHouseId, allocation_type: "AUCTION_WIN", updated_at: now })
            .eq("id", p.id);
          await supabase.from("house_allocations").insert({
            player_id: p.id,
            house_id: p.soldHouseId,
            allocation_type: "AUCTION_WIN",
            reason: "Auctioned Junior Star Player joined winning house",
            allocated_by: adminEmail,
            batch_id: batchId,
          });
        }
        p.assignedHouseId = p.soldHouseId;
        auctionedJuniorsConfirmed++;
      } else if (p.classification === "SENIOR" && p.originalHouseId) {
        const expectedType: AllocationType =
          p.auctionStatus === "SOLD" ? "SENIOR_RETURNED" : "SENIOR_RETAINED";
        await supabase
          .from("players")
          .update({ assigned_house_id: p.originalHouseId, allocation_type: expectedType, updated_at: now })
          .eq("id", p.id);
        await supabase.from("house_allocations").insert({
          player_id: p.id,
          house_id: p.originalHouseId,
          allocation_type: expectedType,
          reason:
            expectedType === "SENIOR_RETURNED"
              ? "Senior Star Player returned to original house post-auction per SOP"
              : "Existing senior student retained original house per SOP",
          allocated_by: adminEmail,
          batch_id: batchId,
        });
        p.assignedHouseId = p.originalHouseId;
        seniorsReconciled++;
      }
    }

    const pendingJuniors = cryptoShuffle(
      players.filter(
        (p) =>
          p.classification === "JUNIOR" &&
          p.registrationStatus === "APPROVED" &&
          p.auctionStatus !== "SOLD" &&
          p.auctionStatus !== "ON_BLOCK" &&
          !p.assignedHouseId
      )
    );
    const houseJuniorCount = new Map<string, number>();
    for (const h of houses) {
      houseJuniorCount.set(
        h.id,
        players.filter((p) => p.classification === "JUNIOR" && p.assignedHouseId === h.id).length
      );
    }

    for (const junior of pendingJuniors) {
      const candidates = cryptoShuffle(houses).sort(
        (a, b) => (houseJuniorCount.get(a.id) ?? 0) - (houseJuniorCount.get(b.id) ?? 0)
      );
      const chosen = candidates[0];
      houseJuniorCount.set(chosen.id, (houseJuniorCount.get(chosen.id) ?? 0) + 1);
      await supabase
        .from("players")
        .update({
          assigned_house_id: chosen.id,
          allocation_type: "JUNIOR_BALANCED_RANDOM",
          updated_at: now,
        })
        .eq("id", junior.id);
      await supabase.from("house_allocations").insert({
        player_id: junior.id,
        house_id: chosen.id,
        allocation_type: "JUNIOR_BALANCED_RANDOM",
        reason:
          junior.auctionStatus === "UNSOLD"
            ? "Unsold Junior Star Player allocated via balanced randomized SOP distribution"
            : "General Junior student allocated via balanced randomized SOP distribution",
        allocated_by: adminEmail,
        batch_id: batchId,
      });
      juniorsRandomlyAllocated++;
    }

    const houseCounts: Record<string, number> = {};
    for (const h of houses) houseCounts[h.name] = houseJuniorCount.get(h.id) ?? 0;
    publishRealtimeEvent("allocation_update");
    return {
      ok: true,
      summary: {
        auctionedJuniorsConfirmed,
        seniorsReconciled,
        juniorsRandomlyAllocated,
        houseCounts,
        batchId,
      },
    };
  }

  return withLocalDbTransaction((db) => {
    let auctionedJuniorsConfirmed = 0;
    let seniorsReconciled = 0;
    let juniorsRandomlyAllocated = 0;

    // 1. Auctioned Junior Star Players -> join winning house
    for (const p of db.players) {
      if (p.classification === "JUNIOR" && p.auctionStatus === "SOLD" && p.soldHouseId) {
        if (p.assignedHouseId !== p.soldHouseId) {
          p.assignedHouseId = p.soldHouseId;
          p.allocationType = "AUCTION_WIN";
          p.updatedAt = now;
          db.allocations.unshift({
            id: crypto.randomUUID(),
            playerId: p.id,
            houseId: p.soldHouseId,
            allocationType: "AUCTION_WIN",
            reason: "Auctioned Junior Star Player joined winning house",
            allocatedBy: adminEmail,
            batchId,
            createdAt: now,
          });
        }
        auctionedJuniorsConfirmed++;
      }
    }

    // 2. Senior Star Players & existing Seniors -> retain/return to original house
    for (const p of db.players) {
      if (p.classification === "SENIOR" && p.originalHouseId) {
        const expectedType: AllocationType =
          p.auctionStatus === "SOLD" ? "SENIOR_RETURNED" : "SENIOR_RETAINED";
        const alreadyLogged = db.allocations.some(
          (a) => a.playerId === p.id && a.allocationType === expectedType
        );
        p.assignedHouseId = p.originalHouseId;
        p.allocationType = expectedType;
        p.updatedAt = now;
        if (!alreadyLogged) {
          db.allocations.unshift({
            id: crypto.randomUUID(),
            playerId: p.id,
            houseId: p.originalHouseId,
            allocationType: expectedType,
            reason:
              expectedType === "SENIOR_RETURNED"
                ? "Senior Star Player returned to original house post-auction per SOP"
                : "Existing senior student retained original house per SOP",
            allocatedBy: adminEmail,
            batchId,
            createdAt: now,
          });
        }
        seniorsReconciled++;
      }
    }

    // 3. Unsold Junior Star Players + Other Approved Junior Students without a house
    const pendingJuniors = db.players.filter(
      (p) =>
        p.classification === "JUNIOR" &&
        p.registrationStatus === "APPROVED" &&
        p.auctionStatus !== "SOLD" &&
        p.auctionStatus !== "ON_BLOCK" &&
        !p.assignedHouseId
    );

    const shuffled = cryptoShuffle(pendingJuniors);

    // Count existing juniors per house so distribution is balanced across all 6 houses
    const houseJuniorCount = new Map<string, number>();
    for (const h of db.houses) {
      const count = db.players.filter(
        (p) => p.classification === "JUNIOR" && p.assignedHouseId === h.id
      ).length;
      houseJuniorCount.set(h.id, count);
    }

    for (const junior of shuffled) {
      // Pick house with minimum current junior count (tie-broken randomly via shuffled house order)
      const candidates = cryptoShuffle(db.houses).sort(
        (a, b) => (houseJuniorCount.get(a.id) ?? 0) - (houseJuniorCount.get(b.id) ?? 0)
      );
      const chosenHouse = candidates[0];

      junior.assignedHouseId = chosenHouse.id;
      junior.allocationType = "JUNIOR_BALANCED_RANDOM";
      junior.updatedAt = now;
      houseJuniorCount.set(chosenHouse.id, (houseJuniorCount.get(chosenHouse.id) ?? 0) + 1);

      const reason =
        junior.auctionStatus === "UNSOLD"
          ? "Unsold Junior Star Player allocated via balanced randomized SOP distribution"
          : "General Junior student allocated via balanced randomized SOP distribution";

      db.allocations.unshift({
        id: crypto.randomUUID(),
        playerId: junior.id,
        houseId: chosenHouse.id,
        allocationType: "JUNIOR_BALANCED_RANDOM",
        reason,
        allocatedBy: adminEmail,
        batchId,
        createdAt: now,
      });
      juniorsRandomlyAllocated++;
    }

    const houseCounts: Record<string, number> = {};
    for (const h of db.houses) {
      houseCounts[h.name] = houseJuniorCount.get(h.id) ?? 0;
    }

    publishRealtimeEvent("allocation_update");
    return {
      result: {
        ok: true as const,
        summary: {
          auctionedJuniorsConfirmed,
          seniorsReconciled,
          juniorsRandomlyAllocated,
          houseCounts,
          batchId,
        },
      },
      persist: true,
    };
  });
}

// ============================================================================
// PARTICIPATION RULES (MAX 2 SPORTS PER STUDENT)
// ============================================================================
export async function addSportParticipation(
  playerId: string,
  houseId: string,
  sport: string,
  roleInTeam: string,
  actor: SessionUser
): Promise<{ ok: true; participation: SportParticipation } | { ok: false; error: string }> {
  if (actor.role === "HOUSE_CAPTAIN" && actor.houseId !== houseId) {
    return { ok: false, error: "Captains can only manage sport entries for their own house." };
  }

  if (isSupabaseAdminConfigured()) {
    const supabase = createSupabaseAdminClient()!;
    const { data, error } = await supabase
      .from("sport_participations")
      .insert({
        player_id: playerId,
        house_id: houseId,
        sport: sport.trim(),
        role_in_team: roleInTeam.trim() || "Squad Member",
      })
      .select("*")
      .single();
    if (error || !data) {
      return { ok: false, error: error?.message || "Failed to add sport participation" };
    }
    publishRealtimeEvent("house_update");
    return { ok: true, participation: mapParticipationRow(data) };
  }

  return withLocalDbTransaction((db) => {
    const player = db.players.find((p) => p.id === playerId);
    if (!player) {
      return { result: { ok: false as const, error: "Student not found." }, persist: false };
    }

    const officialHouseId = player.assignedHouseId || player.soldHouseId;
    if (!officialHouseId) {
      return {
        result: {
          ok: false as const,
          error: "Student must belong to an official house before representing a sport.",
        },
        persist: false,
      };
    }
    if (officialHouseId !== houseId) {
      return {
        result: {
          ok: false as const,
          error: "Student can only represent their assigned official house.",
        },
        persist: false,
      };
    }

    const existingForPlayer = db.participations.filter((sp) => sp.playerId === playerId);
    if (existingForPlayer.some((sp) => sp.sport.toLowerCase() === sport.trim().toLowerCase())) {
      return {
        result: { ok: false as const, error: `${player.fullName} is already registered for ${sport}.` },
        persist: false,
      };
    }

    const distinctSports = new Set(existingForPlayer.map((sp) => sp.sport.toLowerCase()));
    if (distinctSports.size >= 2) {
      return {
        result: {
          ok: false as const,
          error:
            "Participation Rule Violation: A student cannot represent their house in more than 2 different sports.",
        },
        persist: false,
      };
    }

    const entry: SportParticipation = {
      id: crypto.randomUUID(),
      playerId,
      houseId,
      sport: sport.trim(),
      roleInTeam: roleInTeam.trim() || "Squad Member",
      createdAt: new Date().toISOString(),
    };

    db.participations.unshift(entry);
    publishRealtimeEvent("house_update");
    return { result: { ok: true as const, participation: entry }, persist: true };
  });
}

export async function removeSportParticipation(
  participationId: string,
  actor: SessionUser
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isSupabaseAdminConfigured()) {
    const supabase = createSupabaseAdminClient()!;
    const { data: row } = await supabase
      .from("sport_participations")
      .select("*")
      .eq("id", participationId)
      .single();
    if (!row) return { ok: false, error: "Record not found" };
    if (actor.role === "HOUSE_CAPTAIN" && row.house_id !== actor.houseId) {
      return { ok: false, error: "Forbidden" };
    }
    await supabase.from("sport_participations").delete().eq("id", participationId);
    publishRealtimeEvent("house_update");
    return { ok: true };
  }

  return withLocalDbTransaction((db) => {
    const idx = db.participations.findIndex((p) => p.id === participationId);
    if (idx === -1) return { result: { ok: false as const, error: "Record not found" }, persist: false };
    if (actor.role === "HOUSE_CAPTAIN" && db.participations[idx].houseId !== actor.houseId) {
      return { result: { ok: false as const, error: "Forbidden" }, persist: false };
    }
    db.participations.splice(idx, 1);
    return { result: { ok: true as const }, persist: true };
  });
}
