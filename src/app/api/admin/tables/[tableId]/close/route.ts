import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/request-auth";
import { closeTableSession, getCafeSettingsServer } from "@/lib/table-service";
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

  const result = await closeTableSession(parsed.tableCode);
  return NextResponse.json({
    ok: true,
    tableCode: parsed.tableCode,
    closedSessionId: result.closedSessionId,
    newPin: result.newPin,
  });
}
