import { NextResponse } from "next/server";
import { z } from "zod";
import {
  addToTableCart,
  getTableCart,
  OrderServiceError,
} from "@/lib/order-service";
import { requireActiveTableSession } from "@/lib/request-auth";

const AddCartSchema = z.object({
  menuItemId: z.string().min(1),
  quantity: z.number().int().min(1).max(50).default(1),
  selectedAddonIds: z.array(z.string().min(1)).max(20).optional(),
  specialInstructions: z.string().max(240).optional(),
  deviceId: z.string().max(48).optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ tableId: string }> }
) {
  const { tableId } = await context.params;
  const auth = await requireActiveTableSession(tableId);
  if (!auth.ok) return auth.response;

  const cart = await getTableCart(auth.session.id);
  return NextResponse.json(cart);
}

export async function POST(
  request: Request,
  context: { params: Promise<{ tableId: string }> }
) {
  const { tableId } = await context.params;
  const auth = await requireActiveTableSession(tableId);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = AddCartSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid cart item details." },
      { status: 400 }
    );
  }

  try {
    const cart = await addToTableCart({
      tableCode: auth.tableCode,
      sessionId: auth.session.id,
      menuItemId: parsed.data.menuItemId,
      quantity: parsed.data.quantity,
      selectedAddonIds: parsed.data.selectedAddonIds,
      specialInstructions: parsed.data.specialInstructions,
      deviceId: parsed.data.deviceId,
    });
    return NextResponse.json(cart, { status: 201 });
  } catch (err) {
    if (err instanceof OrderServiceError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Could not add item to table board." },
      { status: 500 }
    );
  }
}
