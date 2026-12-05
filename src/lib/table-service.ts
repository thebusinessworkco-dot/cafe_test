import crypto from "crypto";
import { getDevMemoryState } from "@/lib/dev-memory-store";
import { isSupabaseAdminConfigured } from "@/lib/env";
import {
  generateRandomPin,
  hashPin,
  isValidPinFormat,
  MAX_PIN_ATTEMPTS,
  verifyPinHash,
} from "@/lib/pin-security";
import { checkMemoryRateLimit } from "@/lib/rate-limit";
import { verifyTableSessionToken } from "@/lib/session-token";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import type {
  CafeSettings,
  LiveTable,
  LiveTableAdminView,
  LiveTableSession,
  PinVerificationResponse,
} from "@/types/cafe";

export interface TableGateState {
  table: LiveTable;
  settings: Pick<
    CafeSettings,
    | "cafe_name"
    | "cafe_slug"
    | "tagline"
    | "require_pin"
    | "table_count"
    | "currency_symbol"
    | "gst_enabled"
    | "gst_rate"
    | "cgst_sgst_split"
  >;
  hasActiveSession: boolean;
  session: LiveTableSession | null;
  attemptsRemaining: number;
}

const PIN_RATE_MAX = 10;
const PIN_RATE_WINDOW_MS = 60_000;
const PIN_RATE_BLOCK_MS = 60_000;

async function checkPinEndpointRateLimit(
  clientIp: string,
  tableCode: string
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const key = `pin:${tableCode}:${clientIp || "unknown"}`;
  const mem = checkMemoryRateLimit(key, {
    maxRequests: PIN_RATE_MAX,
    windowMs: PIN_RATE_WINDOW_MS,
    blockDurationMs: PIN_RATE_BLOCK_MS,
  });
  if (!mem.allowed) {
    return { allowed: false, retryAfterSeconds: mem.retryAfterSeconds };
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return { allowed: true, retryAfterSeconds: 0 };
  }

  const now = new Date();
  const { data: row } = await supabase
    .from("live_rate_limits")
    .select("*")
    .eq("rate_key", key)
    .maybeSingle();

  if (row?.blocked_until && new Date(row.blocked_until).getTime() > now.getTime()) {
    const retryAfterSeconds = Math.ceil(
      (new Date(row.blocked_until).getTime() - now.getTime()) / 1000
    );
    return { allowed: false, retryAfterSeconds };
  }

  if (
    !row ||
    now.getTime() - new Date(row.window_started_at).getTime() >= PIN_RATE_WINDOW_MS
  ) {
    await supabase.from("live_rate_limits").upsert({
      rate_key: key,
      attempt_count: 1,
      window_started_at: now.toISOString(),
      blocked_until: null,
    });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  const nextCount = (row.attempt_count as number) + 1;
  if (nextCount > PIN_RATE_MAX) {
    const blockedUntil = new Date(now.getTime() + PIN_RATE_BLOCK_MS);
    await supabase
      .from("live_rate_limits")
      .update({
        attempt_count: nextCount,
        blocked_until: blockedUntil.toISOString(),
      })
      .eq("rate_key", key);
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil(PIN_RATE_BLOCK_MS / 1000),
    };
  }

  await supabase
    .from("live_rate_limits")
    .update({ attempt_count: nextCount })
    .eq("rate_key", key);

  return { allowed: true, retryAfterSeconds: 0 };
}

const SETTINGS_CACHE_TTL_MS = 15_000;

const globalForSettingsCache = globalThis as typeof globalThis & {
  __hpSettingsCache?: { expiresAt: number; data: CafeSettings } | null;
};

export function invalidateCafeSettingsCache() {
  globalForSettingsCache.__hpSettingsCache = null;
}

export async function getCafeSettingsServer(): Promise<CafeSettings> {
  const supabase = getSupabaseAdminClient();
  if (!supabase || !isSupabaseAdminConfigured()) {
    return getDevMemoryState().settings;
  }

  const cached = globalForSettingsCache.__hpSettingsCache;
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const { data, error } = await supabase
    .from("cafe_settings")
    .select("*")
    .eq("id", 1)
    .single();

  if (error || !data) {
    return getDevMemoryState().settings;
  }
  const normalized = {
    ...data,
    gst_rate: Number(data.gst_rate),
  } as CafeSettings;
  globalForSettingsCache.__hpSettingsCache = {
    expiresAt: Date.now() + SETTINGS_CACHE_TTL_MS,
    data: normalized,
  };
  return normalized;
}

