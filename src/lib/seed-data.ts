import crypto from "node:crypto";
import { HOUSE_DEFINITIONS, SPORTS_LIST, generatePlayerAvatarSvg } from "@/lib/constants";
import type {
  AuctionSettings,
  AuctionState,
  BidRecord,
  House,
  HouseAllocationRecord,
  Player,
  PlayerCategory,
  RegistrationStatus,
  SportParticipation,
  UserAccount,
} from "@/types/auction";

export function hashPassword(password: string): string {
  const salt = "tbl2026-niat-cdu-salt";
  return crypto.scryptSync(password, salt, 32).toString("hex");
}

export function verifyPassword(password: string, hash: string): boolean {
  const computed = hashPassword(password);
  return crypto.timingSafeEqual(Buffer.from(computed, "hex"), Buffer.from(hash, "hex"));
}

export interface LocalDatabaseSchema {
  houses: House[];
  users: UserAccount[];
  players: Player[];
  settings: AuctionSettings;
  auctionState: AuctionState;
  bids: BidRecord[];
  allocations: HouseAllocationRecord[];
  participations: SportParticipation[];
}

const FIRST_NAMES = [
  "Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun", "Sai", "Reyansh", "Krishna",
  "Ishaan", "Shaurya", "Atharv", "Pranav", "Kabir", "Rishabh", "Devansh", "Nikhil",
  "Siddharth", "Yash", "Harsh", "Karan", "Ananya", "Diya", "Saanvi", "Aadhya",
  "Kavya", "Ira", "Meera", "Riya", "Nandini", "Tanvi", "Shreya", "Pooja",
  "Neha", "Sneha", "Aditi", "Varun", "Tejas", "Gaurav", "Manish", "Abhishek",
  "Surya", "Lokesh", "Pavan", "Naveen", "Dinesh", "Swathi", "Bhavana", "Deepika",
  "Chaitanya", "Harish", "Akash", "Rohith", "Vishal", "Kushal", "Tarun", "Suhas",
  "Keerthi", "Lasya", "Prerana", "Harika", "Aryan", "Omkar", "Ritvik", "Yuvraj",
];

const LAST_NAMES = [
  "Sharma", "Reddy", "Verma", "Nair", "Patel", "Rao", "Kulkarni", "Iyer",
  "Choudhary", "Gupta", "Menon", "Joshi", "Mishra", "Desai", "Bhat", "Pillai",
  "Agarwal", "Singh", "Yadav", "Chauhan", "Bansal", "Tiwari", "Prasad", "Gowda",
  "Raju", "Naidu", "Krishnan", "Subramanian", "Kapoor", "Malhotra", "Mehta", "Das",
];

const POSITIONS_BY_SPORT: Record<string, string[]> = {
  Cricket: ["Opening Batsman", "All-Rounder", "Fast Bowler", "Wicketkeeper Batsman", "Leg Spinner"],
  Football: ["Striker", "Central Midfielder", "Center Back", "Goalkeeper", "Left Winger"],
  Basketball: ["Point Guard", "Shooting Guard", "Power Forward", "Center", "Small Forward"],
  Volleyball: ["Outside Hitter", "Setter", "Libero", "Middle Blocker", "Opposite Hitter"],
  Badminton: ["Singles Specialist", "Doubles Specialist", "Mixed Doubles"],
  "Table Tennis": ["Aggressive Attacker", "All-Round Looper", "Doubles Specialist"],
  Athletics: ["100m & 200m Sprinter", "400m & Relay", "Long Jump", "Distance Runner"],
  Kabaddi: ["Lead Raider", "Left Corner Defender", "Right Cover", "All-Rounder"],
  Chess: ["Board 1 Tactician", "Blitz Specialist", "Endgame Strategist"],
  "Kho-Kho": ["Chaser", "Dodger & Runner", "Pole Dive Specialist"],
};

