import { NextResponse } from "next/server";
import { z } from "zod";
import { createMenuItem } from "@/lib/catalog-service";
import { requireAdminSession } from "@/lib/request-auth";

const CreateItemSchema = z.object({
  category_id: z.string().min(1),
  name: z.string().min(2).max(120),
  slug: z.string().min(2).max(120).optional(),
  description: z.string().max(400).default(""),
  tasting_note: z.string().max(200).optional(),
  base_price: z.number().min(0).max(50000),
  image_url: z.string().url().nullable().optional(),
  model_url: z.string().url().nullable().optional(),
  procedural_type: z
    .enum(["pizza", "coffee", "burger", "pastry", "beverage", "none"])
    .default("none"),
  is_chef_pick: z.boolean().default(false),
  is_available_today: z.boolean().default(true),
  prep_time_mins: z.number().int().min(1).max(120).default(12),
  dietary_tag: z.enum(["veg", "vegan", "egg", "non-veg"]).default("veg"),
  addon_ids: z.array(z.string()).optional(),
});

function toSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function POST(request: Request) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = CreateItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid menu item payload.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const slug = parsed.data.slug
      ? toSlug(parsed.data.slug)
      : `${toSlug(parsed.data.name)}-${Date.now().toString(36).slice(-4)}`;

    const created = await createMenuItem({
      ...parsed.data,
      slug,
    });
    return NextResponse.json({ ok: true, item: created }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to create item.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
