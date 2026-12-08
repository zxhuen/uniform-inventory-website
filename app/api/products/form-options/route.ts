import { NextResponse } from "next/server";
import { getAuthenticatedAccessToken } from "@/features/auth/services/backend-session";
import { loadProductFormOptionsWithBackend } from "@/features/products/services/backend-products";
import { productErrorResponse } from "@/features/products/services/product-api";

export async function GET() {
  const auth = await getAuthenticatedAccessToken();
  if ("response" in auth) return auth.response;

  try {
    const options = await loadProductFormOptionsWithBackend(auth.accessToken);
    return NextResponse.json(options, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return productErrorResponse(
      error,
      "Product form options could not be loaded.",
    );
  }
}
