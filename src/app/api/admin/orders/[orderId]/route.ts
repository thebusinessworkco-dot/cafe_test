import { NextResponse } from "next/server";
import { z } from "zod";
import { updateOrderStatus } from "@/lib/order-service";
import { requireAdminSession } from "@/lib/request-auth";

const StatusSchema = z.object({
  status: z.enum(["received", "preparing", "ready", "served"]),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ orderId: string }> }
) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  const { orderId } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = StatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid order status." }, { status: 400 });
  }

  const updated = await updateOrderStatus(orderId, parsed.data.status);
  if (!updated) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true, order: updated });
}
