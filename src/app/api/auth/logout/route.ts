import { NextResponse } from "next/server";
import { clearLocalSessionCookie } from "@/lib/server/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST() {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) await supabase.auth.signOut();
  }
  await clearLocalSessionCookie();
  return NextResponse.json({ ok: true });
}
