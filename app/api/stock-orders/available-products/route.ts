import { NextResponse } from "next/server";
import { getAuthenticatedAccessToken } from "@/features/auth/services/backend-session";
import { loadOrderableProductsWithBackend } from "@/features/stock-orders/services/backend-stock-orders";
import { stockOrderErrorResponse } from "@/features/stock-orders/services/stock-order-api";

export async function GET() {
  const auth = await getAuthenticatedAccessToken();
  if ("response" in auth) return auth.response;

  try {
    const products = await loadOrderableProductsWithBackend(auth.accessToken);
    return NextResponse.json(products, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return stockOrderErrorResponse(
      error,
      "Orderable products could not be loaded.",
    );
  }
}
