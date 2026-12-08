import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAccessToken } from "@/features/auth/services/backend-session";
import {
  BackendInventoryMovementError,
  loadInventoryMovementsWithBackend,
} from "@/features/inventory/services/backend-inventory-movements";
import { BackendAuthorizationError } from "@/features/auth/services/backend-auth";

function parseOptionalId(value: string | null): number | null | undefined {
  if (value === null) return null;
  const parsed = Number(value);
  return /^\d+$/.test(value) && Number.isSafeInteger(parsed) && parsed > 0
    ? parsed
    : undefined;
}

function errorResponse(error: unknown) {
  if (error instanceof BackendInventoryMovementError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.status, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (error instanceof BackendAuthorizationError) {
    const status = {
      unauthorized: 401,
      forbidden: 403,
      unavailable: 503,
      configuration: 500,
      rejected: 502,
    }[error.reason];
    return NextResponse.json(
      { error: "Inventory movements could not be loaded." },
      { status, headers: { "Cache-Control": "no-store" } },
    );
  }
  return NextResponse.json(
    { error: "Inventory movements could not be loaded." },
    { status: 500, headers: { "Cache-Control": "no-store" } },
  );
}

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams;
  const productId = parseOptionalId(query.get("product_id"));
  const categoryId = parseOptionalId(query.get("category_id"));
  const movementType = query.get("movement_type")?.trim() || null;

  if (
    productId === undefined ||
    categoryId === undefined ||
    (movementType !== null && movementType.length > 100)
  ) {
    return NextResponse.json(
      { error: "The inventory movement filters are invalid." },
      { status: 422 },
    );
  }

  const auth = await getAuthenticatedAccessToken();
  if ("response" in auth) return auth.response;

  try {
    const movements = await loadInventoryMovementsWithBackend(
      auth.accessToken,
      { productId, categoryId, movementType },
    );
    return NextResponse.json(movements, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