export async function getTableGateState(
  tableCode: string,
  cookieToken?: string | null
): Promise<TableGateState | null> {
  const settings = await getCafeSettingsServer();
  const parsedToken = verifyTableSessionToken(cookieToken, tableCode);

  const supabase = getSupabaseAdminClient();
  if (!supabase || !isSupabaseAdminConfigured()) {
    const store = getDevMemoryState();
    const table = store.tables.get(tableCode);
    if (!table) return null;
    const secret = store.secrets.get(tableCode);
    let session: LiveTableSession | null = null;
    let hasActiveSession = false;

    if (parsedToken && table.active_session_id === parsedToken.sessionId) {
      const candidate = store.sessions.get(parsedToken.sessionId);
      if (
        candidate &&
        candidate.status !== "closed" &&
        candidate.token_version === parsedToken.tokenVersion
      ) {
        session = candidate;
        hasActiveSession = true;
      }
    }

    return {
      table,
      settings: {
        cafe_name: settings.cafe_name,
        cafe_slug: settings.cafe_slug,
        tagline: settings.tagline,
        require_pin: settings.require_pin,
        table_count: settings.table_count,
        currency_symbol: settings.currency_symbol,
        gst_enabled: settings.gst_enabled,
        gst_rate: settings.gst_rate,
        cgst_sgst_split: settings.cgst_sgst_split,
      },
      hasActiveSession,
      session,
      attemptsRemaining: secret
        ? Math.max(0, MAX_PIN_ATTEMPTS - secret.wrong_attempts)
        : MAX_PIN_ATTEMPTS,
    };
  }

  const [{ data: table }, { data: secret }] = await Promise.all([
    supabase
      .from("live_tables")
      .select("*")
      .eq("table_code", tableCode)
      .maybeSingle(),
    supabase
      .from("live_table_secrets")
      .select("wrong_attempts, is_locked")
      .eq("table_code", tableCode)
      .maybeSingle(),
  ]);

  if (!table) return null;

  let session: LiveTableSession | null = null;
  let hasActiveSession = false;

  if (parsedToken && table.active_session_id === parsedToken.sessionId) {
    const { data: sessionRow } = await supabase
      .from("live_table_sessions")
      .select("*")
      .eq("id", parsedToken.sessionId)
      .maybeSingle();

    if (
      sessionRow &&
      sessionRow.status !== "closed" &&
      sessionRow.token_version === parsedToken.tokenVersion
    ) {
      session = sessionRow as LiveTableSession;
      hasActiveSession = true;
    }
  }

  return {
    table: table as LiveTable,
    settings: {
      cafe_name: settings.cafe_name,
      cafe_slug: settings.cafe_slug,
      tagline: settings.tagline,
      require_pin: settings.require_pin,
      table_count: settings.table_count,
      currency_symbol: settings.currency_symbol,
      gst_enabled: settings.gst_enabled,
      gst_rate: settings.gst_rate,
      cgst_sgst_split: settings.cgst_sgst_split,
    },
    hasActiveSession,
    session,
    attemptsRemaining: secret
      ? Math.max(0, MAX_PIN_ATTEMPTS - (secret.wrong_attempts as number))
      : MAX_PIN_ATTEMPTS,
  };
}

