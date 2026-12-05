"use client";

import { useState } from "react";
import { Check, Save } from "lucide-react";
import type { CafeSettings } from "@/types/cafe";

export function SettingsTab({
  settings,
  onRefresh,
}: {
  settings: CafeSettings;
  onRefresh: () => Promise<void>;
}) {
  const [form, setForm] = useState({
    cafe_name: settings.cafe_name,
    cafe_slug: settings.cafe_slug,
    tagline: settings.tagline,
    address: settings.address,
    gstin: settings.gstin,
    invoice_footer: settings.invoice_footer,
    currency_symbol: settings.currency_symbol,
    table_count: String(settings.table_count),
    require_pin: settings.require_pin,
    gst_enabled: settings.gst_enabled,
    gst_rate: String(settings.gst_rate),
    cgst_sgst_split: settings.cgst_sgst_split,
  });
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedBanner(false);

    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cafe_name: form.cafe_name.trim(),
        cafe_slug: form.cafe_slug.trim().toLowerCase(),
        tagline: form.tagline.trim(),
        address: form.address.trim(),
        gstin: form.gstin.trim(),
        invoice_footer: form.invoice_footer.trim(),
        currency_symbol: form.currency_symbol.trim() || "₹",
        table_count: Number(form.table_count) || 8,
        require_pin: form.require_pin,
        gst_enabled: form.gst_enabled,
        gst_rate: Number(form.gst_rate) || 0,
        cgst_sgst_split: form.cgst_sgst_split,
      }),
    });
    setSaving(false);
    if (res.ok) {
      setSavedBanner(true);
      await onRefresh();
      setTimeout(() => setSavedBanner(false), 3000);
    }
  };

  return (
    <form onSubmit={handleSave} className="max-w-2xl space-y-6">
      <section className="card-paper space-y-4 rounded-2xl p-5">
        <h2 className="font-display text-xl font-semibold text-espresso">
          Cafe Identity &amp; Tables
        </h2>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label className="font-mono text-[11px] uppercase text-roast">
              Cafe Name
            </label>
            <input
              value={form.cafe_name}
              onChange={(e) => setForm({ ...form, cafe_name: e.target.value })}
              className="mt-1 min-h-11 w-full rounded-xl border border-espresso/20 bg-paper px-3 text-sm"
            />
          </div>
          <div>
            <label className="font-mono text-[11px] uppercase text-roast">
              URL Base Slug
            </label>
            <input
              value={form.cafe_slug}
              onChange={(e) => setForm({ ...form, cafe_slug: e.target.value })}
              className="mt-1 min-h-11 w-full rounded-xl border border-espresso/20 bg-paper px-3 font-mono text-sm"
            />
          </div>
        </div>

        <div>
          <label className="font-mono text-[11px] uppercase text-roast">
            Address (shown on invoices)
          </label>
          <input
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="mt-1 min-h-11 w-full rounded-xl border border-espresso/20 bg-paper px-3 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div>
            <label className="font-mono text-[11px] uppercase text-roast">
              GSTIN
            </label>
            <input
              value={form.gstin}
              onChange={(e) => setForm({ ...form, gstin: e.target.value })}
              className="mt-1 min-h-11 w-full rounded-xl border border-espresso/20 bg-paper px-3 font-mono text-sm"
            />
          </div>
          <div>
            <label className="font-mono text-[11px] uppercase text-roast">
              Currency
            </label>
            <input
              value={form.currency_symbol}
              onChange={(e) =>
                setForm({ ...form, currency_symbol: e.target.value })
              }
              className="mt-1 min-h-11 w-full rounded-xl border border-espresso/20 bg-paper px-3 font-mono text-sm"
            />
          </div>
          <div>
            <label className="font-mono text-[11px] uppercase text-roast">
              Tables Count
            </label>
            <input
              type="number"
              min="1"
              max="24"
              value={form.table_count}
              onChange={(e) =>
                setForm({ ...form, table_count: e.target.value })
              }
              className="mt-1 min-h-11 w-full rounded-xl border border-espresso/20 bg-paper px-3 font-mono text-sm"
            />
          </div>
        </div>

        <div>
          <label className="font-mono text-[11px] uppercase text-roast">
            Invoice Footer Note
          </label>
          <input
            value={form.invoice_footer}
            onChange={(e) =>
              setForm({ ...form, invoice_footer: e.target.value })
            }
            className="mt-1 min-h-11 w-full rounded-xl border border-espresso/20 bg-paper px-3 text-sm"
          />
        </div>
      </section>

      <section className="card-paper space-y-4 rounded-2xl p-5">
        <h2 className="font-display text-xl font-semibold text-espresso">
          GST &amp; Access Rules
        </h2>

        <label className="flex min-h-11 items-center justify-between rounded-xl border border-espresso/12 bg-paper px-4 text-sm font-medium">
          <span>Require 4-digit table PIN at scan</span>
          <input
            type="checkbox"
            checked={form.require_pin}
            onChange={(e) =>
              setForm({ ...form, require_pin: e.target.checked })
            }
            className="h-5 w-5 accent-terracotta"
          />
        </label>

        <label className="flex min-h-11 items-center justify-between rounded-xl border border-espresso/12 bg-paper px-4 text-sm font-medium">
          <span>Enable GST on bills &amp; invoices</span>
          <input
            type="checkbox"
            checked={form.gst_enabled}
            onChange={(e) =>
              setForm({ ...form, gst_enabled: e.target.checked })
            }
            className="h-5 w-5 accent-terracotta"
          />
        </label>

        {form.gst_enabled && (
          <div className="space-y-3 rounded-xl border border-espresso/12 bg-paper p-4">
            <div>
              <label className="font-mono text-[11px] uppercase text-roast">
                GST Rate (%)
              </label>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                {["5", "6", "12", "18"].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setForm({ ...form, gst_rate: preset })}
                    className={`min-h-10 rounded-full border px-4 font-mono text-xs font-semibold ${
                      form.gst_rate === preset
                        ? "border-terracotta bg-terracotta text-card"
                        : "border-espresso/20 bg-card text-espresso"
                    }`}
                  >
                    {preset}%
                  </button>
                ))}
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="50"
                  value={form.gst_rate}
                  onChange={(e) =>
                    setForm({ ...form, gst_rate: e.target.value })
                  }
                  className="min-h-10 w-24 rounded-full border border-espresso/20 bg-card px-3 text-center font-mono text-xs"
                />
              </div>
            </div>

            <label className="flex items-center justify-between text-sm font-medium">
              <span>Split equally into CGST + SGST</span>
              <input
                type="checkbox"
                checked={form.cgst_sgst_split}
                onChange={(e) =>
                  setForm({ ...form, cgst_sgst_split: e.target.checked })
                }
                className="h-5 w-5 accent-terracotta"
              />
            </label>
          </div>
        )}
      </section>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-12 items-center gap-2 rounded-full bg-espresso px-6 text-sm font-semibold text-card hover:bg-terracotta"
        >
          <Save className="h-4 w-4" strokeWidth={1.75} />
          {saving ? "Saving..." : "Save Settings"}
        </button>

        {savedBanner && (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-sage">
            <Check className="h-4 w-4" />
            Saved
          </span>
        )}
      </div>
    </form>
  );
}
