import ExcelJS from "exceljs";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { formatPts } from "@/lib/constants";
import type {
  BidRecord,
  House,
  HouseAllocationRecord,
  Player,
  ReportType,
} from "@/types/auction";

interface ReportPayload {
  title: string;
  headers: string[];
  rows: Array<Array<string | number>>;
}

export function buildReportData(
  type: ReportType,
  data: {
    houses: House[];
    players: Player[];
    bids: BidRecord[];
    allocations: HouseAllocationRecord[];
  }
): ReportPayload {
  const houseMap = new Map(data.houses.map((h) => [h.id, h]));
  const playerMap = new Map(data.players.map((p) => [p.id, p]));

  switch (type) {
    case "all-registrations":
      return {
        title: "Complete Student Registration List",
        headers: [
          "Student ID",
          "Full Name",
          "Email",
          "Sem",
          "Class",
          "Primary Sport",
          "Secondary Sport",
          "Pref Cat",
          "Assigned Cat",
          "Status",
          "Auction Status",
        ],
        rows: data.players.map((p) => [
          p.studentId,
          p.fullName,
          p.email,
          p.semester,
          p.classification,
          p.primarySport,
          p.secondarySport || "-",
          p.preferredCategory,
          p.assignedCategory || "-",
          p.registrationStatus,
          p.auctionStatus,
        ]),
      };

    case "approved-players":
      return {
        title: "Approved Star Players List",
        headers: [
          "Student ID",
          "Full Name",
          "Class",
          "Primary Sport",
          "Position",
          "Category",
          "Base Price",
          "Certificates Verified",
          "Auction Status",
        ],
        rows: data.players
          .filter((p) => p.registrationStatus === "APPROVED")
          .map((p) => [
            p.studentId,
            p.fullName,
            p.classification,
            p.primarySport,
            p.playingPosition,
            p.assignedCategory || p.preferredCategory,
            formatPts(p.basePrice),
            p.certificatesVerified ? "YES" : "NO",
            p.auctionStatus,
          ]),
      };

    case "sold-players":
      return {
        title: "Sold Star Players List",
        headers: [
          "Student ID",
          "Player Name",
          "Sport",
          "Category",
          "Base Price",
          "Winning House",
          "Sold Price",
          "Sold At",
        ],
        rows: data.players
          .filter((p) => p.auctionStatus === "SOLD")
          .map((p) => [
            p.studentId,
            p.fullName,
            p.primarySport,
            p.assignedCategory || p.preferredCategory,
            formatPts(p.basePrice),
            houseMap.get(p.soldHouseId ?? "")?.name || "-",
            formatPts(p.soldPrice),
            p.soldAt ? new Date(p.soldAt).toLocaleString("en-IN") : "-",
          ]),
      };

    case "unsold-players":
      return {
        title: "Unsold Star Players List",
        headers: [
          "Student ID",
          "Player Name",
          "Class",
          "Sport",
          "Category",
          "Base Price",
          "Assigned Post-Auction House",
        ],
        rows: data.players
          .filter((p) => p.auctionStatus === "UNSOLD")
          .map((p) => [
            p.studentId,
            p.fullName,
            p.classification,
            p.primarySport,
            p.assignedCategory || p.preferredCategory,
            formatPts(p.basePrice),
            houseMap.get(p.assignedHouseId ?? "")?.name || "Pending Allocation",
          ]),
      };

    case "house-squads":
      return {
        title: "House-Wise Official Squad List",
        headers: [
          "House",
          "Student ID",
          "Player Name",
          "Class",
          "Primary Sport",
          "Secondary Sport",
          "Acquisition / Allocation",
          "Sold Price",
        ],
        rows: data.houses.flatMap((h) =>
          data.players
            .filter((p) => p.assignedHouseId === h.id || p.soldHouseId === h.id)
            .map((p) => [
              h.name,
              p.studentId,
              p.fullName,
              p.classification,
              p.primarySport,
              p.secondarySport || "-",
              p.allocationType || (p.soldHouseId === h.id ? "AUCTION_WIN" : "ASSIGNED"),
              p.soldPrice ? formatPts(p.soldPrice) : "N/A",
            ])
        ),
      };

    case "house-spending":
      return {
        title: "House-Wise Spending Summary",
        headers: [
          "House Name",
          "Captain",
          "Initial Purse",
          "Total Spent",
          "Players Acquired",
          "Avg Price / Player",
          "Spend %",
        ],
        rows: data.houses.map((h) => {
          const avg = h.playersAcquired > 0 ? Math.round(h.totalSpent / h.playersAcquired) : 0;
          const pct = h.initialPurse > 0 ? ((h.totalSpent / h.initialPurse) * 100).toFixed(1) : "0.0";
          return [
            h.name,
            h.captainName,
            formatPts(h.initialPurse),
            formatPts(h.totalSpent),
            h.playersAcquired,
            formatPts(avg),
            `${pct}%`,
          ];
        }),
      };

    case "remaining-budgets":
      return {
        title: "House Remaining Budgets & Slots",
        headers: [
          "House Name",
          "Initial Purse",
          "Total Spent",
          "Remaining Purse",
          "Players Acquired",
          "Remaining Slots",
        ],
        rows: data.houses.map((h) => [
          h.name,
          formatPts(h.initialPurse),
          formatPts(h.totalSpent),
          formatPts(h.remainingPurse),
          h.playersAcquired,
          Math.max(0, h.maxPlayers - h.playersAcquired),
        ]),
      };

    case "junior-allocations":
      return {
        title: "Auditable House Allocation Ledger (SOP)",
        headers: [
          "Timestamp",
          "Student ID",
          "Student Name",
          "Class",
          "Assigned House",
          "Allocation Type",
          "Reason",
          "Allocated By",
        ],
        rows: data.allocations.map((a) => {
          const pl = playerMap.get(a.playerId);
          return [
            new Date(a.createdAt).toLocaleString("en-IN"),
            pl?.studentId || "-",
            pl?.fullName || "-",
            pl?.classification || "-",
            houseMap.get(a.houseId)?.name || "-",
            a.allocationType,
            a.reason,
            a.allocatedBy,
          ];
        }),
      };

    case "auction-history":
      return {
        title: "Complete Live Auction Bid History",
        headers: [
          "Timestamp",
          "Player Name",
          "Student ID",
          "Bidding House",
          "Bid Amount",
          "Winning Bid",
        ],
        rows: data.bids.map((b) => {
          const pl = playerMap.get(b.playerId);
          return [
            new Date(b.createdAt).toLocaleString("en-IN"),
            pl?.fullName || "-",
            pl?.studentId || "-",
            houseMap.get(b.houseId)?.name || "-",
            formatPts(b.amount),
            b.isWinningBid ? "WINNING BID" : "OUTBID",
          ];
        }),
      };
  }
}

