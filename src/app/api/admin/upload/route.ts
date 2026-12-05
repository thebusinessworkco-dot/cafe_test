import { NextResponse } from "next/server";
import { isSupabaseAdminConfigured } from "@/lib/env";
import { requireAdminSession } from "@/lib/request-auth";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10MB

export async function POST(request: Request) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  const supabase = getSupabaseAdminClient();
  if (!supabase || !isSupabaseAdminConfigured()) {
    return NextResponse.json(
      {
        error:
          "Supabase Storage is not configured yet. Connect SUPABASE_SERVICE_ROLE_KEY or paste an image/GLB URL directly.",
      },
      { status: 503 }
    );
  }

  const formData = await request.formData();
  const file = formData.get("file");
  const folder = String(formData.get("folder") || "images");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
  }

  if (file.size > MAX_FILE_BYTES) {
    return NextResponse.json(
      { error: "File exceeds 10 MB limit." },
      { status: 413 }
    );
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
  const cleanFolder = folder === "models" ? "models" : "images";
  const path = `${cleanFolder}/${Date.now()}-${safeName}`;

  const buffer = Buffer.from(await file.arrayBuffer());
  const { error } = await supabase.storage
    .from("cafe-assets")
    .upload(path, buffer, {
      contentType: file.type || "application/octet-stream",
      upsert: false,
    });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const { data } = supabase.storage.from("cafe-assets").getPublicUrl(path);
  return NextResponse.json({ ok: true, url: data.publicUrl, path });
}