async function ensureActiveTableSession(
  tableCode: string
): Promise<LiveTableSession> {
  const supabase = getSupabaseAdminClient();
  const now = new Date().toISOString();

  if (!supabase || !isSupabaseAdminConfigured()) {
    const store = getDevMemoryState();
    const table = store.tables.get(tableCode);
    if (!table) {
      throw new Error(`Unknown table ${tableCode}`);
    }
    if (table.active_session_id) {
      const existing = store.sessions.get(table.active_session_id);
      if (existing && existing.status !== "closed") {
        return existing;
      }
    }
    const created: LiveTableSession = {
      id: crypto.randomUUID(),
      table_code: tableCode,
      status: "active",
      token_version: 1,
      opened_at: now,
      bill_requested_at: null,
      closed_at: null,
    };
    store.sessions.set(created.id, created);
    table.active_session_id = created.id;
    table.status = "occupied";
    table.updated_at = now;
    return created;
  }

  const { data: tableRow } = await supabase
    .from("live_tables")
    .select("*")
    .eq("table_code", tableCode)
    .single();

  if (tableRow?.active_session_id) {
    const { data: existingSession } = await supabase
      .from("live_table_sessions")
      .select("*")
      .eq("id", tableRow.active_session_id)
      .maybeSingle();

    if (existingSession && existingSession.status !== "closed") {
      return existingSession as LiveTableSession;
    }
  }

  const { data: newSession, error: createError } = await supabase
    .from("live_table_sessions")
    .insert({
      table_code: tableCode,
      status: "active",
      token_version: 1,
    })
    .select("*")
    .single();

  if (createError || !newSession) {
    throw new Error("Unable to open table session.");
  }

  await supabase
    .from("live_tables")
    .update({
      active_session_id: newSession.id,
      status: "occupied",
    })
    .eq("table_code", tableCode);

  return newSession as LiveTableSession;
}

export async function joinOpenTableSession(tableCode: string): Promise<{
  ok: boolean;
  session?: LiveTableSession;
  message: string;
}> {
  const settings = await getCafeSettingsServer();
  if (settings.require_pin) {
    return {
      ok: false,
      message: "This cafe currently requires a table PIN.",
    };
  }
  const session = await ensureActiveTableSession(tableCode);
  return {
    ok: true,
    session,
    message: `Joined ${tableCode}.`,
  };
}

