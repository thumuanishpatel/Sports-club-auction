import { NextResponse } from "next/server";
import { setLocalSessionCookie } from "@/lib/server/auth";
import { registerStudent } from "@/lib/server/engine";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const res = await registerStudent({
      fullName: String(body.fullName || ""),
      studentId: String(body.studentId || ""),
      email: String(body.email || ""),
      password: String(body.password || ""),
      semester: Number(body.semester || 1),
      classification: body.classification === "SENIOR" ? "SENIOR" : "JUNIOR",
      originalHouseId: body.originalHouseId || null,
      photoUrl: String(body.photoUrl || ""),
      primarySport: String(body.primarySport || ""),
      secondarySport: body.secondarySport ? String(body.secondarySport) : null,
      playingPosition: String(body.playingPosition || ""),
      yearsExperience: Number(body.yearsExperience || 1),
      previousTournaments: String(body.previousTournaments || ""),
      achievements: String(body.achievements || ""),
      certificates: Array.isArray(body.certificates) ? body.certificates : [],
      preferredCategory: ["A", "B", "C"].includes(body.preferredCategory)
        ? body.preferredCategory
        : "B",
    });

    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: 400 });
    }

    await setLocalSessionCookie(res.sessionUser, request);
    return NextResponse.json({ player: res.player, user: res.sessionUser }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Registration failed" },
      { status: 500 }
    );
  }
}
