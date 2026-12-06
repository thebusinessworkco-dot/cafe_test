"use client";

import { useEffect, useState } from "react";
import { Globe } from "lucide-react";
import { CustomerMenuWorkspace } from "@/components/customer/CustomerMenuWorkspace";
import {
  persistLanguagePreference,
  TABLE_GATE_COPY,
  type CafeLanguage,
} from "@/lib/i18n";
import { hapticTap } from "@/lib/haptics";
import type { TableCartView } from "@/lib/order-service";
import type {
  BillSummary,
  CafeSettings,
  Category,
  LiveOrder,
  MenuItem,
} from "@/types/cafe";

interface TableSessionShellProps {
  tableCode: string;
  tableStatus: string;
  sessionId: string;
  autoJoinRequired: boolean;
  initialLanguage?: CafeLanguage | null;
  settings: Pick<
    CafeSettings,
    | "cafe_name"
    | "cafe_slug"
    | "tagline"
    | "currency_symbol"
    | "gst_enabled"
    | "gst_rate"
    | "cgst_sgst_split"
  >;
  categories: Category[];
  items: MenuItem[];
  initialCart: TableCartView;
  initialOrders: LiveOrder[];
  initialBillPreview: BillSummary;
}

export function TableSessionShell({
  tableCode,
  tableStatus,
  sessionId,
  autoJoinRequired,
  initialLanguage = null,
  settings,
  categories,
  items,
  initialCart,
  initialOrders,
  initialBillPreview,
}: TableSessionShellProps) {
  const [selectedLang, setSelectedLang] = useState<CafeLanguage | null>(
    initialLanguage
  );

  useEffect(() => {
    if (!autoJoinRequired) return;
    void fetch(`/api/tables/${tableCode}/session`, {
      method: "POST",
      credentials: "same-origin",
    });
  }, [autoJoinRequired, tableCode]);

  if (!selectedLang) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-between px-5 py-7">
        <header className="flex items-start justify-between">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-crumb">
              Table Stand
            </p>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-espresso">
              {settings.cafe_name}
            </h1>
            <p className="mt-0.5 text-xs text-roast">{settings.tagline}</p>
          </div>
          <div className="rounded-2xl border border-espresso/20 bg-paper-deep px-3.5 py-2 text-center shadow-xs">
            <span className="block font-mono text-[10px] uppercase tracking-wider text-roast">
              Table
            </span>
            <span className="font-mono text-lg font-semibold text-terracotta">
              {tableCode}
            </span>
          </div>
        </header>

        <section className="card-paper relative my-6 rounded-3xl p-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-espresso/15 bg-paper-deep px-3 py-1">
            <Globe className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
            <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-espresso">
              Language / भाषा
            </span>
          </div>

          <h2 className="mt-4 font-display text-xl font-semibold text-espresso">
            Choose your language / अपनी भाषा चुनें
          </h2>
          <p className="mt-1.5 text-sm leading-snug text-roast">
            Select English or Hindi to view the menu.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-3">
            <button
              type="button"
              onClick={() => {
                hapticTap();
                persistLanguagePreference("en");
                setSelectedLang("en");
              }}
              className="flex items-center justify-between rounded-2xl border-2 border-espresso/18 bg-paper px-5 py-4 text-left shadow-[0_2px_0_rgba(35,25,20,0.12)] transition-colors hover:border-terracotta hover:bg-paper-deep"
            >
              <div>
                <span className="block font-display text-lg font-semibold text-espresso">
                  {TABLE_GATE_COPY.en.englishLabel}
                </span>
                <span className="block text-xs text-roast">
                  {TABLE_GATE_COPY.en.englishSub}
                </span>
              </div>
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-terracotta">
                EN →
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                hapticTap();
                persistLanguagePreference("hi");
                setSelectedLang("hi");
              }}
              className="flex items-center justify-between rounded-2xl border-2 border-espresso/18 bg-paper px-5 py-4 text-left shadow-[0_2px_0_rgba(35,25,20,0.12)] transition-colors hover:border-terracotta hover:bg-paper-deep"
            >
              <div>
                <span className="block font-display text-lg font-semibold text-espresso">
                  {TABLE_GATE_COPY.hi.hindiLabel}
                </span>
                <span className="block text-xs text-roast">
                  {TABLE_GATE_COPY.hi.hindiSub}
                </span>
              </div>
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-terracotta">
                HI →
              </span>
            </button>
          </div>
        </section>

        <footer className="text-center text-xs text-crumb">
          {settings.cafe_name} · Table {tableCode}
        </footer>
      </main>
    );
  }

  return (
    <CustomerMenuWorkspace
      tableCode={tableCode}
      sessionId={sessionId}
      initialTableStatus={tableStatus}
      initialLanguage={selectedLang}
      initialSettings={settings}
      initialCategories={categories}
      initialItems={items}
      initialCart={initialCart}
      initialOrders={initialOrders}
      initialBillPreview={initialBillPreview}
    />
  );
}
