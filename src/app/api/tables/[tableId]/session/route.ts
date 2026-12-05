import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  createTableSessionToken,
  getTableSessionCookieName,
} from "@/lib/session-token";
import {
  getCafeSettingsServer,
  getTableGateState,
  joinOpenTableSession,
} from "@/lib/table-service";
import { parseTableCode } from "@/lib/table-utils";

export async function GET(
  _request: Request,
  context: { params: Promise<{ tableId: string }> }
) {
  const { tableId } = await context.params;
  const settings = await getCafeSettingsServer();
  const parsed = parseTableCode(tableId, settings.table_count);
  if (!parsed) {
    return NextResponse.json({ error: "Table not found" }, { status: 404 });
  }

  const cookieStore = await cookies();
  const cookieToken = cookieStore.get(
    getTableSessionCookieName(parsed.tableCode)
  )?.value;

  const state = await getTableGateState(parsed.tableCode, cookieToken);
  if (!state) {
    return NextResponse.json({ error: "Table not found" }, { status: 404 });
  }

  return NextResponse.json({
    table: state.table,
    settings: state.settings,
    hasActiveSession: state.hasActiveSession,
    sessionId: state.session?.id ?? null,
    attemptsRemaining: state.attemptsRemaining,
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ tableId: string }> }
) {
  const { tableId } = await context.params;
  const settings = await getCafeSettingsServer();
  const parsed = parseTableCode(tableId, settings.table_count);
  if (!parsed) {
    return NextResponse.json({ error: "Table not found" }, { status: 404 });
  }

  const joined = await joinOpenTableSession(parsed.tableCode);
  if (!joined.ok || !joined.session) {
    return NextResponse.json(
      { ok: false, message: joined.message },
      { status: 403 }
    );
  }

  const token = createTableSessionToken({
    tableCode: parsed.tableCode,
    sessionId: joined.session.id,
    tokenVersion: joined.session.token_version,
  });

  const response = NextResponse.json({
    ok: true,
    sessionId: joined.session.id,
    tableCode: parsed.tableCode,
  });

  const isHttps =
    request.headers.get("x-forwarded-proto") === "https" ||
    request.url.startsWith("https://");

  response.cookies.set(getTableSessionCookieName(parsed.tableCode), token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: 12 * 60 * 60,
  });

  return response;
}
