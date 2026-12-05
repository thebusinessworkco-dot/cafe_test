"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Coffee,
  Download,
  Gift,
  MessageCircle,
  Printer,
  Receipt,
  UserCheck,
  UserPlus,
  X,
} from "lucide-react";
import {
  addTwoMonths,
  formatDisplayDate,
  isLoyaltyExpired,
} from "@/lib/loyalty";
import {
  calculateBillSummary,
  calculateFreeCoffeeDiscount,
} from "@/lib/pricing";
import type {
  CafeSettings,
  CustomerProfile,
  GeneratedInvoice,
  LiveOrder,
  LiveTableAdminView,
  MenuItem,
} from "@/types/cafe";

interface BillingInvoiceModalProps {
  table: LiveTableAdminView | null;
  orders: LiveOrder[];
  menuItems: MenuItem[];
  settings: CafeSettings;
  onClose: () => void;
  onSettled: () => Promise<void>;
}

function StampProgress({ stamps }: { stamps: number }) {
  return (
    <div className="flex items-center gap-1.5" aria-label={`${stamps} of 5 stamps`}>
      {[1, 2, 3, 4, 5].map((idx) => {
        const filled = idx <= stamps;
        return (
          <div
            key={idx}
            className={`flex h-7 w-7 items-center justify-center rounded-full border text-xs ${
              filled
                ? "border-terracotta bg-terracotta text-card"
                : "border-espresso/20 bg-paper text-crumb"
            }`}
          >
            <Coffee className="h-3.5 w-3.5" strokeWidth={1.9} />
          </div>
        );
      })}
      <span className="ml-1 font-mono text-xs font-semibold text-espresso">
        {stamps}/5
      </span>
    </div>
  );
}

