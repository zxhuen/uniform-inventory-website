import { NextResponse } from "next/server";
import { BackendAuthorizationError } from "@/features/auth/services/backend-auth";
import { BackendStockOrderError } from "./backend-stock-orders";

export function stockOrderErrorResponse(error: unknown, fallback: string) {
  if (error instanceof BackendStockOrderError) {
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
      { error: fallback },
      { status, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    { error: fallback },
    { status: 500, headers: { "Cache-Control": "no-store" } },
  );
}

export function isStockOrderInput(
  value: unknown,
): value is {
  items: { product_id: number; ordered_quantity: number; unit_cost: string }[];
} {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value) ||
    !("items" in value) ||
    !Array.isArray(value.items) ||
    value.items.length === 0 ||
    !Object.keys(value).every((key) => key === "items")
  ) {
    return false;
  }

  const productIds = new Set<number>();
  return value.items.every((item) => {
    if (
      typeof item !== "object" ||
      item === null ||
      Array.isArray(item) ||
      !Object.keys(item).every((key) =>
        ["product_id", "ordered_quantity", "unit_cost"].includes(key),
      ) ||
      !("product_id" in item) ||
      !("ordered_quantity" in item) ||
      !("unit_cost" in item) ||
      typeof item.product_id !== "number" ||
      !Number.isSafeInteger(item.product_id) ||
      item.product_id <= 0 ||
      typeof item.ordered_quantity !== "number" ||
      !Number.isSafeInteger(item.ordered_quantity) ||
      item.ordered_quantity <= 0 ||
      typeof item.unit_cost !== "string" ||
      !/^\d{1,8}(\.\d{1,2})?$/.test(item.unit_cost) ||
      productIds.has(item.product_id)
    ) {
      return false;
    }
    productIds.add(item.product_id);
    return true;
  });
}