export async function verifyTablePin(params: {
  tableCode: string;
  candidatePin: string;
  clientIp: string;
}): Promise<PinVerificationResponse & { tokenVersion?: number; rateLimited?: boolean }> {
  const { tableCode, candidatePin, clientIp } = params;

  const rate = await checkPinEndpointRateLimit(clientIp, tableCode);
  if (!rate.allowed) {
    return {
      ok: false,
      locked: false,
      rateLimited: true,
      attemptsRemaining: 0,
      message: `Too many taps at once. Take a breath and try again in ${rate.retryAfterSeconds}s.`,
    };
  }

  if (!isValidPinFormat(candidatePin)) {
    return {
      ok: false,
      locked: false,
      attemptsRemaining: MAX_PIN_ATTEMPTS,
      message: "Enter all 4 digits from your counter PIN.",
    };
  }

  const supabase = getSupabaseAdminClient();
  const now = new Date().toISOString();

  if (!supabase || !isSupabaseAdminConfigured()) {
    const store = getDevMemoryState();
    const table = store.tables.get(tableCode);
    const secret = store.secrets.get(tableCode);
    if (!table || !secret) {
      return {
        ok: false,
        locked: false,
        attemptsRemaining: 0,
        message: "Table not found.",
      };
    }

    if (secret.is_locked || table.is_locked) {
      return {
        ok: false,
        locked: true,
        attemptsRemaining: 0,
        message:
          "Five misses put this table on pause. Wave at the counter for a fresh PIN.",
      };
    }

    const matches = verifyPinHash(tableCode, candidatePin, secret.pin_hash);
    if (!matches) {
      secret.wrong_attempts += 1;
      secret.updated_at = now;
      const remaining = Math.max(0, MAX_PIN_ATTEMPTS - secret.wrong_attempts);
      if (secret.wrong_attempts >= MAX_PIN_ATTEMPTS) {
        secret.is_locked = true;
        secret.locked_at = now;
        table.is_locked = true;
        table.updated_at = now;
        return {
          ok: false,
          locked: true,
          attemptsRemaining: 0,
          message:
            "Five misses put this table on pause. Wave at the counter for a fresh PIN.",
        };
      }
      return {
        ok: false,
        locked: false,
        attemptsRemaining: remaining,
        message: `Close, not quite. ${remaining} ${
          remaining === 1 ? "try" : "tries"
        } left before we pause this table.`,
      };
    }

    secret.wrong_attempts = 0;
    secret.is_locked = false;
    secret.locked_at = null;
    secret.updated_at = now;
    table.is_locked = false;

    const session = await ensureActiveTableSession(tableCode);
    return {
      ok: true,
      locked: false,
      attemptsRemaining: MAX_PIN_ATTEMPTS,
      message: `Welcome to ${tableCode}.`,
      sessionId: session.id,
      tokenVersion: session.token_version,
    };
  }

  const { data: secretRow } = await supabase
    .from("live_table_secrets")
    .select("*")
    .eq("table_code", tableCode)
    .maybeSingle();

  if (!secretRow) {
    return {
      ok: false,
      locked: false,
      attemptsRemaining: 0,
      message: "Table PIN is not configured yet. Ask the counter.",
    };
  }

  if (secretRow.is_locked) {
    return {
      ok: false,
      locked: true,
      attemptsRemaining: 0,
      message:
        "Five misses put this table on pause. Wave at the counter for a fresh PIN.",
    };
  }

  const matches = verifyPinHash(
    tableCode,
    candidatePin,
    secretRow.pin_hash as string
  );

  if (!matches) {
    const nextAttempts = (secretRow.wrong_attempts as number) + 1;
    const shouldLock = nextAttempts >= MAX_PIN_ATTEMPTS;
    const remaining = Math.max(0, MAX_PIN_ATTEMPTS - nextAttempts);

    await supabase
      .from("live_table_secrets")
      .update({
        wrong_attempts: nextAttempts,
        is_locked: shouldLock,
        locked_at: shouldLock ? now : null,
        updated_at: now,
      })
      .eq("table_code", tableCode);

    if (shouldLock) {
      await supabase
        .from("live_tables")
        .update({ is_locked: true })
        .eq("table_code", tableCode);
    }

    return {
      ok: false,
      locked: shouldLock,
      attemptsRemaining: remaining,
      message: shouldLock
        ? "Five misses put this table on pause. Wave at the counter for a fresh PIN."
        : `Close, not quite. ${remaining} ${
            remaining === 1 ? "try" : "tries"
          } left before we pause this table.`,
    };
  }

  await supabase
    .from("live_table_secrets")
    .update({
      wrong_attempts: 0,
      is_locked: false,
      locked_at: null,
      updated_at: now,
    })
    .eq("table_code", tableCode);

  await supabase
    .from("live_tables")
    .update({ is_locked: false })
    .eq("table_code", tableCode);

  const session = await ensureActiveTableSession(tableCode);

  return {
    ok: true,
    locked: false,
    attemptsRemaining: MAX_PIN_ATTEMPTS,
    message: `Welcome to ${tableCode}.`,
    sessionId: session.id,
    tokenVersion: session.token_version,
  };
}

export async function regenerateTablePin(
  tableCode: string
): Promise<{ tableCode: string; pin: string }> {
  const newPin = generateRandomPin();
  const pinHash = hashPin(tableCode, newPin);
  const now = new Date().toISOString();

  const supabase = getSupabaseAdminClient();
  if (!supabase || !isSupabaseAdminConfigured()) {
    const store = getDevMemoryState();
    const table = store.tables.get(tableCode);
    if (!table) throw new Error(`Unknown table ${tableCode}`);
    table.is_locked = false;
    table.updated_at = now;
    store.secrets.set(tableCode, {
      table_code: tableCode,
      pin_hash: pinHash,
      pin_plain: newPin,
      wrong_attempts: 0,
      is_locked: false,
      locked_at: null,
      updated_at: now,
    });
    return { tableCode, pin: newPin };
  }

  await supabase
    .from("live_table_secrets")
    .upsert({
      table_code: tableCode,
      pin_hash: pinHash,
      pin_plain: newPin,
      wrong_attempts: 0,
      is_locked: false,
      locked_at: null,
      updated_at: now,
    });

  await supabase
    .from("live_tables")
    .update({ is_locked: false })
    .eq("table_code", tableCode);

  return { tableCode, pin: newPin };
}

