const DEV_FALLBACK_SESSION_SECRET =
  "hearth-and-pour-dev-only-session-secret-do-not-use-in-prod-32bytes";
const DEV_FALLBACK_PIN_PEPPER =
  "hearth-and-pour-dev-only-pin-pepper-do-not-use-in-prod-32bytes";

export function getCafeSlug(): string {
  return (process.env.NEXT_PUBLIC_CAFE_SLUG || "hearth-and-pour").trim();
}

export function getCafeName(): string {
  return (process.env.NEXT_PUBLIC_CAFE_NAME || "Hearth & Pour").trim();
}

export function getDefaultTableCount(): number {
  return 8;
}

export function getAppUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(
    /\/+$/,
    ""
  );
}

export function getSupabaseUrl(): string | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  return url && url.startsWith("http") ? url : null;
}

export function getSupabaseAnonKey(): string | null {
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  return key && key.length > 20 ? key : null;
}

export function getSupabaseServiceRoleKey(): string | null {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return key && key.length > 20 ? key : null;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(getSupabaseUrl() && getSupabaseAnonKey());
}

export function isSupabaseAdminConfigured(): boolean {
  return Boolean(getSupabaseUrl() && getSupabaseServiceRoleKey());
}

export function getSessionSigningSecret(): string {
  const configured = process.env.SESSION_SIGNING_SECRET?.trim();
  if (configured && configured.length >= 32) {
    return configured;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "SESSION_SIGNING_SECRET must be set (>= 32 chars) in production."
    );
  }
  return DEV_FALLBACK_SESSION_SECRET;
}

export function getPinHashPepper(): string {
  const configured = process.env.PIN_HASH_PEPPER?.trim();
  if (configured && configured.length >= 32) {
    return configured;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "PIN_HASH_PEPPER must be set (>= 32 chars) in production."
    );
  }
  return DEV_FALLBACK_PIN_PEPPER;
}

export function getGoogleSheetsSpreadsheetId(): string | null {
  const id = process.env.GOOGLE_SHEETS_SPREADSHEET_ID?.trim();
  return id && id.length > 5 ? id : null;
}

export function getGoogleServiceAccountEmail(): string | null {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim();
  return email && email.includes("@") ? email : null;
}

export function getGoogleServiceAccountPrivateKey(): string | null {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.trim();
  if (!raw || !raw.includes("PRIVATE KEY")) return null;
  return raw.replace(/\\n/g, "\n");
}

export function isGoogleSheetsConfigured(): boolean {
  return Boolean(
    getGoogleSheetsSpreadsheetId() &&
      getGoogleServiceAccountEmail() &&
      getGoogleServiceAccountPrivateKey()
  );
}
