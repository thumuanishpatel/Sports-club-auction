import { NextResponse } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { runJuniorHouseAllocation } from "@/lib/server/engine";

export async function POST() {
  const auth = await requireRole(["ADMIN"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const res = await runJuniorHouseAllocation(auth.user.email);
    return NextResponse.json(res);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Allocation failed" },
      { status: 500 }
    );
  }
}