export async function closeTableSession(tableCode: string): Promise<{
  closedSessionId: string | null;
  newPin: string;
}> {
  const now = new Date().toISOString();
  const supabase = getSupabaseAdminClient();

  if (!supabase || !isSupabaseAdminConfigured()) {
    const store = getDevMemoryState();
    const table = store.tables.get(tableCode);
    if (!table) throw new Error(`Unknown table ${tableCode}`);

    const prevSessionId = table.active_session_id;
    if (prevSessionId) {
      const session = store.sessions.get(prevSessionId);
      if (session) {
        session.status = "closed";
        session.token_version += 1;
        session.closed_at = now;
      }
    }
    table.status = "free";
    table.active_session_id = null;
    table.is_locked = false;
    table.updated_at = now;

    const { pin } = await regenerateTablePin(tableCode);
    return { closedSessionId: prevSessionId, newPin: pin };
  }

  const { data: table } = await supabase
    .from("live_tables")
    .select("*")
    .eq("table_code", tableCode)
    .single();

  const prevSessionId = (table?.active_session_id as string | null) ?? null;
  if (prevSessionId) {
    const { data: sess } = await supabase
      .from("live_table_sessions")
      .select("token_version")
      .eq("id", prevSessionId)
      .maybeSingle();

    await supabase
      .from("live_table_sessions")
      .update({
        status: "closed",
        token_version: ((sess?.token_version as number | undefined) ?? 1) + 1,
        closed_at: now,
      })
      .eq("id", prevSessionId);
  }

  await supabase
    .from("live_tables")
    .update({
      status: "free",
      active_session_id: null,
      is_locked: false,
    })
    .eq("table_code", tableCode);

  const { pin } = await regenerateTablePin(tableCode);
  return { closedSessionId: prevSessionId, newPin: pin };
}

/**
 * Server-only admin snapshot joining `live_tables`, `live_table_secrets`, and active orders.
 * NEVER expose this to customer routes.
 */
export async function getAdminTablesSnapshot(): Promise<LiveTableAdminView[]> {
  const supabase = getSupabaseAdminClient();

  if (!supabase || !isSupabaseAdminConfigured()) {
    const store = getDevMemoryState();
    const tables = Array.from(store.tables.values()).sort(
      (a, b) => a.table_number - b.table_number
    );
    const ordersList = Array.from(store.orders.values());

    return tables.map((table) => {
      const secret = store.secrets.get(table.table_code);
      const activeOrders = table.active_session_id
        ? ordersList.filter((o) => o.session_id === table.active_session_id)
        : [];
      const runningTotal = activeOrders.reduce((s, o) => s + o.subtotal, 0);

      return {
        ...table,
        pin_plain: secret?.pin_plain ?? null,
        wrong_attempts: secret?.wrong_attempts ?? 0,
        locked_at: secret?.locked_at ?? null,
        running_total: Math.round(runningTotal * 100) / 100,
        active_orders_count: activeOrders.length,
      };
    });
  }

  const [{ data: tableRows }, { data: secretRows }, { data: orderRows }] =
    await Promise.all([
      supabase
        .from("live_tables")
        .select("*")
        .order("table_number", { ascending: true }),
      supabase
        .from("live_table_secrets")
        .select("table_code, pin_plain, wrong_attempts, locked_at"),
      supabase
        .from("live_orders")
        .select("session_id, subtotal"),
    ]);

  const secretMap = new Map(
    (secretRows ?? []).map((s) => [String(s.table_code), s])
  );
  const totalsBySession = new Map<string, { sum: number; count: number }>();
  for (const row of orderRows ?? []) {
    const sid = String(row.session_id);
    const prev = totalsBySession.get(sid) ?? { sum: 0, count: 0 };
    totalsBySession.set(sid, {
      sum: prev.sum + Number(row.subtotal),
      count: prev.count + 1,
    });
  }

  return ((tableRows ?? []) as LiveTable[]).map((table) => {
    const secret = secretMap.get(table.table_code);
    const totals = table.active_session_id
      ? totalsBySession.get(table.active_session_id)
      : undefined;

    return {
      ...table,
      pin_plain: (secret?.pin_plain as string | undefined) ?? null,
      wrong_attempts: Number(secret?.wrong_attempts ?? 0),
      locked_at: (secret?.locked_at as string | null | undefined) ?? null,
      running_total: Math.round((totals?.sum ?? 0) * 100) / 100,
      active_orders_count: totals?.count ?? 0,
    };
  });
}
