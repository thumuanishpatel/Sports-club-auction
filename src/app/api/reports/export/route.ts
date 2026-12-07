import { NextResponse } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { getAdminPlayers, getAllPublicData } from "@/lib/server/engine";
import { buildReportData, generateExcelBuffer, generatePdfBuffer } from "@/lib/server/reports";
import type { ReportType } from "@/types/auction";

const VALID_TYPES = new Set<ReportType>([
  "all-registrations",
  "approved-players",
  "sold-players",
  "unsold-players",
  "house-squads",
  "house-spending",
  "remaining-budgets",
  "junior-allocations",
  "auction-history",
]);

export async function GET(request: Request) {
  const auth = await requireRole(["ADMIN"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(request.url);
  const type = (searchParams.get("type") || "all-registrations") as ReportType;
  const format = (searchParams.get("format") || "xlsx").toLowerCase();

  if (!VALID_TYPES.has(type)) {
    return NextResponse.json({ error: "Invalid report type" }, { status: 400 });
  }

  const [publicData, adminPlayers] = await Promise.all([getAllPublicData(), getAdminPlayers()]);
  const payload = buildReportData(type, {
    houses: publicData.houses,
    players: adminPlayers,
    bids: publicData.bids,
    allocations: publicData.allocations,
  });

  const stamp = new Date().toISOString().slice(0, 10);

  if (format === "pdf") {
    const pdfBuffer = generatePdfBuffer(payload);
    return new NextResponse(new Uint8Array(pdfBuffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="big-league-2026-${type}-${stamp}.pdf"`,
      },
    });
  }

  const xlsxBuffer = await generateExcelBuffer(payload);
  return new NextResponse(new Uint8Array(xlsxBuffer), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="big-league-2026-${type}-${stamp}.xlsx"`,
    },
  });
}
