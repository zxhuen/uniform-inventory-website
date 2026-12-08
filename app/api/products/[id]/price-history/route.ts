import { NextResponse } from "next/server";
import { getAuthenticatedAccessToken } from "@/features/auth/services/backend-session";
import { loadProductPriceHistoryWithBackend } from "@/features/products/services/backend-products";
import { productErrorResponse } from "@/features/products/services/product-api";

function parseProductId(value: string): number | null {
  const id = Number(value);
  return /^\d+$/.test(value) && Number.isSafeInteger(id) && id > 0
    ? id
    : null;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: idParam } = await params;
  const productId = parseProductId(idParam);
  if (productId === null) {
    return NextResponse.json(
      { error: "The product ID is invalid." },
      { status: 422 },
    );
  }

  const auth = await getAuthenticatedAccessToken();
  if ("response" in auth) return auth.response;

  try {
    const history = await loadProductPriceHistoryWithBackend(
      auth.accessToken,
      productId,
    );
    return NextResponse.json(history, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return productErrorResponse(
      error,
      "Product price history could not be loaded.",
    );
  }
}
