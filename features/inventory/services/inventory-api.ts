import { NextResponse } from "next/server";
import { BackendAuthorizationError } from "@/features/auth/services/backend-auth";
import { BackendInventoryError } from "./backend-inventory";

function getAuthorizationErrorStatus(
  reason: BackendAuthorizationError["reason"],
) {
  switch (reason) {
    case "unauthorized":
      return 401;
    case "forbidden":
      return 403;
    case "unavailable":
      return 503;
    case "configuration":
      return 500;
    case "rejected":
      return 502;
  }
}

export function inventoryErrorResponse(error: unknown, fallback: string) {
  if (error instanceof BackendInventoryError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.status, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (error instanceof BackendAuthorizationError) {
    return NextResponse.json(
      { error: fallback },
      {
        status: getAuthorizationErrorStatus(error.reason),
        headers: { "Cache-Control": "no-store" },
      },
    );
  }

  return NextResponse.json(
    { error: fallback },
    { status: 500, headers: { "Cache-Control": "no-store" } },
  );
}

export function isAddStockInput(
  value: unknown,
): value is { product_id: number; quantity: number; notes: string | null } {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const input = value as Record<string, unknown>;
  return (
    Object.keys(input).every((key) =>
      ["product_id", "quantity", "notes"].includes(key),
    ) &&
    typeof input.product_id === "number" &&
    Number.isSafeInteger(input.product_id) &&
    input.product_id > 0 &&
    typeof input.quantity === "number" &&
    Number.isSafeInteger(input.quantity) &&
    input.quantity > 0 &&
    (typeof input.notes === "string" || input.notes === null)
  );
}
