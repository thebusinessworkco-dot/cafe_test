import { NextResponse } from "next/server";
import { z } from "zod";
import {
  OrderServiceError,
  removeCartItem,
  updateCartItemQuantity,
} from "@/lib/order-service";
import { requireActiveTableSession } from "@/lib/request-auth";

const PatchCartSchema = z.object({
  quantity: z.number().int().min(0).max(50),
  specialInstructions: z.string().max(240).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ tableId: string; itemId: string }> }
) {
  const { tableId, itemId } = await context.params;
  const auth = await requireActiveTableSession(tableId);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = PatchCartSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid quantity." }, { status: 400 });
  }

  try {
    const cart = await updateCartItemQuantity({
      tableCode: auth.tableCode,
      sessionId: auth.session.id,
      cartItemId: itemId,
      quantity: parsed.data.quantity,
      specialInstructions: parsed.data.specialInstructions,
    });
    return NextResponse.json(cart);
  } catch (err) {
    if (err instanceof OrderServiceError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Could not update cart item." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ tableId: string; itemId: string }> }
) {
  const { tableId, itemId } = await context.params;
  const auth = await requireActiveTableSession(tableId);
  if (!auth.ok) return auth.response;

  try {
    const cart = await removeCartItem({
      tableCode: auth.tableCode,
      sessionId: auth.session.id,
      cartItemId: itemId,
    });
    return NextResponse.json(cart);
  } catch (err) {
    if (err instanceof OrderServiceError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Could not remove cart item." },
      { status: 500 }
    );
  }
}
