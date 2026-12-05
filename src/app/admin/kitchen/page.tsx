import { AdminLoginCard } from "@/components/admin/AdminLoginCard";
import { KitchenQueueView } from "@/components/admin/KitchenQueueView";
import { isSupabaseConfigured } from "@/lib/env";
import { getAllLiveOrdersAdmin } from "@/lib/order-service";
import { requireAdminSession } from "@/lib/request-auth";
import { getAdminTablesSnapshot, getCafeSettingsServer } from "@/lib/table-service";

export const dynamic = "force-dynamic";

export default async function KitchenQueuePage() {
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

  const [tables, orders] = await Promise.all([
    getAdminTablesSnapshot(),
    getAllLiveOrdersAdmin(),
  ]);

  return (
    <KitchenQueueView
      cafeName={settings.cafe_name}
      currencySymbol={settings.currency_symbol}
      initialTables={tables}
      initialOrders={orders}
    />
  );
}
