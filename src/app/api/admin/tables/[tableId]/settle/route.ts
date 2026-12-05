import { NextResponse } from "next/server";
import { z } from "zod";
import { BillingError, settleTableBill } from "@/lib/billing-service";
import { requireAdminSession } from "@/lib/request-auth";
import { getCafeSettingsServer } from "@/lib/table-service";
import { parseTableCode } from "@/lib/table-utils";

const SettleSchema = z.object({
  mobile: z.string().min(8).max(20),
  customerName: z.string().min(1).max(100),
  applyFreeCoffee: z.boolean().default(false),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ tableId: string }> }
) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  const { tableId } = await context.params;
  const settings = await getCafeSettingsServer();
  const parsedTable = parseTableCode(tableId, settings.table_count);
  if (!parsedTable) {
    return NextResponse.json({ error: "Table not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = SettleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Enter valid customer mobile and name." },
      { status: 400 }
    );
  }

  try {
    const invoice = await settleTableBill({
      tableCode: parsedTable.tableCode,
      mobile: parsed.data.mobile,
      customerName: parsed.data.customerName,
      applyFreeCoffee: parsed.data.applyFreeCoffee,
    });
    return NextResponse.json({ ok: true, invoice });
  } catch (err) {
    if (err instanceof BillingError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const msg =
      err instanceof Error ? err.message : "Failed to settle table bill.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
