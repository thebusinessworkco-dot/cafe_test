"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, Globe, Nfc, Printer, QrCode, RefreshCw, Wifi } from "lucide-react";
import type { TableQrEntry } from "@/lib/qr-generator";

const LOCAL_URL_STORAGE_KEY = "hp_qr_local_url";
const MAIN_URL_STORAGE_KEY = "hp_qr_main_url";
const DEFAULT_MAIN_URL = "https://cafe-test.thebusinesswork-co.workers.dev";
const DEFAULT_LOCAL_URL = "http://192.168.1.8:3000";

function normalizeOrigin(url: string): string {
  return url.trim().replace(/\/+$/, "");
}

export function QrNfcTab({ cafeName }: { cafeName: string }) {
  const [tables, setTables] = useState<TableQrEntry[]>([]);
  const [localUrlInput, setLocalUrlInput] = useState("");
  const [mainUrlInput, setMainUrlInput] = useState("");
  const [activeBaseUrl, setActiveBaseUrl] = useState("");
  const [autoDetectedLan, setAutoDetectedLan] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchQrData = useCallback(async (overrideUrl?: string) => {
    const qs = overrideUrl
      ? `?baseUrl=${encodeURIComponent(overrideUrl)}`
      : "";
    const res = await fetch(`/api/admin/qr${qs}`, { cache: "no-store" });
    return (await res.json()) as {
      baseUrl?: string;
      autoDetectedLan?: boolean;
      detectedLanUrl?: string | null;
      tables?: TableQrEntry[];
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchQrData()
      .then((data) => {
        if (cancelled) return;
        const storedLocal = window.localStorage.getItem(LOCAL_URL_STORAGE_KEY)?.trim();
        const storedMain = window.localStorage.getItem(MAIN_URL_STORAGE_KEY)?.trim();
        const serverBase = data.baseUrl ? normalizeOrigin(data.baseUrl) : "";
        const serverLooksPublic =
          serverBase.startsWith("https://") ||
          (Boolean(serverBase) &&
            !serverBase.includes("localhost") &&
            !serverBase.includes("127.0.0.1") &&
            !/^http:\/\/(192\.168\.|10\.|172\.)/.test(serverBase));

        const resolvedLocal =
          storedLocal ||
          data.detectedLanUrl ||
          (!serverLooksPublic && serverBase ? serverBase : DEFAULT_LOCAL_URL);
        const resolvedMain =
          storedMain ||
          (serverLooksPublic && serverBase ? serverBase : DEFAULT_MAIN_URL);

        setTables(data.tables ?? []);
        setLocalUrlInput(resolvedLocal);
        setMainUrlInput(resolvedMain);
        setActiveBaseUrl(serverBase || resolvedMain);
        setAutoDetectedLan(Boolean(data.autoDetectedLan));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchQrData]);

  const applyBaseUrl = async (rawUrl: string) => {
    const normalized = normalizeOrigin(rawUrl);
    if (!normalized) return;
    setLoading(true);
    try {
      const data = await fetchQrData(normalized);
      setTables(data.tables ?? []);
      const applied = data.baseUrl ? normalizeOrigin(data.baseUrl) : normalized;
      setActiveBaseUrl(applied);
      setAutoDetectedLan(Boolean(data.autoDetectedLan));
    } finally {
      setLoading(false);
    }
  };

  const handleLocalChange = (val: string) => {
    setLocalUrlInput(val);
    window.localStorage.setItem(LOCAL_URL_STORAGE_KEY, val);
  };

  const handleMainChange = (val: string) => {
    setMainUrlInput(val);
    window.localStorage.setItem(MAIN_URL_STORAGE_KEY, val);
  };

  const isLocalActive =
    Boolean(activeBaseUrl) &&
    normalizeOrigin(localUrlInput) === normalizeOrigin(activeBaseUrl);
  const isMainActive =
    Boolean(activeBaseUrl) &&
    normalizeOrigin(mainUrlInput) === normalizeOrigin(activeBaseUrl);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h2 className="font-display text-xl font-semibold text-espresso">
            Printable QR Table Stands &amp; NFC Tags
          </h2>
          <p className="text-xs text-roast">
            Print these table tents or encode the same URL onto NTAG215 NFC stickers.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-12 items-center gap-2 rounded-full bg-espresso px-5 text-xs font-semibold text-card hover:bg-terracotta"
        >
          <Printer className="h-4 w-4" strokeWidth={1.75} />
          Print All 8 Table Cards
        </button>
      </div>

      {/* Dual QR & NFC Base URL Slots (Local Wi-Fi + Main URL) */}
      <div className="card-paper space-y-3 rounded-2xl p-4 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-espresso">
            <QrCode className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
            QR &amp; NFC Base URL (Quick Switch)
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {autoDetectedLan && (
              <span className="rounded-full bg-sage/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-sage">
                Auto-switched from localhost to LAN IP
              </span>
            )}
            {activeBaseUrl && (
              <span className="rounded-full bg-espresso/8 px-2.5 py-0.5 font-mono text-[10px] font-medium text-roast">
                Active: {activeBaseUrl}
              </span>
            )}
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {/* Slot 1: Local Wi-Fi URL */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void applyBaseUrl(localUrlInput);
            }}
            className={`space-y-2 rounded-xl border p-3 transition-colors ${
              isLocalActive
                ? "border-terracotta/55 bg-terracotta/5"
                : "border-espresso/15 bg-paper"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="qr-local-url"
                className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-espresso"
              >
                <Wifi className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
                1. Local Wi-Fi URL
              </label>
              {isLocalActive && (
                <span className="rounded-full bg-sage/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-sage">
                  Active
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <input
                id="qr-local-url"
                type="url"
                required
                value={localUrlInput}
                onChange={(e) => handleLocalChange(e.target.value)}
                placeholder="http://192.168.1.8:3000"
                className="min-h-10 min-w-0 flex-1 rounded-xl border border-espresso/20 bg-card px-3 font-mono text-xs text-espresso focus:border-terracotta focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading}
                className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                  isLocalActive
                    ? "bg-espresso text-card"
                    : "bg-terracotta text-card hover:bg-terracotta-press"
                }`}
              >
                <RefreshCw className="h-3 w-3" strokeWidth={1.75} />
                Use Local
              </button>
            </div>
          </form>

          {/* Slot 2: Main Public URL */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void applyBaseUrl(mainUrlInput);
            }}
            className={`space-y-2 rounded-xl border p-3 transition-colors ${
              isMainActive
                ? "border-terracotta/55 bg-terracotta/5"
                : "border-espresso/15 bg-paper"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="qr-main-url"
                className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-espresso"
              >
                <Globe className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
                2. Main Public URL
              </label>
              {isMainActive && (
                <span className="rounded-full bg-sage/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-sage">
                  Active
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <input
                id="qr-main-url"
                type="url"
                required
                value={mainUrlInput}
                onChange={(e) => handleMainChange(e.target.value)}
                placeholder="https://cafe-test.thebusinesswork-co.workers.dev"
                className="min-h-10 min-w-0 flex-1 rounded-xl border border-espresso/20 bg-card px-3 font-mono text-xs text-espresso focus:border-terracotta focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading}
                className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                  isMainActive
                    ? "bg-espresso text-card"
                    : "bg-terracotta text-card hover:bg-terracotta-press"
                }`}
              >
                <RefreshCw className="h-3 w-3" strokeWidth={1.75} />
                Use Main
              </button>
            </div>
          </form>
        </div>

        <p className="text-[11px] leading-relaxed text-roast">
          Dono URLs saved rehte hain: testing ke liye{" "}
          <strong className="text-espresso">Use Local</strong> dabao, aur live
          customers ke QR stands print karne ke liye{" "}
          <strong className="text-espresso">Use Main</strong> dabao.
        </p>
      </div>

      {/* NFC Instructions Card */}
      <div className="rounded-2xl border border-dashed border-espresso/25 bg-paper-deep/55 p-5 print:hidden">
        <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-terracotta">
          <Nfc className="h-4 w-4" strokeWidth={1.75} />
          NFC Stand Setup (NTAG213 / NTAG215)
        </div>
        <ol className="mt-2.5 list-inside list-decimal space-y-1 text-xs leading-relaxed text-roast">
          <li>
            Install <strong>NFC Tools</strong> on iOS or Android.
          </li>
          <li>
            Tap <strong>Write → Add a record → URL / URI</strong> and paste the
            exact table URL shown below each QR code (e.g.{" "}
            <code className="rounded bg-card px-1 font-mono text-espresso">
              {tables[0]?.url ?? "/hearth-and-pour/T1"}
            </code>
            ).
          </li>
          <li>
            Hold your phone against the wooden table stand sticker to program it,
            then lock/protect if desired.
          </li>
        </ol>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 py-10 text-sm text-roast">
          <QrCode className="h-4 w-4 animate-pulse text-terracotta" />
          Generating crisp table QR codes...
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {tables.map((entry) => (
            <div
              key={entry.tableCode}
              className="card-paper flex flex-col items-center rounded-2xl p-5 text-center break-inside-avoid"
            >
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-terracotta">
                {cafeName}
              </span>
              <h3 className="mt-1 font-display text-2xl font-bold text-espresso">
                Table {entry.tableCode}
              </h3>

              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={entry.dataUrl}
                alt={`QR code for ${entry.tableCode}`}
                className="my-3 h-40 w-40 rounded-xl border border-espresso/12"
              />

              <p className="w-full truncate font-mono text-[10px] text-roast">
                {entry.url}
              </p>
              <p className="mt-1 font-hand text-base text-espresso">
                Scan or tap NFC to order
              </p>

              <a
                href={entry.dataUrl}
                download={`${entry.tableCode}-qr.png`}
                className="mt-3 inline-flex min-h-10 items-center gap-1.5 rounded-full border border-espresso/20 bg-paper px-4 text-xs font-semibold text-espresso hover:bg-paper-deep print:hidden"
              >
                <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                Save PNG
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
