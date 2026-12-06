import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { TablePinGate } from "@/components/customer/TablePinGate";
import { TableSessionShell } from "@/components/customer/TableSessionBoot";
import { getPublicCatalog } from "@/lib/catalog-service";
import { CAFE_LANGUAGE_COOKIE_NAME, type CafeLanguage } from "@/lib/i18n";
import { getTableCart, getTableOrders } from "@/lib/order-service";
import { calculateBillSummary } from "@/lib/pricing";
import { getTableSessionCookieName } from "@/lib/session-token";
import {
  getCafeSettingsServer,
  getTableGateState,
  joinOpenTableSession,
} from "@/lib/table-service";
import { isValidCafeSlug, parseTableCode } from "@/lib/table-utils";

export const dynamic = "force-dynamic";

export default async function TablePage({
  params,
}: {
  params: Promise<{ cafeSlug: string; tableId: string }>;
}) {
  const { cafeSlug, tableId } = await params;
  const settings = await getCafeSettingsServer();

  if (!isValidCafeSlug(cafeSlug, settings.cafe_slug)) {
    notFound();
  }

  const parsedTable = parseTableCode(tableId, settings.table_count);
  if (!parsedTable) {
    notFound();
  }

  const cookieStore = await cookies();
  const cookieToken = cookieStore.get(
    getTableSessionCookieName(parsedTable.tableCode)
  )?.value;
  const rawLang = cookieStore.get(CAFE_LANGUAGE_COOKIE_NAME)?.value;
  const initialLanguage: CafeLanguage | null =
    rawLang === "en" || rawLang === "hi" ? rawLang : null;

  const gateState = await getTableGateState(parsedTable.tableCode, cookieToken);
  if (!gateState) {
    notFound();
  }

  const needsPinGate =
    gateState.settings.require_pin && !gateState.hasActiveSession;

  if (needsPinGate) {
    return (
      <TablePinGate
        tableCode={parsedTable.tableCode}
        cafeName={gateState.settings.cafe_name}
        tagline={gateState.settings.tagline}
        initialLocked={gateState.table.is_locked}
        initialAttemptsRemaining={gateState.attemptsRemaining}
      />
    );
  }

  let sessionId = gateState.session?.id ?? null;
  let tableStatus = gateState.table.status;
  const needsBackgroundCookie =
    !gateState.settings.require_pin && !gateState.hasActiveSession;

  if (needsBackgroundCookie && !sessionId) {
    const joined = await joinOpenTableSession(parsedTable.tableCode);
    if (joined.ok && joined.session) {
      sessionId = joined.session.id;
      tableStatus = "occupied";
    }
  }

  const [catalog, initialCart, initialOrdersView] = await Promise.all([
    getPublicCatalog(),
    sessionId
      ? getTableCart(sessionId)
      : Promise.resolve({
          sessionId: "",
          items: [],
          cartSubtotal: 0,
          totalQuantity: 0,
        }),
    sessionId
      ? getTableOrders(sessionId)
      : Promise.resolve({
          sessionId: "",
          orders: [],
          runningSubtotal: 0,
          billPreview: calculateBillSummary({ subtotal: 0, settings }),
        }),
  ]);

  return (
    <TableSessionShell
      tableCode={parsedTable.tableCode}
      tableStatus={tableStatus}
      sessionId={sessionId ?? ""}
      autoJoinRequired={needsBackgroundCookie}
      initialLanguage={initialLanguage}
      settings={gateState.settings}
      categories={catalog.categories}
      items={catalog.items}
      initialCart={initialCart}
      initialOrders={initialOrdersView.orders}
      initialBillPreview={initialOrdersView.billPreview}
    />
  );
}
