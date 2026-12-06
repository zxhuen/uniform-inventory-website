export type BackendAuthFailure =
  | "unauthorized"
  | "forbidden"
  | "unavailable"
  | "rejected"
  | "configuration";

export type BackendUser = {
  email: string;
  display_name: string;
  avatar_url: string | null;
};

export type BackendCategory = {
  id: number;
  name: string;
  description: string | null;
};

export type CreateCategoryInput = {
  name: string;
  description: string | null;
};

export type UpdateCategoryInput = {
  name?: string;
  description?: string | null;
};

export class BackendAuthorizationError extends Error {
  constructor(readonly reason: BackendAuthFailure) {
    super(reason);
    this.name = "BackendAuthorizationError";
  }
}

export class BackendCategoryConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BackendCategoryConflictError";
  }
}

export class BackendCategoryNotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BackendCategoryNotFoundError";
  }
}

export class BackendCategoryValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BackendCategoryValidationError";
  }
}

export class BackendCategoryServerError extends Error {
  constructor() {
    super("Unable to update category.");
    this.name = "BackendCategoryServerError";
  }
}

export class BackendCategoryDeactivationServerError extends Error {
  constructor() {
    super("Unable to deactivate category.");
    this.name = "BackendCategoryDeactivationServerError";
  }
}

function isBackendUser(value: unknown): value is BackendUser {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const user = value as Record<string, unknown>;

  return (
    typeof user.email === "string" &&
    typeof user.display_name === "string" &&
    (typeof user.avatar_url === "string" || user.avatar_url === null)
  );
}

async function requestBackend(
  path: string,
  method: "GET" | "POST",
  accessToken: string,
): Promise<Response> {
  const backendUrl = process.env.BACKEND_URL;

  if (!backendUrl) {
    throw new BackendAuthorizationError("configuration");
  }

  let response: Response;

  try {
    response = await fetch(
      `${backendUrl.replace(/\/+$/, "")}${path}`,
      {
        method,
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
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

  if (!response.ok) {
    throw new BackendAuthorizationError("rejected");
  }

  return response;
}

export async function authorizeWithBackend(
  accessToken: string,
): Promise<void> {
  await requestBackend("/login/", "POST", accessToken);
}

export async function loadDashboardWithBackend(
  accessToken: string,
): Promise<BackendUser> {
  const response = await requestBackend(
    "/dashboard/load-dashboard",
    "GET",
    accessToken,
  );

  let user: unknown;

  try {
    user = await response.json();
  } catch {
    throw new BackendAuthorizationError("rejected");
  }

  if (!isBackendUser(user)) {
    throw new BackendAuthorizationError("rejected");
  }

  return user;
}

function isBackendCategory(value: unknown): value is BackendCategory {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const category = value as Record<string, unknown>;

  return (
    typeof category.id === "number" &&
    Number.isInteger(category.id) &&
    typeof category.name === "string" &&
    (typeof category.description === "string" ||
      category.description === null)
  );
}

export async function loadCategoriesWithBackend(
  accessToken: string,
): Promise<BackendCategory[]> {
  const response = await requestBackend("/categories", "GET", accessToken);

  let categories: unknown;

  try {
    categories = await response.json();
  } catch {
    throw new BackendAuthorizationError("rejected");
  }

  if (!Array.isArray(categories) || !categories.every(isBackendCategory)) {
    throw new BackendAuthorizationError("rejected");
  }

  return categories;
}

export async function createCategoryWithBackend(
  accessToken: string,
  input: CreateCategoryInput,
): Promise<BackendCategory> {
  const backendUrl = process.env.BACKEND_URL;

  if (!backendUrl) {
    throw new BackendAuthorizationError("configuration");
  }

  let response: Response;

  try {
    response = await fetch(
      `${backendUrl.replace(/\/+$/, "")}/categories/add-category`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(input),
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

  if (response.status === 409) {
    let message = "A category with this name already exists.";

    try {
      const body: unknown = await response.json();
      if (
        typeof body === "object" &&
        body !== null &&
        "detail" in body &&
        typeof body.detail === "string"
      ) {
        message = body.detail;
      }
    } catch {
      // Keep the endpoint's standard conflict message when its body is invalid.
    }

    throw new BackendCategoryConflictError(message);
  }

  if (!response.ok) {
    throw new BackendAuthorizationError("rejected");
  }

  let category: unknown;

  try {
    category = await response.json();
  } catch {
    throw new BackendAuthorizationError("rejected");
  }

  if (!isBackendCategory(category)) {
    throw new BackendAuthorizationError("rejected");
  }

  return category;
}

export async function updateCategoryWithBackend(
  accessToken: string,
  id: number,
  input: UpdateCategoryInput,
): Promise<BackendCategory> {
  const backendUrl = process.env.BACKEND_URL;

  if (!backendUrl) {
    throw new BackendAuthorizationError("configuration");
  }

  let response: Response;

  try {
    response = await fetch(
      `${backendUrl.replace(/\/+$/, "")}/categories/edit-category/${id}`,
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(input),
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

  if (response.status === 404) {
    throw new BackendCategoryNotFoundError("The category could not be found.");
  }

  if (response.status === 409) {
    throw new BackendCategoryConflictError(
      await getCategoryErrorDetail(
        response,
        "A category with this name already exists.",
      ),
    );
  }

  if (response.status === 422) {
    throw new BackendCategoryValidationError(
      await getCategoryErrorDetail(response, "The category details are invalid."),
    );
  }

  if (response.status === 500) {
    throw new BackendCategoryServerError();
  }

  if (!response.ok) {
    throw new BackendAuthorizationError("rejected");
  }

  let category: unknown;

  try {
    category = await response.json();
  } catch {
    throw new BackendAuthorizationError("rejected");
  }

  if (!isBackendCategory(category)) {
    throw new BackendAuthorizationError("rejected");
  }

  return category;
}

export async function deactivateCategoryWithBackend(
  accessToken: string,
  id: number,
): Promise<string> {
  const backendUrl = process.env.BACKEND_URL;

  if (!backendUrl) {
    throw new BackendAuthorizationError("configuration");
  }

  let response: Response;

  try {
    response = await fetch(
      `${backendUrl.replace(/\/+$/, "")}/categories/delete-category/${id}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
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

  if (response.status === 404) {
    throw new BackendCategoryNotFoundError(
      await getCategoryErrorDetail(response, "The category could not be found."),
    );
  }

  if (response.status === 500) {
    throw new BackendCategoryDeactivationServerError();
  }

  if (!response.ok) {
    throw new BackendAuthorizationError("rejected");
  }

  let result: unknown;

  try {
    result = await response.json();
  } catch {
    throw new BackendAuthorizationError("rejected");
  }

  if (
    typeof result !== "object" ||
    result === null ||
    !("detail" in result) ||
    typeof result.detail !== "string"
  ) {
    throw new BackendAuthorizationError("rejected");
  }

  return result.detail;
}

async function getCategoryErrorDetail(
  response: Response,
  fallback: string,
): Promise<string> {
  try {
    const body: unknown = await response.json();
    if (
      typeof body === "object" &&
      body !== null &&
      "detail" in body &&
      typeof body.detail === "string"
    ) {
      return body.detail;
    }
  } catch {
    // Keep the fallback when the endpoint's error body is invalid.
  }

  return fallback;
}
