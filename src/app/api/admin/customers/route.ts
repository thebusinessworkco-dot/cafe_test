import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/request-auth";
import { lookupCustomerByMobile } from "@/lib/sheets-service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const mobile = searchParams.get("mobile") || "";
  const result = await lookupCustomerByMobile(mobile);
  return NextResponse.json(result);
}
