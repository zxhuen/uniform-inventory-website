import { BackendAuthorizationError } from "@/features/auth/services/backend-auth";

export type BackendSalesCategory = {
  id: number;
  name: string;
  description: string | null;
};

export type BackendSalesSize = {
  id: number;
  name: string;
  is_active: boolean;
};

export type BackendSalesCourse = {
  id: number;
  code: string;
  name: string;
  is_active: boolean;
};

export type BackendSalesProduct = {
  id: number;
  category_id: number;
  course_id: number | null;
  name: string;
  description: string | null;
  gender: string | null;
  size_id: number | null;
  unit_price: string | number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  category: BackendSalesCategory;
  size: BackendSalesSize | null;
};

export type BackendSalesProductOptions = {
  categories: BackendSalesCategory[];
  sizes: BackendSalesSize[];
  courses: BackendSalesCourse[];
  genders: string[];
};

export type SalesOrderItemInput = {
  product_id: number;
  quantity: number;
};

export type SalesOrderStudentInput = {
  course_id: number;
  last_name: string;
  first_name: string;
  middle_initial: string | null;
};

export type SalesOrderCreateInput = {
  student_id: number;
  student?: SalesOrderStudentInput | null;
  items: SalesOrderItemInput[];
};

export type BackendSalesOrderItem = {
  id: number;
  product_id: number;
  product_name_snapshot: string;
  sku_snapshot: string | null;
  course_snapshot: string | null;
  gender_snapshot: string | null;
  size_snapshot: string | null;
  color_snapshot: string | null;
  unit_price_snapshot: string | number;
  quantity: number;
  amount: string | number;
};

export type BackendSalesOrder = {
  id: string;
  student_id: number;
  created_by: string;
  reference_number: string;
  total_amount: string | number;
  payment_status: string;
  fulfillment_status: string;
  items: BackendSalesOrderItem[];
};

export type BackendSalesStudent = {
  student_id: number;
  course_id: number;
  last_name: string;
  first_name: string;
  middle_initial: string | null;
  created_at: string;
  updated_at: string;
};

export type BackendSalesOrderUser = {
  id: string;
  email: string;
  display_name: string;
  avatar_url: string | null;
};

export type BackendSalesOrderDetail = BackendSalesOrder & {
  created_at: string;
  updated_at: string;
  paid_at: string | null;
  released_at: string | null;
  student: BackendSalesStudent;
  creator: BackendSalesOrderUser;
};

export class BackendSalesError extends Error {
  constructor(
    readonly status: 404 | 409 | 422 | 500,
    message: string,
  ) {
    super(message);
    this.name = "BackendSalesError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isDecimal(value: unknown): value is string | number {
  return typeof value === "string" || typeof value === "number";
}

function isCategory(value: unknown): value is BackendSalesCategory {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    Number.isInteger(value.id) &&
    typeof value.name === "string" &&
    (typeof value.description === "string" || value.description === null)
  );
}

function isSize(value: unknown): value is BackendSalesSize {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    Number.isInteger(value.id) &&
    typeof value.name === "string" &&
    typeof value.is_active === "boolean"
  );
}

function isCourse(value: unknown): value is BackendSalesCourse {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    Number.isInteger(value.id) &&
    typeof value.code === "string" &&
    typeof value.name === "string" &&
    typeof value.is_active === "boolean"
  );
}

function isSalesProduct(value: unknown): value is BackendSalesProduct {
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
    typeof value.is_active === "boolean" &&
    typeof value.created_at === "string" &&
    typeof value.updated_at === "string" &&
    isCategory(value.category) &&
    (value.size === null || isSize(value.size))
  );
}

function isSalesProductOptions(
  value: unknown,
): value is BackendSalesProductOptions {
  return (
    isRecord(value) &&
    Array.isArray(value.categories) &&
    value.categories.every(isCategory) &&
    Array.isArray(value.sizes) &&
    value.sizes.every(isSize) &&
    Array.isArray(value.courses) &&
    value.courses.every(isCourse) &&
    Array.isArray(value.genders) &&
    value.genders.every((gender) => typeof gender === "string")
  );
}

function isSalesOrderItem(value: unknown): value is BackendSalesOrderItem {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    Number.isInteger(value.id) &&
    typeof value.product_id === "number" &&
    Number.isInteger(value.product_id) &&
    typeof value.product_name_snapshot === "string" &&
    (typeof value.sku_snapshot === "string" || value.sku_snapshot === null) &&
    (typeof value.course_snapshot === "string" || value.course_snapshot === null) &&
    (typeof value.gender_snapshot === "string" || value.gender_snapshot === null) &&
    (typeof value.size_snapshot === "string" || value.size_snapshot === null) &&
    (typeof value.color_snapshot === "string" || value.color_snapshot === null) &&
    isDecimal(value.unit_price_snapshot) &&
    typeof value.quantity === "number" &&
    Number.isInteger(value.quantity) &&
    isDecimal(value.amount)
  );
}

