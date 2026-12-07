import { beforeEach, describe, expect, it } from "vitest";
import { HOUSE_DEFINITIONS } from "@/lib/constants";
import {
  addSportParticipation,
  authenticateLocalUser,
  closeBiddingAtomic,
  controlAuctionPhase,
  getAllPublicData,
  getAuctionSnapshot,
  placeBidAtomic,
  registerStudent,
  runJuniorHouseAllocation,
  selectPlayerForAuction,
  updateAuctionSettings,
  updatePlayerAdmin,
} from "@/lib/server/engine";
import { resetLocalDbToSeed } from "@/lib/server/local-db";
import { buildReportData, generateExcelBuffer, generatePdfBuffer } from "@/lib/server/reports";
import type { SessionUser } from "@/types/auction";

describe("THE BIG LEAGUE 2026 - Full End-to-End Auction & SOP Workflow", () => {
  let adminUser: SessionUser;
  let captains: SessionUser[] = [];

  beforeEach(async () => {
    await resetLocalDbToSeed();

    const adminAuth = await authenticateLocalUser("admin@niatcdu.edu", "BigLeague@2026", "ADMIN");
    expect(adminAuth.ok).toBe(true);
    if (!adminAuth.ok) throw new Error("Admin login failed");
    adminUser = adminAuth.user;

    captains = [];
    for (const h of HOUSE_DEFINITIONS) {
      const capAuth = await authenticateLocalUser(
        h.captainEmail,
        "BigLeague@2026",
        "HOUSE_CAPTAIN"
      );
      expect(capAuth.ok).toBe(true);
      if (capAuth.ok) captains.push(capAuth.user);
    }
    expect(captains.length).toBe(6);
  });

  it("registers a new student, verifies PENDING -> UNDER_REVIEW -> APPROVED workflow, and rejects unauthorized pool entry", async () => {
    const reg = await registerStudent({
      fullName: "Vikram Rathore",
      studentId: "NIAT26-888",
      email: "vikram.rathore@student.niatcdu.edu",
      password: "Password123",
      semester: 2,
      classification: "JUNIOR",
      originalHouseId: null,
      photoUrl: "",
      primarySport: "Cricket",
      secondarySport: "Athletics",
      playingPosition: "Fast Bowler",
      yearsExperience: 3,
      previousTournaments: "Inter-College Cup 2025",
      achievements: "Best Bowler 2025",
      certificates: [{ name: "merit.pdf", url: "/api/certificates/sample/888" }],
      preferredCategory: "A",
    });

    expect(reg.ok).toBe(true);
    if (!reg.ok) return;
    expect(reg.player.registrationStatus).toBe("PENDING");
    expect(reg.player.auctionStatus).toBe("NOT_ELIGIBLE");

    // Cannot enter auction block while PENDING
    const blockedSelect = await selectPlayerForAuction(reg.player.id);
    expect(blockedSelect.ok).toBe(false);

    // Move to UNDER_REVIEW then APPROVED
    const underReview = await updatePlayerAdmin(reg.player.id, {
      registrationStatus: "UNDER_REVIEW",
    });
    expect(underReview.ok).toBe(true);
    if (underReview.ok) expect(underReview.player.registrationStatus).toBe("UNDER_REVIEW");

    const approved = await updatePlayerAdmin(reg.player.id, {
      registrationStatus: "APPROVED",
      certificatesVerified: true,
      assignedCategory: "A",
    });
    expect(approved.ok).toBe(true);
    if (approved.ok) {
      expect(approved.player.registrationStatus).toBe("APPROVED");
      expect(approved.player.auctionStatus).toBe("IN_POOL");
    }

    // Now eligible for auction block
    const selectOk = await selectPlayerForAuction(reg.player.id);
    expect(selectOk.ok).toBe(true);
  });

  it("executes complete live bidding across all 6 houses with atomic validation, pause/resume, hammer SOLD, UNSOLD, and budget deduction", async () => {
    const data = await getAllPublicData();
    const pool = data.players.filter((p) => p.auctionStatus === "IN_POOL" && p.isStarPlayer);
    expect(pool.length).toBeGreaterThanOrEqual(45);

    const player1 = pool[0];
    const player2 = pool[1];

    // 1. Admin selects player 1
    const sel1 = await selectPlayerForAuction(player1.id);
    expect(sel1.ok).toBe(true);

    // 2. Captain cannot bid before Admin starts bidding
    const prematureBid = await placeBidAtomic(
      captains[0].houseId!,
      player1.basePrice,
      captains[0]
    );
    expect(prematureBid.ok).toBe(false);

    // 3. Admin starts auction
    const startRes = await controlAuctionPhase("START");
    expect(startRes.ok).toBe(true);

    // 4. Captain 0 cannot bid for another house (House 1)
    const spoofedBid = await placeBidAtomic(
      captains[1].houseId!,
      player1.basePrice,
      captains[0]
    );
    expect(spoofedBid.ok).toBe(false);

    // 5. All 6 houses place escalating valid bids
    let currentBid = player1.basePrice;
    for (let i = 0; i < 6; i++) {
      const bidRes = await placeBidAtomic(captains[i].houseId!, currentBid, captains[i]);
      expect(bidRes.ok).toBe(true);
      currentBid += data.settings.bidIncrement;
    }

    // 6. Self-outbidding is rejected (House 5 already holds highest bid)
    const selfBid = await placeBidAtomic(captains[5].houseId!, currentBid, captains[5]);
    expect(selfBid.ok).toBe(false);

    // 7. Invalid increment is rejected
    const badIncrement = await placeBidAtomic(
      captains[0].houseId!,
      currentBid - data.settings.bidIncrement + 1000,
      captains[0]
    );
    expect(badIncrement.ok).toBe(false);

    // 8. Pause and Resume works cleanly
    const pauseRes = await controlAuctionPhase("PAUSE");
    expect(pauseRes.ok).toBe(true);
    const pausedBid = await placeBidAtomic(captains[0].houseId!, currentBid, captains[0]);
    expect(pausedBid.ok).toBe(false);
    const resumeRes = await controlAuctionPhase("RESUME");
    expect(resumeRes.ok).toBe(true);

    // 9. Prevent bidding beyond house purse
    const overBudget = await placeBidAtomic(captains[0].houseId!, 50000000, captains[0]);
    expect(overBudget.ok).toBe(false);

    // 10. Close bidding -> SOLD to House 5 (captains[5])
    const expectedSoldPrice = currentBid - data.settings.bidIncrement;
    const closeRes = await closeBiddingAtomic(adminUser);
    expect(closeRes.ok).toBe(true);
    if (closeRes.ok) {
      expect(closeRes.outcome).toBe("SOLD");
      const winningHouse = closeRes.state.houses.find((h) => h.id === captains[5].houseId);
      expect(winningHouse?.playersAcquired).toBe(1);
      expect(winningHouse?.totalSpent).toBe(expectedSoldPrice);
      expect(winningHouse?.remainingPurse).toBe(data.settings.initialBudget - expectedSoldPrice);
    }

    // 11. Duplicate purchase prevented
    const duplicateClose = await closeBiddingAtomic(adminUser);
    expect(duplicateClose.ok).toBe(false);
    const duplicateSelect = await selectPlayerForAuction(player1.id);
    expect(duplicateSelect.ok).toBe(false);

    // 12. Player 2 goes UNSOLD when no bids are placed
    await selectPlayerForAuction(player2.id);
    await controlAuctionPhase("START");
    const unsoldClose = await closeBiddingAtomic(adminUser);
    expect(unsoldClose.ok).toBe(true);
    if (unsoldClose.ok) {
      expect(unsoldClose.outcome).toBe("UNSOLD");
    }
  });

  it("enforces max players per house limit during live bidding", async () => {
    await updateAuctionSettings({ maxPlayersPerHouse: 1, applyBudgetToAllHouses: true });
    const data = await getAllPublicData();
    const pool = data.players.filter((p) => p.auctionStatus === "IN_POOL");

    // House 0 wins 1st player
    await selectPlayerForAuction(pool[0].id);
    await controlAuctionPhase("START");
    await placeBidAtomic(captains[0].houseId!, pool[0].basePrice, captains[0]);
    await closeBiddingAtomic(adminUser);

    // House 0 cannot bid on 2nd player because maxPlayersPerHouse = 1
    await selectPlayerForAuction(pool[1].id);
    await controlAuctionPhase("START");
    const blockedSlotBid = await placeBidAtomic(captains[0].houseId!, pool[1].basePrice, captains[0]);
    expect(blockedSlotBid.ok).toBe(false);
  });

  it("executes Junior House Allocation SOP & enforces 2-sport limit + generates Excel/PDF reports", async () => {
    const data = await getAllPublicData();
    const juniorStar = data.players.find(
      (p) => p.classification === "JUNIOR" && p.auctionStatus === "IN_POOL"
    )!;
    const seniorStar = data.players.find(
      (p) => p.classification === "SENIOR" && p.auctionStatus === "IN_POOL"
    )!;

    // Auction 1 junior star to House 0
    await selectPlayerForAuction(juniorStar.id);
    await controlAuctionPhase("START");
    await placeBidAtomic(captains[0].houseId!, juniorStar.basePrice, captains[0]);
    await closeBiddingAtomic(adminUser);

    // Mark 1 junior star UNSOLD
    const anotherJunior = data.players.find(
      (p) => p.classification === "JUNIOR" && p.auctionStatus === "IN_POOL" && p.id !== juniorStar.id
    )!;
    await selectPlayerForAuction(anotherJunior.id);
    await controlAuctionPhase("START");
    await closeBiddingAtomic(adminUser);

    // Auction 1 senior star to a different house than their originalHouseId to verify SOP return
    const otherHouse = HOUSE_DEFINITIONS.find((h) => h.id !== seniorStar.originalHouseId)!;
    const otherCaptain = captains.find((c) => c.houseId === otherHouse.id)!;
    const selSenior = await selectPlayerForAuction(seniorStar.id);
    expect(selSenior.ok).toBe(true);
    const startSenior = await controlAuctionPhase("START");
    expect(startSenior.ok).toBe(true);
    const bidSenior = await placeBidAtomic(otherCaptain.houseId!, seniorStar.basePrice, otherCaptain);
    expect(bidSenior.ok).toBe(true);
    const closeSenior = await closeBiddingAtomic(adminUser);
    expect(closeSenior.ok).toBe(true);
    if (closeSenior.ok) expect(closeSenior.outcome).toBe("SOLD");

    // Run Junior & Senior SOP Allocation
    const allocRes = await runJuniorHouseAllocation(adminUser.email);
    expect(allocRes.ok).toBe(true);
    expect(allocRes.summary.juniorsRandomlyAllocated).toBeGreaterThan(0);

    // Verify balanced distribution across 6 houses (max - min <= 1)
    const counts = Object.values(allocRes.summary.houseCounts);
    expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);

    // Verify Senior Star returned to original house
    const postData = await getAllPublicData();
    const updatedSenior = postData.players.find((p) => p.id === seniorStar.id)!;
    expect(updatedSenior.assignedHouseId).toBe(seniorStar.originalHouseId);
    expect(updatedSenior.allocationType).toBe("SENIOR_RETURNED");

    // Verify 2-sport participation rule enforcement
    const sp1 = await addSportParticipation(juniorStar.id, captains[0].houseId!, "Cricket", "Captain", adminUser);
    expect(sp1.ok).toBe(true);
    const sp2 = await addSportParticipation(juniorStar.id, captains[0].houseId!, "Athletics", "Sprinter", adminUser);
    expect(sp2.ok).toBe(true);
    const sp3 = await addSportParticipation(juniorStar.id, captains[0].houseId!, "Football", "Striker", adminUser);
    expect(sp3.ok).toBe(false);
    if (!sp3.ok) {
      expect(sp3.error).toContain("more than 2 different sports");
    }

    // Verify Excel & PDF Report generation
    const snap = await getAuctionSnapshot();
    const payload = buildReportData("sold-players", {
      houses: snap.houses,
      players: postData.players as unknown as import("@/types/auction").Player[],
      bids: postData.bids,
      allocations: postData.allocations,
    });
    const xlsxBuf = await generateExcelBuffer(payload);
    const pdfBuf = generatePdfBuffer(payload);
    expect(xlsxBuf.byteLength).toBeGreaterThan(500);
    expect(pdfBuf.byteLength).toBeGreaterThan(500);
  });
});
