import { BackendAuthorizationError } from "@/features/auth/services/backend-auth";

export type BackendOrderableProduct = {
  id: number;
  category_id: number;
  course_id: number | null;
  name: string;
  description: string | null;
  gender: string | null;
  size_id: number | null;
  unit_price: string | number;
  category: {
    id: number;
    name: string;
    description: string | null;
  };
};

export type BackendStockOrderItem = {
  id: number;
  stock_order_id: string;
  product_id: number;
  ordered_quantity: number;
  unit_cost: string | number;
  created_at: string;
};

export type BackendStockReceiptItem = {
  id: number;
  stock_receipt_id: string;
  stock_order_item_id: number;
  received_quantity: number;
  created_at: string;
};

export type BackendStockReceipt = {
  id: string;
  stock_order_id: string;
  reference_number: string | null;
  received_by: string;
  received_at: string;
  notes: string | null;
  created_at: string;
  items: BackendStockReceiptItem[];
};

export type BackendStockOrderProduct = {
  id: number;
  category_id: number;
  course_id: number | null;
  name: string;
  description: string | null;
  gender: string | null;
  size_id: number | null;
  unit_price: string | number;
  is_active: boolean;
};

export type BackendStockOrder = {
  id: string;
  reference_number: string;
  created_by: string;
  status: string;
  ordered_at: string;
  updated_at: string;
  items: (BackendStockOrderItem & {
    received_quantity: number;
    remaining_quantity: number;
    product: BackendStockOrderProduct;
  })[];
  receipts: BackendStockReceipt[];
};

export type StockOrderItemInput = {
  product_id: number;
  ordered_quantity: number;
  unit_cost: string;
};

export type StockOrderReceiveInput = {
  items: { stock_order_item_id: number; received_quantity: number }[];
  notes?: string | null;
};

export class BackendStockOrderError extends Error {
  constructor(
    readonly status: 404 | 409 | 422 | 500,
    message: string,
  ) {
    super(message);
    this.name = "BackendStockOrderError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isDecimal(value: unknown): value is string | number {
  return typeof value === "string" || typeof value === "number";
}

function isCategory(value: unknown): value is BackendOrderableProduct["category"] {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    Number.isInteger(value.id) &&
    typeof value.name === "string" &&
    (typeof value.description === "string" || value.description === null)
  );
}

function isOrderableProduct(value: unknown): value is BackendOrderableProduct {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    Number.isInteger(value.id) &&
    typeof value.category_id === "number" &&
    Number.isInteger(value.category_id) &&
    (typeof value.course_id === "number" || value.course_id === null) &&
    typeof value.name === "string" &&
    (typeof value.description === "string" || value.description === null) &&
    (typeof value.gender === "string" || value.gender === null) &&
    (typeof value.size_id === "number" || value.size_id === null) &&
    isDecimal(value.unit_price) &&
    isCategory(value.category)
  );
}

function isStockOrderProduct(value: unknown): value is BackendStockOrderProduct {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    Number.isInteger(value.id) &&
    typeof value.category_id === "number" &&
    Number.isInteger(value.category_id) &&
    (typeof value.course_id === "number" || value.course_id === null) &&
    typeof value.name === "string" &&
    (typeof value.description === "string" || value.description === null) &&
    (typeof value.gender === "string" || value.gender === null) &&
    (typeof value.size_id === "number" || value.size_id === null) &&
    isDecimal(value.unit_price) &&
    typeof value.is_active === "boolean"
  );
}

function isStockOrderItem(
  value: unknown,
): value is BackendStockOrder["items"][number] {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    Number.isInteger(value.id) &&
    typeof value.stock_order_id === "string" &&
    typeof value.product_id === "number" &&
    Number.isInteger(value.product_id) &&
    typeof value.ordered_quantity === "number" &&
    Number.isInteger(value.ordered_quantity) &&
    isDecimal(value.unit_cost) &&
    typeof value.created_at === "string" &&
    typeof value.received_quantity === "number" &&
    Number.isInteger(value.received_quantity) &&
    typeof value.remaining_quantity === "number" &&
    Number.isInteger(value.remaining_quantity) &&
    isStockOrderProduct(value.product)
  );
}

function isStockReceiptItem(value: unknown): value is BackendStockReceiptItem {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    Number.isInteger(value.id) &&
    typeof value.stock_receipt_id === "string" &&
    typeof value.stock_order_item_id === "number" &&
    Number.isInteger(value.stock_order_item_id) &&
    typeof value.received_quantity === "number" &&
    Number.isInteger(value.received_quantity) &&
    typeof value.created_at === "string"
  );
}

function isStockReceipt(value: unknown): value is BackendStockReceipt {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.stock_order_id === "string" &&
    (typeof value.reference_number === "string" ||
      value.reference_number === null) &&
    typeof value.received_by === "string" &&
    typeof value.received_at === "string" &&
    (typeof value.notes === "string" || value.notes === null) &&
    typeof value.created_at === "string" &&
    Array.isArray(value.items) &&
    value.items.every(isStockReceiptItem)
  );
}

function isStockOrder(value: unknown): value is BackendStockOrder {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.reference_number === "string" &&
    typeof value.created_by === "string" &&
    typeof value.status === "string" &&
    typeof value.ordered_at === "string" &&
    typeof value.updated_at === "string" &&
    Array.isArray(value.items) &&
    value.items.every(isStockOrderItem) &&
    Array.isArray(value.receipts) &&
    value.receipts.every(isStockReceipt)
  );
}

