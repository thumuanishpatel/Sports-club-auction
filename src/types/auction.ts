export type UserRole = "ADMIN" | "HOUSE_CAPTAIN" | "STUDENT" | "PUBLIC";

export type Classification = "SENIOR" | "JUNIOR";
export type PlayerCategory = "A" | "B" | "C";
export type RegistrationStatus = "PENDING" | "UNDER_REVIEW" | "APPROVED" | "REJECTED";
export type AuctionPlayerStatus = "NOT_ELIGIBLE" | "IN_POOL" | "ON_BLOCK" | "SOLD" | "UNSOLD";
export type AuctionPhaseStatus = "IDLE" | "READY" | "LIVE" | "PAUSED" | "SOLD" | "UNSOLD" | "COMPLETED";
export type AllocationType =
  | "AUCTION_WIN"
  | "SENIOR_RETAINED"
  | "SENIOR_RETURNED"
  | "JUNIOR_BALANCED_RANDOM"
  | "MANUAL_ADMIN";

export type HouseSlug = "himadri" | "agni" | "prithvi" | "vajra" | "samudra" | "vayu";

export interface CertificateItem {
  id: string;
  name: string;
  url: string;
  verified: boolean;
  uploadedAt: string;
}

export interface House {
  id: string;
  slug: HouseSlug;
  name: string;
  tagline: string;
  primaryColor: string;
  secondaryColor: string;
  emblem: string;
  captainName: string;
  captainEmail: string;
  initialPurse: number;
  remainingPurse: number;
  totalSpent: number;
  playersAcquired: number;
  maxPlayers: number;
  createdAt: string;
}

export interface UserAccount {
  id: string;
  email: string;
  fullName: string;
  role: Exclude<UserRole, "PUBLIC">;
  houseId: string | null;
  passwordHash?: string;
  studentRecordId?: string | null;
  createdAt: string;
}

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  role: Exclude<UserRole, "PUBLIC">;
  houseId: string | null;
  studentRecordId?: string | null;
}

export interface Player {
  id: string;
  userId: string | null;
  fullName: string;
  studentId: string;
  email: string;
  semester: number;
  classification: Classification;
  isStarPlayer: boolean;
  originalHouseId: string | null;
  photoUrl: string;
  primarySport: string;
  secondarySport: string | null;
  playingPosition: string;
  yearsExperience: number;
  previousTournaments: string;
  achievements: string;
  certificates: CertificateItem[];
  certificatesVerified: boolean;
  preferredCategory: PlayerCategory;
  assignedCategory: PlayerCategory | null;
  basePrice: number;
  registrationStatus: RegistrationStatus;
  reviewNotes: string | null;
  auctionStatus: AuctionPlayerStatus;
  soldHouseId: string | null;
  soldPrice: number | null;
  soldAt: string | null;
  assignedHouseId: string | null;
  allocationType: AllocationType | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuctionSettings {
  id: number;
  initialBudget: number;
  basePriceA: number;
  basePriceB: number;
  basePriceC: number;
  bidIncrement: number;
  maxPlayersPerHouse: number;
  countdownDuration: number;
  autoCloseOnTimer: boolean;
  eventTitle: string;
  eventSubtitle: string;
  eventDate: string;
  eventVenue: string;
  announcementBanner: string;
  updatedAt: string;
}

export interface AuctionState {
  id: number;
  status: AuctionPhaseStatus;
  currentPlayerId: string | null;
  currentBid: number;
  highestHouseId: string | null;
  timerEndsAt: string | null;
  pausedRemainingSeconds: number | null;
  roundNumber: number;
  lastEventMessage: string | null;
  updatedAt: string;
}

export interface BidRecord {
  id: string;
  playerId: string;
  houseId: string;
  captainUserId: string | null;
  amount: number;
  isWinningBid: boolean;
  createdAt: string;
}

export interface HouseAllocationRecord {
  id: string;
  playerId: string;
  houseId: string;
  allocationType: AllocationType;
  reason: string;
  allocatedBy: string;
  batchId: string;
  createdAt: string;
}

export interface SportParticipation {
  id: string;
  playerId: string;
  houseId: string;
  sport: string;
  roleInTeam: string;
  createdAt: string;
}

export interface AuctionSnapshot {
  houses: House[];
  settings: AuctionSettings;
  auctionState: AuctionState;
  currentPlayer: PublicPlayer | null;
  recentBids: BidRecord[];
  poolCount: number;
  soldCount: number;
  unsoldCount: number;
  serverTime: string;
}

export interface PublicPlayer extends Omit<Player, "email" | "reviewNotes"> {
  email?: string;
  reviewNotes?: string | null;
}

export type ReportType =
  | "all-registrations"
  | "approved-players"
  | "sold-players"
  | "unsold-players"
  | "house-squads"
  | "house-spending"
  | "remaining-budgets"
  | "junior-allocations"
  | "auction-history";
