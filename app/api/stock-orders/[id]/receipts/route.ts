import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAccessToken } from "@/features/auth/services/backend-session";
import {
  loadStockOrderReceiptsWithBackend,
  receiveStockOrderItemsWithBackend,
} from "@/features/stock-orders/services/backend-stock-orders";
import {
  isStockOrderReceiveInput,
  stockOrderErrorResponse,
} from "@/features/stock-orders/services/stock-order-api";

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  );
}

export async function GET(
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
    const receipts = await loadStockOrderReceiptsWithBackend(
      auth.accessToken,
      id,
    );
    return NextResponse.json(receipts, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return stockOrderErrorResponse(
      error,
      "Stock-order receipts could not be loaded.",
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json(
      { error: "The stock order ID is invalid." },
      { status: 422 },
    );
  }

  const idempotencyKey = request.headers.get("Idempotency-Key");
  if (
    idempotencyKey === null ||
    idempotencyKey.length < 1 ||
    idempotencyKey.length > 100
  ) {
    return NextResponse.json(
      { error: "A valid Idempotency-Key header is required." },
      { status: 422 },
    );
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json(
      { error: "The stock receipt details are invalid." },
      { status: 422 },
    );
  }

  if (!isStockOrderReceiveInput(input)) {
    return NextResponse.json(
      {
        error:
          "Provide at least one stock-order item with a positive whole-number received quantity.",
      },
      { status: 422 },
    );
  }

  const auth = await getAuthenticatedAccessToken();
  if ("response" in auth) return auth.response;

  try {
    const receipt = await receiveStockOrderItemsWithBackend(
      auth.accessToken,
      id,
      input,
      idempotencyKey,
    );
    return NextResponse.json(receipt, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return stockOrderErrorResponse(
      error,
      "Stock order could not be received.",
    );
  }
}