export function BillingInvoiceModal({
  table,
  orders,
  menuItems,
  settings,
  onClose,
  onSettled,
}: BillingInvoiceModalProps) {
  const [mobile, setMobile] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupResult, setLookupResult] = useState<{
    found: boolean;
    customer: CustomerProfile | null;
    eligibleForFreeCoffee: boolean;
  } | null>(null);

  const [applyFreeCoffee, setApplyFreeCoffee] = useState(false);
  const [settling, setSettling] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [invoice, setInvoice] = useState<GeneratedInvoice | null>(null);

  const tableOrders = useMemo(() => {
    if (!table?.active_session_id) return [];
    return orders.filter((o) => o.session_id === table.active_session_id);
  }, [orders, table]);

  const allItems = useMemo(
    () => tableOrders.flatMap((o) => o.items_snapshot),
    [tableOrders]
  );

  const coffeeIds = useMemo(
    () =>
      new Set(
        menuItems.filter((i) => i.procedural_type === "coffee").map((i) => i.id)
      ),
    [menuItems]
  );

  const handleMobileChange = (value: string) => {
    setMobile(value);
    const digits = value.replace(/\D/g, "");
    if (digits.length < 8) {
      setLookupResult(null);
      setApplyFreeCoffee(false);
      setLookupLoading(false);
    } else {
      setLookupLoading(true);
    }
  };

  // Real-time customer lookup in Google Sheets as manager types mobile
  useEffect(() => {
    const digits = mobile.replace(/\D/g, "");
    if (digits.length < 8) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/admin/customers?mobile=${encodeURIComponent(digits)}`
        );
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          found: boolean;
          customer: CustomerProfile | null;
          eligibleForFreeCoffee: boolean;
        };
        if (cancelled) return;
        setLookupResult(data);
        if (data.customer?.name) {
          setCustomerName(data.customer.name);
        }
        setApplyFreeCoffee(data.eligibleForFreeCoffee);
      } finally {
        if (!cancelled) setLookupLoading(false);
      }
    }, 260);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [mobile]);

  if (!table) return null;

  const subtotal = allItems.reduce((s, i) => s + i.line_total, 0);
  const potentialDiscount =
    lookupResult?.eligibleForFreeCoffee && applyFreeCoffee
      ? calculateFreeCoffeeDiscount(allItems, coffeeIds)
      : 0;

  const previewBill = calculateBillSummary({
    subtotal,
    discount: potentialDiscount,
    settings,
  });

  const handleSettle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (settling) return;
    setSettling(true);
    setErrorMsg(null);

    try {
      const res = await fetch(`/api/admin/tables/${table.table_code}/settle`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mobile: mobile.trim(),
          customerName: customerName.trim(),
          applyFreeCoffee,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        invoice?: GeneratedInvoice;
      };
      if (!res.ok || !data.invoice) {
        setErrorMsg(data.error || "Could not settle table bill.");
        setSettling(false);
        return;
      }
      setInvoice(data.invoice);
      setSettling(false);
      await onSettled();
    } catch {
      setErrorMsg("Network error while recording bill.");
      setSettling(false);
    }
  };

  const handleCloseEmptyTable = async () => {
    setSettling(true);
    await fetch(`/api/admin/tables/${table.table_code}/close`, {
      method: "POST",
    });
    setSettling(false);
    await onSettled();
    onClose();
  };

  const buildWhatsappHref = (inv: GeneratedInvoice) => {
    const cleanDigits = inv.customer.mobile.replace(/\D/g, "");
    const phone = cleanDigits.length === 10 ? `91${cleanDigits}` : cleanDigits;
    const lines = [
      `*${inv.cafeName}* — Receipt ${inv.invoiceNumber}`,
      `Table: ${inv.tableCode} | Guest: ${inv.customer.name}`,
      "",
      ...inv.items.map(
        (i) => `${i.quantity}x ${i.name} — ${inv.currencySymbol}${i.line_total}`
      ),
      "",
      `Subtotal: ${inv.currencySymbol}${inv.bill.subtotal}`,
      ...(inv.bill.discount > 0
        ? [`Loyalty Free Coffee: -${inv.currencySymbol}${inv.bill.discount}`]
        : []),
      ...(inv.bill.gstAmount > 0
        ? [`GST (${inv.bill.gstRate}%): ${inv.currencySymbol}${inv.bill.gstAmount}`]
        : []),
      `*Grand Total: ${inv.currencySymbol}${inv.bill.grandTotal}*`,
      `Date: ${formatDisplayDate(inv.issuedAt.slice(0, 10))} | Stamps: ${inv.customer.stamps}/5${inv.customer.stamps > 0 ? ` (Valid till ${formatDisplayDate(addTwoMonths(inv.customer.last_visit_date || inv.issuedAt.slice(0, 10)))})` : ""}`,
      ...(inv.loyaltyMessage ? ["", inv.loyaltyMessage] : []),
      "",
      inv.invoiceFooter,
    ];
    return `https://wa.me/${phone}?text=${encodeURIComponent(lines.join("\n"))}`;
  };

  const handleDownloadReceipt = (inv: GeneratedInvoice) => {
    const content = [
      inv.cafeName.toUpperCase(),
      inv.address,
      `GSTIN: ${inv.gstin}`,
      "----------------------------------------",
      `Invoice: ${inv.invoiceNumber}`,
      `Date: ${new Date(inv.issuedAt).toLocaleString()}`,
      `Table: ${inv.tableCode}`,
      `Guest: ${inv.customer.name} (${inv.customer.mobile})`,
      "----------------------------------------",
      ...inv.items.map(
        (i) =>
          `${i.quantity}x ${i.name}${
            i.addons.length ? ` (+${i.addons.map((a) => a.name).join(", ")})` : ""
          } : ${inv.currencySymbol}${i.line_total}`
      ),
      "----------------------------------------",
      `Subtotal: ${inv.currencySymbol}${inv.bill.subtotal}`,
      ...(inv.bill.discount > 0
        ? [`Free Coffee Discount: -${inv.currencySymbol}${inv.bill.discount}`]
        : []),
      ...(inv.bill.gstAmount > 0
        ? [
            inv.bill.cgstAmount > 0
              ? `CGST (${inv.bill.gstRate / 2}%): ${inv.currencySymbol}${inv.bill.cgstAmount}\nSGST (${inv.bill.gstRate / 2}%): ${inv.currencySymbol}${inv.bill.sgstAmount}`
              : `GST (${inv.bill.gstRate}%): ${inv.currencySymbol}${inv.bill.gstAmount}`,
          ]
        : []),
      `GRAND TOTAL: ${inv.currencySymbol}${inv.bill.grandTotal}`,
      `Loyalty Stamps: ${inv.customer.stamps}/5 (Total visits: ${inv.customer.total_visits})`,
      ...(inv.customer.stamps > 0
        ? [
            `Stamps Valid Till: ${formatDisplayDate(addTwoMonths(inv.customer.last_visit_date || inv.issuedAt.slice(0, 10)))}`,
          ]
        : []),
      ...(inv.loyaltyMessage ? [inv.loyaltyMessage] : []),
      "----------------------------------------",
      inv.invoiceFooter,
    ].join("\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${inv.invoiceNumber}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/50 p-4 backdrop-blur-[2px] print:static print:bg-transparent print:p-0"
      role="dialog"
      aria-modal="true"
    >
      <div className="card-paper max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-3xl p-6 print:max-h-none print:border-none print:shadow-none">
        {invoice ? (
          /* PRINTABLE INVOICE VIEW */
          <div className="space-y-4">
            <div className="flex items-center justify-between print:hidden">
              <span className="rounded-full bg-sage/15 px-3 py-1 font-mono text-xs font-semibold text-sage">
                Bill Settled &amp; Recorded to Sheets
              </span>
              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-espresso/15 bg-paper text-espresso"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <div className="rounded-2xl border border-espresso/15 bg-paper p-5 print:border-none print:bg-white print:p-0">
              <div className="text-center">
                <h2 className="font-display text-2xl font-bold text-espresso">
                  {invoice.cafeName}
                </h2>
                <p className="mt-0.5 text-xs text-roast">{invoice.address}</p>
                {invoice.gstin && (
                  <p className="font-mono text-[11px] text-crumb">
                    GSTIN: {invoice.gstin}
                  </p>
                )}
              </div>

              <div className="receipt-divider my-3.5" />

              <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px] text-roast">
                <span>Invoice: {invoice.invoiceNumber}</span>
                <span className="text-right">Table: {invoice.tableCode}</span>
                <span>
                  Date: {formatDisplayDate(invoice.issuedAt.slice(0, 10))}
                </span>
                <span className="text-right">
                  {new Date(invoice.issuedAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
                <span>Guest: {invoice.customer.name}</span>
                <span className="text-right">{invoice.customer.mobile}</span>
              </div>

              <div className="receipt-divider my-3.5" />

              <ul className="space-y-2 text-sm">
                {invoice.items.map((line, idx) => (
                  <li key={idx} className="flex justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-semibold text-terracotta">
                        {line.quantity}×{" "}
                      </span>
                      <span className="font-medium text-espresso">
                        {line.name}
                      </span>
                      {line.addons.length > 0 && (
                        <p className="pl-5 text-xs text-roast">
                          + {line.addons.map((a) => a.name).join(", ")}
                        </p>
                      )}
                    </div>
                    <span className="font-mono text-xs font-semibold tabular-nums text-espresso">
                      {invoice.currencySymbol}
                      {line.line_total}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="receipt-divider my-3.5" />

              <div className="space-y-1 text-xs">
                <div className="flex justify-between text-roast">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums">
                    {invoice.currencySymbol}
                    {invoice.bill.subtotal}
                  </span>
                </div>
                {invoice.bill.discount > 0 && (
                  <div className="flex justify-between font-semibold text-sage">
                    <span>6th Visit Free Coffee</span>
                    <span className="font-mono tabular-nums">
                      -{invoice.currencySymbol}
                      {invoice.bill.discount}
                    </span>
                  </div>
                )}
                {invoice.bill.gstAmount > 0 &&
                  (invoice.bill.cgstAmount > 0 ? (
                    <>
                      <div className="flex justify-between text-roast">
                        <span>CGST ({invoice.bill.gstRate / 2}%)</span>
                        <span className="font-mono tabular-nums">
                          {invoice.currencySymbol}
                          {invoice.bill.cgstAmount}
                        </span>
                      </div>
                      <div className="flex justify-between text-roast">
                        <span>SGST ({invoice.bill.gstRate / 2}%)</span>
                        <span className="font-mono tabular-nums">
                          {invoice.currencySymbol}
                          {invoice.bill.sgstAmount}
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="flex justify-between text-roast">
                      <span>GST ({invoice.bill.gstRate}%)</span>
                      <span className="font-mono tabular-nums">
                        {invoice.currencySymbol}
                        {invoice.bill.gstAmount}
                      </span>
                    </div>
                  ))}
                <div className="receipt-divider my-2" />
                <div className="flex justify-between text-base font-bold text-espresso">
                  <span>Grand Total</span>
                  <span className="font-display text-xl text-terracotta tabular-nums">
                    {invoice.currencySymbol}
                    {invoice.bill.grandTotal}
                  </span>
                </div>
              </div>

              {/* Loyalty Stamp Card */}
              <div className="mt-4 rounded-xl border border-dashed border-espresso/20 bg-paper-deep/55 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold uppercase text-roast">
                    Loyalty Stamps · Visit #{invoice.customer.total_visits}
                  </span>
                  <StampProgress stamps={invoice.customer.stamps} />
                </div>
                {invoice.customer.stamps > 0 && (
                  <p className="mt-1.5 font-mono text-[11px] text-roast">
                    Valid till:{" "}
                    <strong className="text-espresso">
                      {formatDisplayDate(
                        addTwoMonths(
                          invoice.customer.last_visit_date ||
                            invoice.issuedAt.slice(0, 10)
                        )
                      )}
                    </strong>{" "}
                    (2 months from visit)
                  </p>
                )}
                {invoice.loyaltyMessage && (
                  <p className="mt-2 font-hand text-lg font-semibold text-terracotta">
                    {invoice.loyaltyMessage}
                  </p>
                )}
              </div>

              <p className="mt-4 text-center font-hand text-base text-roast">
                {invoice.invoiceFooter}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-espresso px-3 text-xs font-semibold text-card hover:bg-terracotta"
              >
                <Printer className="h-3.5 w-3.5" />
                Print / PDF
              </button>
              <button
                type="button"
                onClick={() => handleDownloadReceipt(invoice)}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-espresso/20 bg-paper px-3 text-xs font-semibold text-espresso hover:bg-paper-deep"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </button>
              <a
                href={buildWhatsappHref(invoice)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-sage px-3 text-xs font-semibold text-card hover:opacity-90"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </a>
            </div>
          </div>
        ) : (
          /* PRE-SETTLEMENT BILLING & LOYALTY LOOKUP FORM */
          <form onSubmit={handleSettle} className="space-y-4">
            <div className="flex items-center justify-between border-b border-espresso/12 pb-3">
              <div>
                <span className="font-mono text-[11px] uppercase tracking-wider text-terracotta">
                  Counter Billing · {table.table_code}
                </span>
                <h2 className="font-display text-2xl font-semibold text-espresso">
                  Customer &amp; Settlement
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-espresso/15 bg-paper text-espresso"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            {allItems.length === 0 ? (
              <div className="space-y-4">
                <p className="rounded-2xl bg-paper-deep/65 p-4 text-sm text-roast">
                  Table {table.table_code} has an open session with no placed
                  orders yet. You can free this table directly.
                </p>
                <button
                  type="button"
                  disabled={settling}
                  onClick={handleCloseEmptyTable}
                  className="flex min-h-12 w-full items-center justify-center rounded-full bg-espresso text-sm font-semibold text-card"
                >
                  {settling ? "Closing..." : `Free Table ${table.table_code}`}
                </button>
              </div>
            ) : (
              <>
                <div>
                  <label
                    htmlFor="billing-mobile"
                    className="block font-mono text-[11px] uppercase tracking-wider text-roast"
                  >
                    1. Customer Mobile (lookup in Google Sheets)
                  </label>
                  <input
                    id="billing-mobile"
                    type="tel"
                    required
                    value={mobile}
                    onChange={(e) => handleMobileChange(e.target.value)}
                    placeholder="e.g. 9876543210"
                    className="mt-1 min-h-12 w-full rounded-xl border border-espresso/20 bg-paper px-3.5 font-mono text-sm text-espresso focus:border-terracotta focus:outline-none"
                  />

                  {lookupLoading && (
                    <p className="mt-1.5 font-mono text-[11px] text-crumb">
                      Checking Google Sheets customer ledger...
                    </p>
                  )}

                  {lookupResult && !lookupLoading && (
                    <div className="mt-2 rounded-2xl border border-espresso/12 bg-paper-deep/65 p-3">
                      {lookupResult.found && lookupResult.customer ? (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-sage">
                              <UserCheck className="h-3.5 w-3.5" />
                              Returning guest · {lookupResult.customer.total_visits}{" "}
                              {lookupResult.customer.total_visits === 1
                                ? "visit"
                                : "visits"}
                            </span>
                            <span className="font-mono text-[11px] text-roast">
                              Redeemed: {lookupResult.customer.free_coffees_redeemed}
                            </span>
                          </div>
                          <StampProgress stamps={lookupResult.customer.stamps} />
                          {lookupResult.customer.last_visit_date && (
                            <p className="font-mono text-[11px] text-roast">
                              {isLoyaltyExpired(lookupResult.customer.last_visit_date)
                                ? "Previous stamps expired after 2 months · resets to 1/5 today"
                                : lookupResult.customer.stamps > 0
                                  ? `Valid till: ${formatDisplayDate(addTwoMonths(lookupResult.customer.last_visit_date))} (expires in 2 months)`
                                  : `Last visit: ${formatDisplayDate(lookupResult.customer.last_visit_date)}`}
                            </p>
                          )}
                        </div>
                      ) : (
                        <p className="inline-flex items-center gap-1.5 text-xs font-medium text-roast">
                          <UserPlus className="h-3.5 w-3.5 text-terracotta" />
                          New guest — profile will be created in Google Sheets
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="billing-name"
                    className="block font-mono text-[11px] uppercase tracking-wider text-roast"
                  >
                    2. Customer Name
                  </label>
                  <input
                    id="billing-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Guest full name"
                    className="mt-1 min-h-12 w-full rounded-xl border border-espresso/20 bg-paper px-3.5 text-sm text-espresso focus:border-terracotta focus:outline-none"
                  />
                </div>

                {lookupResult?.eligibleForFreeCoffee && (
                  <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-saffron bg-saffron/15 p-3.5">
                    <div className="flex items-center gap-2.5">
                      <Gift className="h-5 w-5 text-terracotta shrink-0" />
                      <div>
                        <p className="text-xs font-bold text-espresso">
                          6th Visit — Free Coffee Unlocked!
                        </p>
                        <p className="text-[11px] text-roast">
                          Apply -{settings.currency_symbol}
                          {calculateFreeCoffeeDiscount(allItems, coffeeIds)} &amp;
                          reset stamp cycle
                        </p>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={applyFreeCoffee}
                      onChange={(e) => setApplyFreeCoffee(e.target.checked)}
                      className="h-5 w-5 accent-terracotta"
                    />
                  </label>
                )}

                {/* Bill Preview */}
                <div className="space-y-1.5 rounded-2xl bg-paper-deep/65 p-4 text-xs">
                  <div className="flex justify-between text-roast">
                    <span>Subtotal ({allItems.length} line items)</span>
                    <span className="font-mono tabular-nums">
                      {settings.currency_symbol}
                      {previewBill.subtotal}
                    </span>
                  </div>
                  {previewBill.discount > 0 && (
                    <div className="flex justify-between font-semibold text-sage">
                      <span>Free Coffee Loyalty</span>
                      <span className="font-mono tabular-nums">
                        -{settings.currency_symbol}
                        {previewBill.discount}
                      </span>
                    </div>
                  )}
                  {previewBill.gstRate > 0 && (
                    <div className="flex justify-between text-roast">
                      <span>GST ({previewBill.gstRate}%)</span>
                      <span className="font-mono tabular-nums">
                        {settings.currency_symbol}
                        {previewBill.gstAmount}
                      </span>
                    </div>
                  )}
                  <div className="receipt-divider my-1.5" />
                  <div className="flex justify-between text-base font-bold text-espresso">
                    <span>Grand Total</span>
                    <span className="font-display text-xl text-terracotta tabular-nums">
                      {settings.currency_symbol}
                      {previewBill.grandTotal}
                    </span>
                  </div>
                </div>

                {errorMsg && (
                  <p className="rounded-xl bg-bordeaux/10 px-3 py-2 text-xs font-medium text-bordeaux">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={settling}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-terracotta px-5 text-sm font-semibold text-card hover:bg-terracotta-press disabled:opacity-60"
                >
                  <Receipt className="h-4 w-4" strokeWidth={1.75} />
                  {settling
                    ? "Saving to Sheets & Closing Table..."
                    : "Confirm Bill & Generate Invoice"}
                </button>
              </>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
