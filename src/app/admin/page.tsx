import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { AdminLoginCard } from "@/components/admin/AdminLoginCard";
import { getPublicCatalog } from "@/lib/catalog-service";
import { isSupabaseConfigured } from "@/lib/env";
import { getAllLiveOrdersAdmin } from "@/lib/order-service";
import { requireAdminSession } from "@/lib/request-auth";
import { getAdminTablesSnapshot, getCafeSettingsServer } from "@/lib/table-service";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const auth = await requireAdminSession();
  const settings = await getCafeSettingsServer();

  if (!auth.ok) {
    return (
      <AdminLoginCard
        cafeName={settings.cafe_name}
        authMode={isSupabaseConfigured() ? "supabase" : "dev"}
      />
    );
  }

  const [catalog, tables, orders] = await Promise.all([
    getPublicCatalog({ includeInactiveCategories: true }),
    getAdminTablesSnapshot(),
    getAllLiveOrdersAdmin(),
  ]);

  return (
    <AdminDashboard
      adminEmail={auth.adminEmail}
      initialSettings={catalog.settings}
      initialCategories={catalog.categories}
      initialItems={catalog.items}
      initialAddons={catalog.addons}
      initialTables={tables}
      initialOrders={orders}
    />
  );
}
