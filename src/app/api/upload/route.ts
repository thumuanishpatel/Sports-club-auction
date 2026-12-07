import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "@/lib/supabase/config";

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const kind = String(formData.get("kind") || "photo"); // "photo" | "certificate"

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Only JPG, PNG, WEBP images and PDF certificates are allowed." },
        { status: 400 }
      );
    }
    if (file.size > MAX_SIZE_BYTES) {
      return NextResponse.json({ error: "File size must be under 5 MB." }, { status: 400 });
    }

    const ext = file.name.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "") || "bin";
    const fileName = `${Date.now()}-${crypto.randomUUID()}.${ext}`;
    const bytes = Buffer.from(await file.arrayBuffer());

    if (isSupabaseAdminConfigured()) {
      const supabase = createSupabaseAdminClient()!;
      const bucket = kind === "certificate" ? "player-certificates" : "player-photos";
      const { error } = await supabase.storage.from(bucket).upload(fileName, bytes, {
        contentType: file.type,
        upsert: false,
      });
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      const { data: pub } = supabase.storage.from(bucket).getPublicUrl(fileName);
      return NextResponse.json({ url: pub.publicUrl, name: file.name });
    }

    const folder = kind === "certificate" ? "certificates" : "photos";
    const uploadDir = path.join(process.cwd(), ".local-data", "uploads", folder);
    await fs.mkdir(uploadDir, { recursive: true });
    await fs.writeFile(path.join(uploadDir, fileName), bytes);

    return NextResponse.json({
      url: `/api/files/${folder}/${fileName}`,
      name: file.name,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 500 }
    );
  }
}
