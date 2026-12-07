import { NextResponse } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { placeBidAtomic } from "@/lib/server/engine";

export async function POST(request: Request) {
  const auth = await requireRole(["HOUSE_CAPTAIN", "ADMIN"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const houseId = String(body.houseId || auth.user.houseId || "");
    const amount = Number(body.amount);

    if (!houseId) {
      return NextResponse.json({ error: "houseId is required" }, { status: 400 });
    }

    const res = await placeBidAtomic(houseId, amount, auth.user);
    if (!res.ok) {
      const statusCode = res.error.startsWith("Forbidden") ? 403 : 400;
      return NextResponse.json({ error: res.error }, { status: statusCode });
    }

    return NextResponse.json({ snapshot: res.state, bid: res.bid });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Bid failed" },
      { status: 500 }
    );
  }
}
