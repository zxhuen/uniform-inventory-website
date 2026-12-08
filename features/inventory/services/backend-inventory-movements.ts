import { BackendAuthorizationError } from "@/features/auth/services/backend-auth";
import type { BackendProduct } from "@/features/products/services/backend-products";

export type BackendInventoryMovement = {
  id: string;
  product_id: number;
  movement_type: string;
  quantity: number;
  stock_receipt_item_id: number | null;
  sales_order_item_id: number | null;
  created_by: string;
  notes: string | null;
  created_at: string;
  product: BackendProduct;
};

export type InventoryMovementFilters = {
  productId: number | null;
  categoryId: number | null;
  movementType: string | null;
};

export class BackendInventoryMovementError extends Error {
  constructor(
    readonly status: 404 | 409 | 422 | 500,
    message: string,
  ) {
    super(message);
    this.name = "BackendInventoryMovementError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isBackendProduct(value: unknown): value is BackendProduct {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    Number.isInteger(value.id) &&
    typeof value.category_id === "number" &&
    (typeof value.course_id === "number" || value.course_id === null) &&
    typeof value.name === "string" &&
    (typeof value.description === "string" || value.description === null) &&
    (typeof value.gender === "string" || value.gender === null) &&
    (typeof value.size_id === "number" || value.size_id === null) &&
    (typeof value.unit_price === "string" ||
      typeof value.unit_price === "number") &&
    typeof value.is_active === "boolean" &&
    typeof value.created_at === "string" &&
    typeof value.updated_at === "string"
  );
}

function isBackendInventoryMovement(
  value: unknown,
): value is BackendInventoryMovement {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.product_id === "number" &&
    Number.isInteger(value.product_id) &&
    typeof value.movement_type === "string" &&
    typeof value.quantity === "number" &&
    Number.isInteger(value.quantity) &&
    (typeof value.stock_receipt_item_id === "number" ||
      value.stock_receipt_item_id === null) &&
    (typeof value.sales_order_item_id === "number" ||
      value.sales_order_item_id === null) &&
    typeof value.created_by === "string" &&
    (typeof value.notes === "string" || value.notes === null) &&
    typeof value.created_at === "string" &&
    isBackendProduct(value.product)
  );
}

async function requestInventoryMovementsBackend(
  accessToken: string,
  filters: InventoryMovementFilters,
): Promise<Response> {
  const backendUrl = process.env.BACKEND_URL;
  if (!backendUrl) throw new BackendAuthorizationError("configuration");

  const query = new URLSearchParams();
  if (filters.productId !== null) {
    query.set("product_id", String(filters.productId));
  }
  if (filters.categoryId !== null) {
    query.set("category_id", String(filters.categoryId));
  }
  if (filters.movementType) {
    query.set("movement_type", filters.movementType);
  }
  const suffix = query.size > 0 ? `?${query.toString()}` : "";

  let response: Response;
  try {
    response = await fetch(
      `${backendUrl.replace(/\/+$/, "")}/inventory-movements${suffix}`,
      {
        method: "GET",
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      },
    );
  } catch {
    throw new BackendAuthorizationError("unavailable");
  }

  if (response.status === 401) {
    throw new BackendAuthorizationError("unauthorized");
  }
  if (response.status === 403) {
    throw new BackendAuthorizationError("forbidden");
  }
  return response;
}

async function parseMovementError(
  response: Response,
): Promise<BackendInventoryMovementError> {
  let message = "Inventory movements could not be loaded.";
  try {
    const body: unknown = await response.json();
    if (isRecord(body) && typeof body.detail === "string") {
      message = body.detail;
    }
  } catch {
    // Keep the operation-specific fallback when the backend body is invalid.
  }

  if (
    response.status === 404 ||
    response.status === 409 ||
    response.status === 422 ||
    response.status === 500
  ) {
    return new BackendInventoryMovementError(response.status, message);
  }
  if (response.status >= 500) {
    return new BackendInventoryMovementError(
      500,
      "Inventory movements could not be loaded.",
    );
  }
  throw new BackendAuthorizationError("rejected");
}

export async function loadInventoryMovementsWithBackend(
  accessToken: string,
  filters: InventoryMovementFilters,
): Promise<BackendInventoryMovement[]> {
  const response = await requestInventoryMovementsBackend(accessToken, filters);
  if (!response.ok) throw await parseMovementError(response);

  let movements: unknown;
  try {
    movements = await response.json();
  } catch {
    throw new BackendAuthorizationError("rejected");
  }

  if (
    !Array.isArray(movements) ||
    !movements.every(isBackendInventoryMovement)
  ) {
    throw new BackendAuthorizationError("rejected");
  }
  return movements;
}
