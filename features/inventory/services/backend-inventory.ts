import { BackendAuthorizationError } from "@/features/auth/services/backend-auth";
import type { BackendProduct } from "@/features/products/services/backend-products";

export type BackendInventory = {
  id: number;
  product_id: number;
  on_hand_quantity: number;
  reserved_quantity: number;
  reorder_level: number;
  created_at: string;
  updated_at: string;
};

export type BackendInventoryProduct = {
  product: BackendProduct;
  inventory: BackendInventory;
};

export type AddStockInput = {
  product_id: number;
  quantity: number;
  notes: string | null;
};

export class BackendInventoryError extends Error {
  constructor(
    readonly status: 404 | 409 | 422 | 500,
    message: string,
  ) {
    super(message);
    this.name = "BackendInventoryError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isBackendInventory(value: unknown): value is BackendInventory {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    Number.isInteger(value.id) &&
    typeof value.product_id === "number" &&
    Number.isInteger(value.product_id) &&
    typeof value.on_hand_quantity === "number" &&
    Number.isInteger(value.on_hand_quantity) &&
    typeof value.reserved_quantity === "number" &&
    Number.isInteger(value.reserved_quantity) &&
    typeof value.reorder_level === "number" &&
    Number.isInteger(value.reorder_level) &&
    typeof value.created_at === "string" &&
    typeof value.updated_at === "string"
  );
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

function isBackendInventoryProduct(
  value: unknown,
): value is BackendInventoryProduct {
  return (
    isRecord(value) &&
    isBackendProduct(value.product) &&
    isBackendInventory(value.inventory)
  );
}

async function requestInventoryBackend(
  path: string,
  method: "GET" | "POST",
  accessToken: string,
  body?: AddStockInput,
): Promise<Response> {
  const backendUrl = process.env.BACKEND_URL;
  if (!backendUrl) throw new BackendAuthorizationError("configuration");

  let response: Response;
  try {
    response = await fetch(`${backendUrl.replace(/\/+$/, "")}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new BackendAuthorizationError("unavailable");
  }

  if (response.status === 401) throw new BackendAuthorizationError("unauthorized");
  if (response.status === 403) throw new BackendAuthorizationError("forbidden");
  return response;
}

async function parseInventoryError(
  response: Response,
  fallback: string,
): Promise<BackendInventoryError> {
  let message = fallback;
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
    return new BackendInventoryError(response.status, message);
  }
  if (response.status >= 500) {
    return new BackendInventoryError(500, fallback);
  }
  throw new BackendAuthorizationError("rejected");
}

async function parseJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    throw new BackendAuthorizationError("rejected");
  }
}

export async function loadInventoryWithBackend(
  accessToken: string,
  categoryId: number | null,
): Promise<BackendInventoryProduct[]> {
  const query = categoryId ? `?category_id=${categoryId}` : "";
  const response = await requestInventoryBackend(
    `/inventory${query}`,
    "GET",
    accessToken,
  );
  if (!response.ok) {
    throw await parseInventoryError(response, "Inventory could not be loaded.");
  }

  const inventory = await parseJson(response);
  if (
    !Array.isArray(inventory) ||
    !inventory.every(isBackendInventoryProduct)
  ) {
    throw new BackendAuthorizationError("rejected");
  }
  return inventory;
}

export async function addStockWithBackend(
  accessToken: string,
  input: AddStockInput,
): Promise<BackendInventory> {
  const response = await requestInventoryBackend(
    "/inventory/add-stock",
    "POST",
    accessToken,
    input,
  );
  if (!response.ok) {
    throw await parseInventoryError(response, "Stock could not be added.");
  }

  const inventory = await parseJson(response);
  if (!isBackendInventory(inventory)) {
    throw new BackendAuthorizationError("rejected");
  }
  return inventory;
}
