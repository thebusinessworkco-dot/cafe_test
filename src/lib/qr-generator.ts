import os from "os";
import QRCode from "qrcode";
import { buildTablePath, getAllTableCodes } from "@/lib/table-utils";

export interface TableQrEntry {
  tableCode: string;
  url: string;
  dataUrl: string;
}

/**
 * Detects a reachable non-loopback LAN IPv4 address (e.g., 192.168.x.x)
 * so phones scanning QR codes on the same Wi-Fi aren't sent to `localhost`.
 */
export function detectLocalLanOrigin(port: string = "3000"): string | null {
  const nets = os.networkInterfaces();
  const candidates: string[] = [];

  for (const entries of Object.values(nets)) {
    if (!entries) continue;
    for (const net of entries) {
      if (
        net.family === "IPv4" &&
        !net.internal &&
        !net.address.startsWith("169.254.")
      ) {
        candidates.push(net.address);
      }
    }
  }

  const preferred =
    candidates.find((ip) => ip.startsWith("192.168.")) ??
    candidates.find((ip) => ip.startsWith("10.")) ??
    candidates[0];

  if (!preferred) return null;
  const portSuffix = port && port !== "80" && port !== "443" ? `:${port}` : "";
  return `http://${preferred}${portSuffix}`;
}

export async function generateTableQrList(params: {
  baseUrl: string;
  cafeSlug: string;
  tableCount?: number;
}): Promise<TableQrEntry[]> {
  const cleanBase = params.baseUrl.replace(/\/+$/, "");
  const tableCodes = getAllTableCodes(params.tableCount ?? 8);

  return Promise.all(
    tableCodes.map(async (tableCode) => {
      const url = `${cleanBase}${buildTablePath(tableCode, params.cafeSlug)}`;
      const dataUrl = await QRCode.toDataURL(url, {
        width: 360,
        margin: 2,
        color: {
          dark: "#231914",
          light: "#FAF6EE",
        },
        errorCorrectionLevel: "M",
      });
      return { tableCode, url, dataUrl };
    })
  );
}
