import { NextResponse } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { updateAuctionSettings } from "@/lib/server/engine";

export async function PATCH(request: Request) {
  const auth = await requireRole(["ADMIN"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const res = await updateAuctionSettings(body);
    return NextResponse.json(res);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update settings" },
      { status: 500 }
    );
  }
}