function isSalesOrder(value: unknown): value is BackendSalesOrder {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.student_id === "number" &&
    Number.isInteger(value.student_id) &&
    typeof value.created_by === "string" &&
    typeof value.reference_number === "string" &&
    isDecimal(value.total_amount) &&
    typeof value.payment_status === "string" &&
    typeof value.fulfillment_status === "string" &&
    Array.isArray(value.items) &&
    value.items.every(isSalesOrderItem)
  );
}

function isSalesStudent(value: unknown): value is BackendSalesStudent {
  return (
    isRecord(value) &&
    typeof value.student_id === "number" &&
    Number.isInteger(value.student_id) &&
    typeof value.course_id === "number" &&
    Number.isInteger(value.course_id) &&
    typeof value.last_name === "string" &&
    typeof value.first_name === "string" &&
    (typeof value.middle_initial === "string" ||
      value.middle_initial === null) &&
    typeof value.created_at === "string" &&
    typeof value.updated_at === "string"
  );
}

function isSalesOrderUser(value: unknown): value is BackendSalesOrderUser {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.email === "string" &&
    typeof value.display_name === "string" &&
    (typeof value.avatar_url === "string" || value.avatar_url === null)
  );
}

function isSalesOrderDetail(value: unknown): value is BackendSalesOrderDetail {
  if (!isRecord(value) || !isSalesOrder(value)) return false;
  const detail = value as Record<string, unknown>;
  return (
    typeof detail.created_at === "string" &&
    typeof detail.updated_at === "string" &&
    (typeof detail.paid_at === "string" || detail.paid_at === null) &&
    (typeof detail.released_at === "string" ||
      detail.released_at === null) &&
    isSalesStudent(detail.student) &&
    isSalesOrderUser(detail.creator)
  );
}

async function requestSalesBackend(
  path: string,
  method: "GET" | "POST",
  accessToken: string,
  body?: unknown,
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

async function parseSalesError(
  response: Response,
  fallback: string,
): Promise<BackendSalesError> {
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
    return new BackendSalesError(response.status, message);
  }
  if (response.status >= 500) {
    return new BackendSalesError(500, fallback);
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

export async function loadSalesProductOptionsWithBackend(
  accessToken: string,
): Promise<BackendSalesProductOptions> {
  const response = await requestSalesBackend(
    "/sales-orders/products/options",
    "GET",
    accessToken,
  );
  if (!response.ok) {
    throw await parseSalesError(
      response,
      "Sales product options could not be loaded.",
    );
  }

  const options = await parseJson(response);
  if (!isSalesProductOptions(options)) {
    throw new BackendAuthorizationError("rejected");
  }
  return options;
}

export async function loadSalesProductsWithBackend(
  accessToken: string,
  query: {
    gender?: string;
    size_id?: number;
    category_id?: number;
    course_id?: number;
  } = {},
): Promise<BackendSalesProduct[]> {
  const params = new URLSearchParams();
  if (query.gender) params.set("gender", query.gender);
  if (typeof query.size_id === "number") params.set("size_id", String(query.size_id));
  if (typeof query.category_id === "number") {
    params.set("category_id", String(query.category_id));
  }
  if (typeof query.course_id === "number") {
    params.set("course_id", String(query.course_id));
  }
  const suffix = params.size > 0 ? `?${params.toString()}` : "";
  const response = await requestSalesBackend(
    `/sales-orders/products${suffix}`,
    "GET",
    accessToken,
  );
  if (!response.ok) {
    throw await parseSalesError(response, "Sales products could not be loaded.");
  }

  const products = await parseJson(response);
  if (!Array.isArray(products) || !products.every(isSalesProduct)) {
    throw new BackendAuthorizationError("rejected");
  }
  return products;
}

export async function loadSalesOrdersWithBackend(
  accessToken: string,
): Promise<BackendSalesOrderDetail[]> {
  const response = await requestSalesBackend(
    "/sales-orders/list-sales-order",
    "GET",
    accessToken,
  );
  if (!response.ok) {
    throw await parseSalesError(response, "Sales orders could not be loaded.");
  }

  const orders = await parseJson(response);
  if (!Array.isArray(orders) || !orders.every(isSalesOrderDetail)) {
    throw new BackendAuthorizationError("rejected");
  }
  return orders;
}

export async function createSalesOrderWithBackend(
  accessToken: string,
  input: SalesOrderCreateInput,
): Promise<BackendSalesOrder> {
  const response = await requestSalesBackend("/sales-orders", "POST", accessToken, input);
  if (!response.ok) {
    throw await parseSalesError(response, "The sales order could not be created.");
  }

  const order = await parseJson(response);
  if (!isSalesOrder(order)) {
    throw new BackendAuthorizationError("rejected");
  }
  return order;
}
