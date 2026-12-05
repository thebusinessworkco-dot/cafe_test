import { NextResponse } from "next/server";
import { getPublicCatalog } from "@/lib/catalog-service";
import { getAllLiveOrdersAdmin } from "@/lib/order-service";
import { requireAdminSession } from "@/lib/request-auth";
import { getAdminTablesSnapshot } from "@/lib/table-service";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  const [catalog, tables, orders] = await Promise.all([
    getPublicCatalog({ includeInactiveCategories: true }),
    getAdminTablesSnapshot(),
    getAllLiveOrdersAdmin(),
  ]);

  return NextResponse.json({
    settings: catalog.settings,
    categories: catalog.categories,
    items: catalog.items,
    addons: catalog.addons,
    tables,
    orders,
  });
}
