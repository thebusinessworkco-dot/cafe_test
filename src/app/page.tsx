import Link from "next/link";
import { ArrowUpRight, Coffee, QrCode, ShieldCheck } from "lucide-react";
import { getCafeSettingsServer } from "@/lib/table-service";
import { buildTablePath, getAllTableCodes } from "@/lib/table-utils";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const settings = await getCafeSettingsServer();
  const tables = getAllTableCodes(settings.table_count);

  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-between px-6 py-10">
      <header className="flex items-center justify-between border-b border-espresso/15 pb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-[14px_16px_12px_15px] border border-espresso/20 bg-card shadow-xs">
            <Coffee className="h-5 w-5 text-terracotta" strokeWidth={1.75} />
          </div>
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-espresso">
              {settings.cafe_name}
            </h1>
            <p className="text-xs text-roast">{settings.tagline}</p>
          </div>
        </div>

        <Link
          href="/admin"
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-espresso/20 bg-card px-4 text-xs font-semibold text-espresso transition-colors hover:bg-paper-deep"
        >
          <ShieldCheck className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
          Counter Admin
        </Link>
      </header>

      <section className="my-10 grid gap-6 md:grid-cols-[1.25fr_1fr] md:items-start">
        <div className="card-paper rounded-[26px_22px_28px_20px] p-7">
          <div className="inline-flex items-center gap-2 rounded-full bg-paper-deep px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-roast">
            <QrCode className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
            QR &amp; NFC Table Links
          </div>
          <h2 className="mt-4 font-display text-3xl font-semibold leading-tight tracking-tight text-espresso">
            Pull up a chair. Scan your table stand to order.
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-roast">
            Each oak table has its own NFC &amp; QR url under{" "}
            <code className="rounded bg-paper-deep px-1.5 py-0.5 font-mono text-xs text-espresso">
              /{settings.cafe_slug}/T1
            </code>{" "}
            through{" "}
            <code className="rounded bg-paper-deep px-1.5 py-0.5 font-mono text-xs text-espresso">
              T{settings.table_count}
            </code>
            . Tap a table below to preview the table gate.
          </p>

          <div className="receipt-divider my-6" />

          <div className="grid grid-cols-4 gap-2.5">
            {tables.map((code) => (
              <Link
                key={code}
                href={buildTablePath(code, settings.cafe_slug)}
                className="group flex min-h-12 items-center justify-between rounded-2xl border border-espresso/15 bg-paper px-3.5 py-2.5 font-mono text-sm font-semibold text-espresso transition-all hover:-translate-y-0.5 hover:border-terracotta hover:bg-card"
              >
                <span>{code}</span>
                <ArrowUpRight
                  className="h-3.5 w-3.5 text-crumb transition-colors group-hover:text-terracotta"
                  strokeWidth={1.75}
                />
              </Link>
            ))}
          </div>
        </div>

        <aside className="rounded-[22px_18px_24px_18px] border border-dashed border-espresso/25 bg-paper-deep/55 p-6">
          <p className="font-hand text-xl text-terracotta">
            Counter notes · {settings.cafe_name}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-roast">
            {settings.require_pin
              ? "Table PIN protection is ON. Guests enter the 4-digit counter PIN before joining their table's shared order session."
              : "Table PIN protection is currently OFF. Guests jump straight into their table menu."}
          </p>
          <div className="receipt-divider my-4" />
          <p className="font-mono text-[11px] text-crumb">
            {settings.address}
          </p>
        </aside>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-2 text-xs text-crumb">
        <span>Tables T1–T{settings.table_count} active</span>
        <span className="font-mono">Phase 1 · Foundation</span>
      </footer>
    </main>
  );
}
