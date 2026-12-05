import { NextResponse } from "next/server";
import { getPublicCatalog } from "@/lib/catalog-service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const catalog = await getPublicCatalog();
    return NextResponse.json(
      {
        settings: {
          cafe_name: catalog.settings.cafe_name,
          cafe_slug: catalog.settings.cafe_slug,
          tagline: catalog.settings.tagline,
          logo_url: catalog.settings.logo_url,
          table_count: catalog.settings.table_count,
          require_pin: catalog.settings.require_pin,
          gst_enabled: catalog.settings.gst_enabled,
          gst_rate: catalog.settings.gst_rate,
          cgst_sgst_split: catalog.settings.cgst_sgst_split,
          currency_symbol: catalog.settings.currency_symbol,
        },
        categories: catalog.categories,
        items: catalog.items,
        addons: catalog.addons,
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load menu";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