function isStockOrderItemResponse(value: unknown): value is BackendStockOrderItem {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    Number.isInteger(value.id) &&
    typeof value.stock_order_id === "string" &&
    typeof value.product_id === "number" &&
    Number.isInteger(value.product_id) &&
    typeof value.ordered_quantity === "number" &&
    Number.isInteger(value.ordered_quantity) &&
    isDecimal(value.unit_cost) &&
    typeof value.created_at === "string"
  );
}

function isStockOrderCreateResponse(value: unknown): value is Omit<
  BackendStockOrder,
  "items" | "receipts"
> & { items: BackendStockOrderItem[] } {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.reference_number === "string" &&
    typeof value.created_by === "string" &&
    typeof value.status === "string" &&
    typeof value.ordered_at === "string" &&
    typeof value.updated_at === "string" &&
    Array.isArray(value.items) &&
    value.items.every(isStockOrderItemResponse)
  );
}

async function requestStockOrderBackend(
  path: string,
  method: "GET" | "POST" | "DELETE",
  accessToken: string,
  body?: unknown,
  idempotencyKey?: string,
): Promise<Response> {
  const backendUrl = process.env.BACKEND_URL;
  if (!backendUrl) throw new BackendAuthorizationError("configuration");

  let response: Response;
  try {
    response = await fetch(`${backendUrl.replace(/\/+$/, "")}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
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

async function parseStockOrderError(
  response: Response,
  fallback: string,
): Promise<BackendStockOrderError> {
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
    return new BackendStockOrderError(response.status, message);
  }
  if (response.status >= 500) {
    return new BackendStockOrderError(500, fallback);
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

export async function loadOrderableProductsWithBackend(
  accessToken: string,
): Promise<BackendOrderableProduct[]> {
  const response = await requestStockOrderBackend(
    "/stock-orders/available-products",
    "GET",
    accessToken,
  );
  if (!response.ok) {
    throw await parseStockOrderError(
      response,
      "Orderable products could not be loaded.",
    );
  }

  const products = await parseJson(response);
  if (!Array.isArray(products) || !products.every(isOrderableProduct)) {
    throw new BackendAuthorizationError("rejected");
  }
  return products;
}

export async function loadStockOrdersWithBackend(
  accessToken: string,
): Promise<BackendStockOrder[]> {
  const response = await requestStockOrderBackend(
    "/stock-orders",
    "GET",
    accessToken,
  );
  if (!response.ok) {
    throw await parseStockOrderError(response, "Stock orders could not be loaded.");
  }

  const orders = await parseJson(response);
  if (!Array.isArray(orders) || !orders.every(isStockOrder)) {
    throw new BackendAuthorizationError("rejected");
  }
  return orders;
}

export async function createStockOrderWithBackend(
  accessToken: string,
  input: { items: StockOrderItemInput[] },
): Promise<
  Omit<BackendStockOrder, "items" | "receipts"> & {
    items: BackendStockOrderItem[];
  }
> {
  const response = await requestStockOrderBackend(
    "/stock-orders/add-stock-order",
    "POST",
    accessToken,
    input,
  );
  if (!response.ok) {
    throw await parseStockOrderError(response, "Stock order could not be created.");
  }

  const order = await parseJson(response);
  if (!isStockOrderCreateResponse(order)) {
    throw new BackendAuthorizationError("rejected");
  }
  return order;
}

export async function loadStockOrderReceiptsWithBackend(
  accessToken: string,
  id: string,
): Promise<BackendStockReceipt[]> {
  const response = await requestStockOrderBackend(
    `/stock-orders/${encodeURIComponent(id)}/receipts`,
    "GET",
    accessToken,
  );
  if (!response.ok) {
    throw await parseStockOrderError(
      response,
      "Stock-order receipts could not be loaded.",
    );
  }

  const receipts = await parseJson(response);
  if (!Array.isArray(receipts) || !receipts.every(isStockReceipt)) {
    throw new BackendAuthorizationError("rejected");
  }
  return receipts;
}

export async function receiveStockOrderItemsWithBackend(
  accessToken: string,
  id: string,
  input: StockOrderReceiveInput,
  idempotencyKey: string,
): Promise<BackendStockReceipt> {
  const response = await requestStockOrderBackend(
    `/stock-orders/${encodeURIComponent(id)}/receipts`,
    "POST",
    accessToken,
    input,
    idempotencyKey,
  );
  if (!response.ok) {
    throw await parseStockOrderError(
      response,
      "Stock order could not be received.",
    );
  }

  const receipt = await parseJson(response);
  if (!isStockReceipt(receipt)) {
    throw new BackendAuthorizationError("rejected");
  }
  return receipt;
}

export async function deactivateStockOrderWithBackend(
  accessToken: string,
  id: string,
): Promise<string> {
  const response = await requestStockOrderBackend(
    `/stock-orders/${encodeURIComponent(id)}`,
    "DELETE",
    accessToken,
  );
  if (!response.ok) {
    throw await parseStockOrderError(
      response,
      "Stock order could not be deactivated.",
    );
  }

  const result = await parseJson(response);
  if (!isRecord(result) || typeof result.detail !== "string") {
    throw new BackendAuthorizationError("rejected");
  }
  return result.detail;
}
