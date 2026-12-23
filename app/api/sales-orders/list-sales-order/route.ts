import { NextResponse } from "next/server";
import { getAuthenticatedAccessToken } from "@/features/auth/services/backend-session";
import { loadSalesOrdersWithBackend } from "@/features/sales/services/backend-sales";
import { salesErrorResponse } from "@/features/sales/services/sales-api";

export async function GET() {
  const auth = await getAuthenticatedAccessToken();
  if ("response" in auth) return auth.response;

  try {
    const orders = await loadSalesOrdersWithBackend(auth.accessToken);
    return NextResponse.json(orders, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return salesErrorResponse(error, "Sales orders could not be loaded.");
  }
}
