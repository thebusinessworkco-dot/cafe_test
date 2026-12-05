import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  deleteMenuItem,
  toggleMenuItemAvailability,
  updateMenuItem,
} from "@/lib/catalog-service";
import { requireAdminSession } from "@/lib/request-auth";

const PatchItemSchema = z.object({
  category_id: z.string().min(1).optional(),
  name: z.string().min(2).max(120).optional(),
  description: z.string().max(400).optional(),
  tasting_note: z.string().max(200).optional(),
  base_price: z.number().min(0).max(50000).optional(),
  image_url: z.string().url().nullable().optional(),
  model_url: z.string().url().nullable().optional(),
  procedural_type: z
    .enum(["pizza", "coffee", "burger", "pastry", "beverage", "none"])
    .optional(),
  is_chef_pick: z.boolean().optional(),
  is_available_today: z.boolean().optional(),
  prep_time_mins: z.number().int().min(1).max(120).optional(),
  dietary_tag: z.enum(["veg", "vegan", "egg", "non-veg"]).optional(),
  addon_ids: z.array(z.string()).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ itemId: string }> }
) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  const { itemId } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = PatchItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
  }

  const keys = Object.keys(parsed.data);
  if (
    keys.length === 1 &&
    parsed.data.is_available_today !== undefined
  ) {
    const toggled = await toggleMenuItemAvailability(
      itemId,
      parsed.data.is_available_today
    );
    if (!toggled) {
      return NextResponse.json({ error: "Item not found." }, { status: 404 });
    }
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, item: toggled });
  }

  const updated = await updateMenuItem(itemId, parsed.data);
  if (!updated) {
    return NextResponse.json({ error: "Item not found." }, { status: 404 });
  }
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true, item: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ itemId: string }> }
) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  const { itemId } = await context.params;
  const ok = await deleteMenuItem(itemId);
  if (!ok) {
    return NextResponse.json({ error: "Item not found." }, { status: 404 });
  }
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true });
}
