import { NextResponse } from "next/server";
import { authenticateLocalUser } from "@/lib/server/engine";
import { clearLocalSessionCookie, getSessionUser, setLocalSessionCookie } from "@/lib/server/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body.email || "").trim();
    const password = String(body.password || "");
    const expectedRole = body.expectedRole as "ADMIN" | "HOUSE_CAPTAIN" | "STUDENT" | undefined;

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
    }

    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error || !data.user) {
          return NextResponse.json(
            { error: error?.message || "Invalid credentials" },
            { status: 401 }
          );
        }
        const { data: profile } = await supabase
          .from("profiles")
          .select("id, email, full_name, role, house_id")
          .eq("id", data.user.id)
          .single();

        if (!profile) {
          return NextResponse.json({ error: "Profile not found." }, { status: 403 });
        }
        if (expectedRole && profile.role !== expectedRole) {
          await supabase.auth.signOut();
          return NextResponse.json(
            { error: `This portal is restricted to ${expectedRole.replace("_", " ")} accounts.` },
            { status: 403 }
          );
        }
        return NextResponse.json({
          user: {
            id: profile.id,
            email: profile.email,
            fullName: profile.full_name,
            role: profile.role,
            houseId: profile.house_id,
          },
        });
      }
    }

    const res = await authenticateLocalUser(email, password, expectedRole);
    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: 401 });
    }

    await setLocalSessionCookie(res.user, request);
    return NextResponse.json({ user: res.user });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Login failed" },
      { status: 500 }
    );
  }
}

export async function GET() {
  const user = await getSessionUser();
  return NextResponse.json({ user });
}

export async function DELETE() {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) await supabase.auth.signOut();
  }
  await clearLocalSessionCookie();
  return NextResponse.json({ ok: true });
}
