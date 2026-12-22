import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAccessToken } from "@/features/auth/services/backend-session";
import { loadSalesProductsWithBackend } from "@/features/sales/services/backend-sales";
import {
  parseSalesProductsQuery,
  salesErrorResponse,
} from "@/features/sales/services/sales-api";

export async function GET(request: NextRequest) {
  const parsedQuery = parseSalesProductsQuery(request.nextUrl);
  if ("error" in parsedQuery) {
    return NextResponse.json(
      { error: parsedQuery.error },
      { status: 422, headers: { "Cache-Control": "no-store" } },
    );
  }

  const auth = await getAuthenticatedAccessToken();
  if ("response" in auth) return auth.response;

  try {
    const products = await loadSalesProductsWithBackend(
      auth.accessToken,
      parsedQuery,
    );
    return NextResponse.json(products, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return salesErrorResponse(error, "Sales products could not be loaded.");
  }
}
