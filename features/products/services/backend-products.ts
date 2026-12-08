import { BackendAuthorizationError } from "@/features/auth/services/backend-auth";

export type BackendProduct = {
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
};

export type BackendProductCategory = {
  id: number;
  name: string;
  description: string | null;
};

export type BackendProductSize = {
  id: number;
  name: string;
  is_active: boolean;
};

export type BackendProductCourse = {
  id: number;
  code: string;
  name: string;
  is_active: boolean;
};

export type BackendProductFormOptions = {
  categories: BackendProductCategory[];
  sizes: BackendProductSize[];
  courses: BackendProductCourse[];
};

export type BackendProductPriceHistory = {
  id: number;
  product_id: number;
  price: string | number;
  effective_from: string;
  effective_until: string | null;
  created_at: string;
};

export type ProductInput = {
  category_id: number;
  course_id: number | null;
  name: string;
  description: string | null;
  gender: string | null;
  size_id: number | null;
  unit_price: string;
};

export type ProductUpdateInput = Partial<ProductInput>;

export class BackendProductError extends Error {
  constructor(
    readonly status: 404 | 409 | 422 | 500,
    message: string,
  ) {
    super(message);
    this.name = "BackendProductError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isBackendProduct(value: unknown): value is BackendProduct {
  if (!isRecord(value)) return false;

  return (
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

function isBackendProductFormOptions(
  value: unknown,
): value is BackendProductFormOptions {
  if (!isRecord(value)) return false;

  return (
    Array.isArray(value.categories) &&
    value.categories.every(
      (category) =>
        isRecord(category) &&
        typeof category.id === "number" &&
        typeof category.name === "string" &&
        (typeof category.description === "string" ||
          category.description === null),
    ) &&
    Array.isArray(value.sizes) &&
    value.sizes.every(
      (size) =>
        isRecord(size) &&
        typeof size.id === "number" &&
        typeof size.name === "string" &&
        typeof size.is_active === "boolean",
    ) &&
    Array.isArray(value.courses) &&
    value.courses.every(
      (course) =>
        isRecord(course) &&
        typeof course.id === "number" &&
        typeof course.code === "string" &&
        typeof course.name === "string" &&
        typeof course.is_active === "boolean",
    )
  );
}

function isBackendProductPriceHistory(
  value: unknown,
): value is BackendProductPriceHistory {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    Number.isInteger(value.id) &&
    typeof value.product_id === "number" &&
    Number.isInteger(value.product_id) &&
    (typeof value.price === "string" || typeof value.price === "number") &&
    typeof value.effective_from === "string" &&
    (typeof value.effective_until === "string" ||
      value.effective_until === null) &&
    typeof value.created_at === "string"
  );
}

async function requestProductBackend(
  path: string,
  method: "GET" | "POST" | "PUT" | "DELETE",
  accessToken: string,
  body?: ProductInput | ProductUpdateInput,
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

async function parseProductError(
  response: Response,
  fallback: string,
): Promise<BackendProductError> {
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
    return new BackendProductError(response.status, message);
  }
  if (response.status >= 500) {
    return new BackendProductError(500, fallback);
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

async function parseProduct(response: Response): Promise<BackendProduct> {
  const product = await parseJson(response);
  if (!isBackendProduct(product)) {
    throw new BackendAuthorizationError("rejected");
  }
  return product;
}

async function loadProductList(
  path: string,
  accessToken: string,
  fallback: string,
): Promise<BackendProduct[]> {
  const response = await requestProductBackend(path, "GET", accessToken);
  if (!response.ok) throw await parseProductError(response, fallback);

  const products = await parseJson(response);
  if (!Array.isArray(products) || !products.every(isBackendProduct)) {
    throw new BackendAuthorizationError("rejected");
  }
  return products;
}

export function loadProductsWithBackend(
  accessToken: string,
): Promise<BackendProduct[]> {
  return loadProductList("/products", accessToken, "Products could not be loaded.");
}

export function loadAllProductsWithBackend(
  accessToken: string,
): Promise<BackendProduct[]> {
  return loadProductList(
    "/products/list-all",
    accessToken,
    "All products could not be loaded.",
  );
}

export async function loadProductFormOptionsWithBackend(
  accessToken: string,
): Promise<BackendProductFormOptions> {
  const response = await requestProductBackend(
    "/products/form-options",
    "GET",
    accessToken,
  );
  if (!response.ok) {
    throw await parseProductError(response, "Product form options could not be loaded.");
  }

  const options = await parseJson(response);
  if (!isBackendProductFormOptions(options)) {
    throw new BackendAuthorizationError("rejected");
  }
  return options;
}

export async function loadProductPriceHistoryWithBackend(
  accessToken: string,
  productId: number,
): Promise<BackendProductPriceHistory[]> {
  const response = await requestProductBackend(
    `/products/${productId}/price-history`,
    "GET",
    accessToken,
  );
  if (!response.ok) {
    throw await parseProductError(
      response,
      "Product price history could not be loaded.",
    );
  }

  const history = await parseJson(response);
  if (
    !Array.isArray(history) ||
    !history.every(isBackendProductPriceHistory)
  ) {
    throw new BackendAuthorizationError("rejected");
  }
  return history;
}

export async function createProductWithBackend(
  accessToken: string,
  input: ProductInput,
): Promise<BackendProduct> {
  const response = await requestProductBackend(
    "/products/add-product",
    "POST",
    accessToken,
    input,
  );
  if (!response.ok) {
    throw await parseProductError(response, "The product could not be created.");
  }
  return parseProduct(response);
}

export async function updateProductWithBackend(
  accessToken: string,
  id: number,
  input: ProductUpdateInput,
): Promise<BackendProduct> {
  const response = await requestProductBackend(
    `/products/edit-product/${id}`,
    "PUT",
    accessToken,
    input,
  );
  if (!response.ok) {
    throw await parseProductError(response, "The product could not be updated.");
  }
  return parseProduct(response);
}

export async function deactivateProductWithBackend(
  accessToken: string,
  id: number,
): Promise<string> {
  const response = await requestProductBackend(
    `/products/delete-product/${id}`,
    "DELETE",
    accessToken,
  );
  if (!response.ok) {
    throw await parseProductError(response, "The product could not be deactivated.");
  }

  const result = await parseJson(response);
  if (!isRecord(result) || typeof result.detail !== "string") {
    throw new BackendAuthorizationError("rejected");
  }
  return result.detail;
}
