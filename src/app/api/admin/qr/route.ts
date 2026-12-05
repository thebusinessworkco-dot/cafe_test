import { NextResponse } from "next/server";
import { getAppUrl } from "@/lib/env";
import {
  detectLocalLanOrigin,
  generateTableQrList,
} from "@/lib/qr-generator";
import { requireAdminSession } from "@/lib/request-auth";
import { getCafeSettingsServer } from "@/lib/table-service";

export const dynamic = "force-dynamic";

function isLocalHostname(hostname: string): boolean {
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1" ||
    hostname === "[::1]"
  );
}

export async function GET(request: Request) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  const settings = await getCafeSettingsServer();
  const reqUrl = new URL(request.url);
  const overrideBase = reqUrl.searchParams.get("baseUrl")?.trim();
  const configuredAppUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();

  const detectedLanUrl = detectLocalLanOrigin(reqUrl.port || "3000");

  let baseUrl = reqUrl.origin || getAppUrl();
  let autoDetectedLan = false;

  if (overrideBase && /^https?:\/\/.+/.test(overrideBase)) {
    baseUrl = overrideBase.replace(/\/+$/, "");
  } else if (
    configuredAppUrl &&
    /^https?:\/\/.+/.test(configuredAppUrl) &&
    !isLocalHostname(new URL(configuredAppUrl).hostname)
  ) {
    baseUrl = configuredAppUrl.replace(/\/+$/, "");
  } else if (isLocalHostname(reqUrl.hostname)) {
    if (detectedLanUrl) {
      baseUrl = detectedLanUrl;
      autoDetectedLan = true;
    }
  }

  const qrs = await generateTableQrList({
    baseUrl,
    cafeSlug: settings.cafe_slug,
    tableCount: settings.table_count,
  });

  return NextResponse.json({
    baseUrl,
    autoDetectedLan,
    detectedLanUrl,
    cafeSlug: settings.cafe_slug,
    tables: qrs,
  });
}
