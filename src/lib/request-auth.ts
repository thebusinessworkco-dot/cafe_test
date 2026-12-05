import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { getTableSessionCookieName } from "@/lib/session-token";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import {
  getCafeSettingsServer,
  getTableGateState,
  type TableGateState,
} from "@/lib/table-service";
import { parseTableCode } from "@/lib/table-utils";
import type { LiveTableSession } from "@/types/cafe";

export type TableAuthResult =
  | {
      ok: true;
      tableCode: string;
      session: LiveTableSession;
      gateState: TableGateState;
    }
  | { ok: false; response: NextResponse };

export async function requireActiveTableSession(
  rawTableId: string
): Promise<TableAuthResult> {
  const settings = await getCafeSettingsServer();
  const parsed = parseTableCode(rawTableId, settings.table_count);
  if (!parsed) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Table not found" }, { status: 404 }),
    };
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(
    getTableSessionCookieName(parsed.tableCode)
  )?.value;

  const gateState = await getTableGateState(parsed.tableCode, token);
  if (!gateState || !gateState.hasActiveSession || !gateState.session) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Please unlock your table session first." },
        { status: 401 }
      ),
    };
  }

  return {
    ok: true,
    tableCode: parsed.tableCode,
    session: gateState.session,
    gateState,
  };
}

export type AdminAuthResult =
  | { ok: true; adminEmail: string }
  | { ok: false; response: NextResponse };

export const DEV_ADMIN_COOKIE = "hp_dev_admin";

export async function requireAdminSession(): Promise<AdminAuthResult> {
  if (isSupabaseConfigured()) {
    const supabase = await getSupabaseServerClient();
    if (!supabase) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Supabase auth unavailable." },
          { status: 500 }
        ),
      };
    }
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error || !user) {
      return {
        ok: false,
        response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
      };
    }
    return { ok: true, adminEmail: user.email ?? user.id };
  }

  if (process.env.NODE_ENV === "production") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Admin auth requires Supabase configuration in production." },
        { status: 503 }
      ),
    };
  }

  const cookieStore = await cookies();
  const devAdmin = cookieStore.get(DEV_ADMIN_COOKIE)?.value;
  if (devAdmin !== "authenticated") {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  return { ok: true, adminEmail: "counter@hearthandpour.local" };
}
