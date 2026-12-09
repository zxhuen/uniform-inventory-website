import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAccessToken } from "@/features/auth/services/backend-session";
import { deactivateStockOrderWithBackend } from "@/features/stock-orders/services/backend-stock-orders";
import { stockOrderErrorResponse } from "@/features/stock-orders/services/stock-order-api";

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  );
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json(
      { error: "The stock order ID is invalid." },
      { status: 422 },
    );
  }

  const auth = await getAuthenticatedAccessToken();
  if ("response" in auth) return auth.response;

  try {
    const detail = await deactivateStockOrderWithBackend(auth.accessToken, id);
    return NextResponse.json(
      { detail },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return stockOrderErrorResponse(
      error,
      "Stock order could not be deactivated.",
    );
  }
}
