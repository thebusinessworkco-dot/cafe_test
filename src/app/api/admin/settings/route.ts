import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { updateCafeSettings } from "@/lib/catalog-service";
import { requireAdminSession } from "@/lib/request-auth";

const SettingsSchema = z.object({
  cafe_name: z.string().min(2).max(80).optional(),
  cafe_slug: z
    .string()
    .regex(/^[a-z0-9-]+$/, "Slug must use lowercase letters, numbers, and hyphens.")
    .min(2)
    .max(60)
    .optional(),
  tagline: z.string().max(140).optional(),
  address: z.string().max(240).optional(),
  gstin: z.string().max(32).optional(),
  invoice_footer: z.string().max(240).optional(),
  table_count: z.number().int().min(1).max(24).optional(),
  require_pin: z.boolean().optional(),
  gst_enabled: z.boolean().optional(),
  gst_rate: z.number().min(0).max(50).optional(),
  cgst_sgst_split: z.boolean().optional(),
  currency_symbol: z.string().min(1).max(6).optional(),
});

export async function PATCH(request: Request) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = SettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid settings.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const updated = await updateCafeSettings(parsed.data);
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true, settings: updated });
}
