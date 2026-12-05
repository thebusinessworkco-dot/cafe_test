import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getTableOrders,
  OrderServiceError,
  placeTableOrder,
} from "@/lib/order-service";
import { requireActiveTableSession } from "@/lib/request-auth";

const PlaceOrderSchema = z
  .object({
    notes: z.string().max(240).optional(),
  })
  .optional();

export async function GET(
  _request: Request,
  context: { params: Promise<{ tableId: string }> }
) {
  const { tableId } = await context.params;
  const auth = await requireActiveTableSession(tableId);
  if (!auth.ok) return auth.response;

  const ordersView = await getTableOrders(auth.session.id);
  return NextResponse.json(ordersView);
}

export async function POST(
  request: Request,
  context: { params: Promise<{ tableId: string }> }
) {
  const { tableId } = await context.params;
  const auth = await requireActiveTableSession(tableId);
  if (!auth.ok) return auth.response;

  let rawBody: unknown = undefined;
  try {
    const text = await request.text();
    if (text.trim().length > 0) {
      rawBody = JSON.parse(text);
    }
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = PlaceOrderSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid order notes." }, { status: 400 });
  }

  try {
    const order = await placeTableOrder({
      tableCode: auth.tableCode,
      sessionId: auth.session.id,
      notes: parsed.data?.notes,
    });
    const ordersView = await getTableOrders(auth.session.id);
    return NextResponse.json(
      { order, ...ordersView },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof OrderServiceError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Could not send order to the kitchen." },
      { status: 500 }
    );
  }
}
