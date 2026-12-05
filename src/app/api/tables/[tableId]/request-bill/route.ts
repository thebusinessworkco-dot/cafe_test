import { NextResponse } from "next/server";
import { OrderServiceError, requestTableBill } from "@/lib/order-service";
import { requireActiveTableSession } from "@/lib/request-auth";

export async function POST(
  _request: Request,
  context: { params: Promise<{ tableId: string }> }
) {
  const { tableId } = await context.params;
  const auth = await requireActiveTableSession(tableId);
  if (!auth.ok) return auth.response;

  try {
    await requestTableBill(auth.tableCode, auth.session.id);
    return NextResponse.json({
      ok: true,
      tableCode: auth.tableCode,
      status: "bill_pending",
      message: "Counter notified—your bill is on the way.",
    });
  } catch (err) {
    if (err instanceof OrderServiceError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Could not request bill." },
      { status: 500 }
    );
  }
}