const TOURNAMENTS_POOL = [
  "Inter-University South Zone Championship 2025",
  "NIAT Premier Cup 2025",
  "CDU Inter-Departmental League 2025",
  "State Level Youth Sports Meet 2024",
  "All-India Technical Fest Sports Gold",
  "District Open Championship 2025",
];

const ACHIEVEMENTS_POOL = [
  "Gold Medalist • MVP of Tournament",
  "Runner-Up Captain • Best Performer Award",
  "Top Scorer across 6 League Matches",
  "State Camp Shortlisted Athlete • 2x Best Defender",
  "Consistent Quarter-Finalist & Fair Play Award",
  "Inter-College Record Holder & Best Rookie",
];

const ACCENTS = ["#38BDF8", "#EF4444", "#10B981", "#8B5CF6", "#06B6D4", "#F59E0B"];

export function createInitialSeedDatabase(): LocalDatabaseSchema {
  const now = new Date().toISOString();

  const settings: AuctionSettings = {
    id: 1,
    initialBudget: 10000000,
    basePriceA: 500000,
    basePriceB: 300000,
    basePriceC: 150000,
    bidIncrement: 50000,
    maxPlayersPerHouse: 15,
    countdownDuration: 30,
    autoCloseOnTimer: false,
    eventTitle: "THE BIG LEAGUE 2026",
    eventSubtitle: "NIAT X CDU – HOUSE FORMATION & STAR PLAYER AUCTION",
    eventDate: "March 28, 2026",
    eventVenue: "NIAT X CDU Main Auditorium",
    announcementBanner:
      "LIVE EVENT READY • 6 Houses • 10M PTS Virtual Purse • Player Registrations Open",
    updatedAt: now,
  };

  const houses: House[] = HOUSE_DEFINITIONS.map((h) => ({
    ...h,
    initialPurse: settings.initialBudget,
    remainingPurse: settings.initialBudget,
    totalSpent: 0,
    playersAcquired: 0,
    maxPlayers: settings.maxPlayersPerHouse,
    createdAt: now,
  }));

  const defaultPasswordHash = hashPassword("BigLeague@2026");

  const users: UserAccount[] = [
    {
      id: "00000000-0000-4000-8000-000000000001",
      email: "admin@niatcdu.edu",
      fullName: "Auction Commissioner (Admin)",
      role: "ADMIN",
      houseId: null,
      passwordHash: defaultPasswordHash,
      createdAt: now,
    },
    ...houses.map((house, idx) => ({
      id: `00000000-0000-4000-8000-00000000010${idx + 1}`,
      email: house.captainEmail,
      fullName: house.captainName,
      role: "HOUSE_CAPTAIN" as const,
      houseId: house.id,
      passwordHash: defaultPasswordHash,
      createdAt: now,
    })),
  ];

  // Generate 64 realistic players (target 60-100) with zero pre-faked auction results
  const players: Player[] = [];
  for (let i = 0; i < 64; i++) {
    const first = FIRST_NAMES[i % FIRST_NAMES.length];
    const last = LAST_NAMES[(i * 3 + 5) % LAST_NAMES.length];
    const fullName = `${first} ${last}`;
    const num = String(i + 1).padStart(3, "0");
    const studentId = i % 2 === 0 ? `NIAT26-${num}` : `CDU26-${num}`;
    const email = `${first.toLowerCase()}.${last.toLowerCase()}.${num}@student.niatcdu.edu`;

    // First 52 are APPROVED Star Players ready in IN_POOL
    // 53..58 are PENDING / UNDER_REVIEW Star Players for admin review queue
    // 59..60 are REJECTED examples
    // 61..64 are general non-star JUNIOR students ready for balanced allocation
    let registrationStatus: RegistrationStatus = "APPROVED";
    let isStarPlayer = true;
    if (i >= 52 && i < 55) registrationStatus = "PENDING";
    else if (i >= 55 && i < 58) registrationStatus = "UNDER_REVIEW";
    else if (i >= 58 && i < 60) registrationStatus = "REJECTED";
    else if (i >= 60) {
      registrationStatus = "APPROVED";
      isStarPlayer = false;
    }

    const classification = i % 3 === 0 && i < 56 ? "SENIOR" : "JUNIOR";
    const semester = classification === "SENIOR" ? 5 + (i % 4) : 1 + (i % 4);
    const originalHouseId = classification === "SENIOR" ? houses[i % houses.length].id : null;

    const primarySport = SPORTS_LIST[i % SPORTS_LIST.length];
    const secondarySport = i % 4 === 0 ? null : SPORTS_LIST[(i + 3) % SPORTS_LIST.length];
    const positions = POSITIONS_BY_SPORT[primarySport] ?? ["All-Rounder"];
    const playingPosition = positions[i % positions.length];

    const preferredCategory: PlayerCategory = i < 14 ? "A" : i < 36 ? "B" : "C";
    const assignedCategory: PlayerCategory | null =
      registrationStatus === "APPROVED" && isStarPlayer ? preferredCategory : null;

    const basePrice =
      assignedCategory === "A"
        ? settings.basePriceA
        : assignedCategory === "B"
          ? settings.basePriceB
          : settings.basePriceC;

    const playerId = `22222222-2222-4222-8222-22222222${String(i + 1).padStart(4, "0")}`;
    const userId = `33333333-3333-4333-8333-33333333${String(i + 1).padStart(4, "0")}`;

    const auctionStatus =
      registrationStatus === "APPROVED" && isStarPlayer ? "IN_POOL" : "NOT_ELIGIBLE";

    const accent = ACCENTS[i % ACCENTS.length];
    const photoUrl = generatePlayerAvatarSvg(fullName, accent);

    players.push({
      id: playerId,
      userId,
      fullName,
      studentId,
      email,
      semester,
      classification,
      isStarPlayer,
      originalHouseId,
      photoUrl,
      primarySport,
      secondarySport,
      playingPosition,
      yearsExperience: Number((1.5 + (i % 6) * 0.5).toFixed(1)),
      previousTournaments: TOURNAMENTS_POOL[i % TOURNAMENTS_POOL.length],
      achievements: ACHIEVEMENTS_POOL[i % ACHIEVEMENTS_POOL.length],
      certificates: [
        {
          id: `cert-${num}-1`,
          name: `${primarySport} Merit Certificate.pdf`,
          url: `/api/certificates/sample/${num}`,
          verified: registrationStatus === "APPROVED",
          uploadedAt: now,
        },
      ],
      certificatesVerified: registrationStatus === "APPROVED",
      preferredCategory,
      assignedCategory,
      basePrice,
      registrationStatus,
      reviewNotes:
        registrationStatus === "REJECTED"
          ? "Incomplete sports participation verification document."
          : registrationStatus === "APPROVED"
            ? "Verified by NIAT X CDU Sports Committee."
            : null,
      auctionStatus,
      soldHouseId: null,
      soldPrice: null,
      soldAt: null,
      assignedHouseId: classification === "SENIOR" ? originalHouseId : null,
      allocationType: classification === "SENIOR" ? "SENIOR_RETAINED" : null,
      createdAt: now,
      updatedAt: now,
    });

    // Create student user account for first 5 demo students + every player can log in with their email
    users.push({
      id: userId,
      email,
      fullName,
      role: "STUDENT",
      houseId: originalHouseId,
      passwordHash: defaultPasswordHash,
      studentRecordId: playerId,
      createdAt: now,
    });
  }

  const auctionState: AuctionState = {
    id: 1,
    status: "IDLE",
    currentPlayerId: null,
    currentBid: 0,
    highestHouseId: null,
    timerEndsAt: null,
    pausedRemainingSeconds: null,
    roundNumber: 1,
    lastEventMessage: "Auction Stage Initialized • Ready for Admin to select the first Star Player",
    updatedAt: now,
  };

  return {
    houses,
    users,
    players,
    settings,
    auctionState,
    bids: [],
    allocations: [],
    participations: [],
  };
}
