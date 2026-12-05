"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, Nfc, Printer, QrCode, RefreshCw, Wifi } from "lucide-react";
import type { TableQrEntry } from "@/lib/qr-generator";

export function QrNfcTab({ cafeName }: { cafeName: string }) {
  const [tables, setTables] = useState<TableQrEntry[]>([]);
  const [baseUrlInput, setBaseUrlInput] = useState("");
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
      tables?: TableQrEntry[];
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchQrData()
      .then((data) => {
        if (cancelled) return;
        setTables(data.tables ?? []);
        if (data.baseUrl) setBaseUrlInput(data.baseUrl);
        setAutoDetectedLan(Boolean(data.autoDetectedLan));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchQrData]);

  const handleApplyBaseUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!baseUrlInput.trim()) return;
    setLoading(true);
    try {
      const data = await fetchQrData(baseUrlInput.trim());
      setTables(data.tables ?? []);
      if (data.baseUrl) setBaseUrlInput(data.baseUrl);
      setAutoDetectedLan(Boolean(data.autoDetectedLan));
    } finally {
      setLoading(false);
    }
  };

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

      {/* Editable QR Base URL (solves localhost phone scan failure) */}
      <form
        onSubmit={handleApplyBaseUrl}
        className="card-paper space-y-2.5 rounded-2xl p-4 print:hidden"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="qr-base-url"
            className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-espresso"
          >
            <Wifi className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
            QR &amp; NFC Base URL
          </label>
          {autoDetectedLan && (
            <span className="rounded-full bg-sage/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-sage">
              Auto-switched from localhost to LAN IP for phones
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            id="qr-base-url"
            type="url"
            required
            value={baseUrlInput}
            onChange={(e) => setBaseUrlInput(e.target.value)}
            placeholder="http://192.168.1.8:3000 or https://your-cafe.vercel.app"
            className="min-h-11 flex-1 rounded-xl border border-espresso/20 bg-paper px-3.5 font-mono text-xs text-espresso focus:border-terracotta focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-terracotta px-4 text-xs font-semibold text-card hover:bg-terracotta-press"
          >
            <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
            Update QR Codes
          </button>
        </div>

        <p className="text-[11px] leading-relaxed text-roast">
          Phones cannot open <code className="font-mono">localhost</code>. Use
          your Wi-Fi IP (e.g. <code className="font-mono">http://192.168.x.x:3000</code>{" "}
          with phone &amp; PC on the same Wi-Fi) or your public Vercel / tunnel
          HTTPS URL.
        </p>
      </form>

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