export async function generateExcelBuffer(payload: ReportPayload): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "THE BIG LEAGUE 2026 - NIAT X CDU";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(payload.title.slice(0, 31));

  sheet.addRow(["THE BIG LEAGUE 2026 – NIAT X CDU HOUSE FORMATION & STAR PLAYER AUCTION"]);
  sheet.addRow([payload.title, `Generated: ${new Date().toLocaleString("en-IN")}`]);
  sheet.addRow([]);

  const headerRow = sheet.addRow(payload.headers);
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF0B1530" },
    };
  });

  for (const row of payload.rows) {
    sheet.addRow(row);
  }

  sheet.columns.forEach((col) => {
    col.width = 22;
  });

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

export function generatePdfBuffer(payload: ReportPayload): Buffer {
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  doc.setFillColor(6, 12, 30);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 64, "F");

  doc.setTextColor(251, 191, 36);
  doc.setFontSize(16);
  doc.text("THE BIG LEAGUE 2026 • NIAT X CDU", 32, 28);

  doc.setTextColor(248, 250, 252);
  doc.setFontSize(11);
  doc.text(`${payload.title}  |  Generated: ${new Date().toLocaleString("en-IN")}`, 32, 48);

  autoTable(doc, {
    startY: 78,
    head: [payload.headers],
    body: payload.rows.map((r) => r.map((v) => String(v))),
    styles: { fontSize: 8, cellPadding: 4 },
    headStyles: { fillColor: [15, 23, 42], textColor: [251, 191, 36] },
    alternateRowStyles: { fillColor: [241, 245, 249] },
  });

  const arrayBuffer = doc.output("arraybuffer");
  return Buffer.from(arrayBuffer);
}
