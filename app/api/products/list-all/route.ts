import { NextResponse } from "next/server";
import { getAuthenticatedAccessToken } from "@/features/auth/services/backend-session";
import { loadAllProductsWithBackend } from "@/features/products/services/backend-products";
import { productErrorResponse } from "@/features/products/services/product-api";

export async function GET() {
  const auth = await getAuthenticatedAccessToken();
  if ("response" in auth) return auth.response;

  try {
    const products = await loadAllProductsWithBackend(auth.accessToken);
    return NextResponse.json(products, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return productErrorResponse(error, "All products could not be loaded.");
  }
}
