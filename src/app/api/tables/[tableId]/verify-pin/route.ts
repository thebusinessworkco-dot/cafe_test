import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createTableSessionToken,
  getTableSessionCookieName,
} from "@/lib/session-token";
import { getCafeSettingsServer, verifyTablePin } from "@/lib/table-service";
import { parseTableCode } from "@/lib/table-utils";

const VerifyPinSchema = z.object({
  pin: z.string().regex(/^\d{4}$/, "PIN must be 4 digits."),
});

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export async function POST(
  request: Request,
  context: { params: Promise<{ tableId: string }> }
) {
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
    return NextResponse.json(
      { ok: false, locked: false, attemptsRemaining: 0, message: "Invalid JSON." },
      { status: 400 }
    );
  }

  const validated = VerifyPinSchema.safeParse(body);
  if (!validated.success) {
    return NextResponse.json(
      {
        ok: false,
        locked: false,
        attemptsRemaining: 5,
        message: "Enter all 4 digits from your counter PIN.",
      },
      { status: 400 }
    );
  }

  const result = await verifyTablePin({
    tableCode: parsedTable.tableCode,
    candidatePin: validated.data.pin,
    clientIp: getClientIp(request),
  });

  if (result.rateLimited) {
    return NextResponse.json(
      {
        ok: false,
        locked: false,
        attemptsRemaining: 0,
        message: result.message,
      },
      { status: 429 }
    );
  }

  if (result.locked) {
    return NextResponse.json(
      {
        ok: false,
        locked: true,
        attemptsRemaining: 0,
        message: result.message,
      },
      { status: 423 }
    );
  }

  if (!result.ok || !result.sessionId) {
    return NextResponse.json(
      {
        ok: false,
        locked: false,
        attemptsRemaining: result.attemptsRemaining,
        message: result.message,
      },
      { status: 401 }
    );
  }

  const token = createTableSessionToken({
    tableCode: parsedTable.tableCode,
    sessionId: result.sessionId,
    tokenVersion: result.tokenVersion ?? 1,
  });

  const response = NextResponse.json({
    ok: true,
    locked: false,
    attemptsRemaining: result.attemptsRemaining,
    message: result.message,
    sessionId: result.sessionId,
  });

  const isHttps =
    request.headers.get("x-forwarded-proto") === "https" ||
    request.url.startsWith("https://");

  response.cookies.set(
    getTableSessionCookieName(parsedTable.tableCode),
    token,
    {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 12 * 60 * 60,
    }
  );

  return response;
}
