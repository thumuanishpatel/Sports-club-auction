import { NextResponse } from "next/server";
import { getAuctionSnapshot } from "@/lib/server/engine";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const snapshot = await getAuctionSnapshot();
    return NextResponse.json(snapshot);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load auction snapshot" },
      { status: 500 }
    );
  }
}
