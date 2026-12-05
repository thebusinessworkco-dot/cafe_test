"use client";

import { useEffect } from "react";
import { CustomerMenuWorkspace } from "@/components/customer/CustomerMenuWorkspace";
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
  settings,
  categories,
  items,
  initialCart,
  initialOrders,
  initialBillPreview,
}: TableSessionShellProps) {
  useEffect(() => {
    if (!autoJoinRequired) return;
    void fetch(`/api/tables/${tableCode}/session`, {
      method: "POST",
      credentials: "same-origin",
    });
  }, [autoJoinRequired, tableCode]);

  return (
    <CustomerMenuWorkspace
      tableCode={tableCode}
      sessionId={sessionId}
      initialTableStatus={tableStatus}
      initialSettings={settings}
      initialCategories={categories}
      initialItems={items}
      initialCart={initialCart}
      initialOrders={initialOrders}
      initialBillPreview={initialBillPreview}
    />
  );
}
