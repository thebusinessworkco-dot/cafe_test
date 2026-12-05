import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/request-auth";
import { getCafeSettingsServer, regenerateTablePin } from "@/lib/table-service";
import { parseTableCode } from "@/lib/table-utils";

export async function POST(
  _request: Request,
  context: { params: Promise<{ tableId: string }> }
) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  const { tableId } = await context.params;
  const settings = await getCafeSettingsServer();
  const parsed = parseTableCode(tableId, settings.table_count);
  if (!parsed) {
    return NextResponse.json({ error: "Table not found" }, { status: 404 });
  }

  const result = await regenerateTablePin(parsed.tableCode);
  return NextResponse.json({
    ok: true,
    tableCode: result.tableCode,
    pin: result.pin,
  });
}
