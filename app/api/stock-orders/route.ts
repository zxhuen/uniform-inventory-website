import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAccessToken } from "@/features/auth/services/backend-session";
import {
  createStockOrderWithBackend,
  loadStockOrdersWithBackend,
} from "@/features/stock-orders/services/backend-stock-orders";
import {
  isStockOrderInput,
  stockOrderErrorResponse,
} from "@/features/stock-orders/services/stock-order-api";

export async function GET() {
  const auth = await getAuthenticatedAccessToken();
  if ("response" in auth) return auth.response;

  try {
    const orders = await loadStockOrdersWithBackend(auth.accessToken);
    return NextResponse.json(orders, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return stockOrderErrorResponse(error, "Stock orders could not be loaded.");
  }
}

export async function POST(request: NextRequest) {
  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json(
      { error: "The stock order details are invalid." },
      { status: 422 },
    );
  }

  if (!isStockOrderInput(input)) {
    return NextResponse.json(
      {
        error:
          "Add one or more products with a positive whole-number quantity and a valid unit cost.",
      },
      { status: 422 },
    );
  }

  const auth = await getAuthenticatedAccessToken();
  if ("response" in auth) return auth.response;

  try {
    const order = await createStockOrderWithBackend(
      auth.accessToken,
      input,
    );
    return NextResponse.json(order, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return stockOrderErrorResponse(error, "Stock order could not be created.");
  }
}
