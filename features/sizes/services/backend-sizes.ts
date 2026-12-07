import { BackendAuthorizationError } from "@/features/auth/services/backend-auth";

export type BackendSize = {
  id: number;
  name: string;
  is_active: boolean;
};

export type CreateSizeInput = {
  name: string;
};

export type UpdateSizeInput = {
  name: string;
};

export class BackendSizeError extends Error {
  constructor(
    readonly status: 404 | 409 | 422 | 500,
    message: string,
  ) {
    super(message);
    this.name = "BackendSizeError";
  }
}

function isBackendSize(value: unknown): value is BackendSize {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const size = value as Record<string, unknown>;

  return (
    typeof size.id === "number" &&
    Number.isInteger(size.id) &&
    typeof size.name === "string" &&
    typeof size.is_active === "boolean"
  );
}

async function requestSizeBackend(
  path: string,
  method: "GET" | "POST" | "PUT" | "DELETE",
  accessToken: string,
  body?: CreateSizeInput | UpdateSizeInput,
): Promise<Response> {
  const backendUrl = process.env.BACKEND_URL;

  if (!backendUrl) {
    throw new BackendAuthorizationError("configuration");
  }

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

  if (response.status === 401) {
    throw new BackendAuthorizationError("unauthorized");
  }

  if (response.status === 403) {
    throw new BackendAuthorizationError("forbidden");
  }

  return response;
}

async function parseSizeError(
  response: Response,
  fallback: string,
): Promise<BackendSizeError> {
  let message = fallback;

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
    // Keep the operation-specific message when the backend body is invalid.
  }

  if (
    response.status === 404 ||
    response.status === 409 ||
    response.status === 422 ||
    response.status === 500
  ) {
    return new BackendSizeError(response.status, message);
  }

  if (response.status >= 500) {
    return new BackendSizeError(500, fallback);
  }

  throw new BackendAuthorizationError("rejected");
}

async function parseSize(response: Response): Promise<BackendSize> {
  let size: unknown;

  try {
    size = await response.json();
  } catch {
    throw new BackendAuthorizationError("rejected");
  }

  if (!isBackendSize(size)) {
    throw new BackendAuthorizationError("rejected");
  }

  return size;
}

export async function loadSizesWithBackend(
  accessToken: string,
): Promise<BackendSize[]> {
  const response = await requestSizeBackend("/sizes", "GET", accessToken);

  if (!response.ok) {
    throw await parseSizeError(response, "Sizes could not be loaded.");
  }

  let sizes: unknown;

  try {
    sizes = await response.json();
  } catch {
    throw new BackendAuthorizationError("rejected");
  }

  if (!Array.isArray(sizes) || !sizes.every(isBackendSize)) {
    throw new BackendAuthorizationError("rejected");
  }

  return sizes;
}

export async function loadSizeWithBackend(
  accessToken: string,
  id: number,
): Promise<BackendSize> {
  const response = await requestSizeBackend(
    `/sizes/get-size/${id}`,
    "GET",
    accessToken,
  );

  if (!response.ok) {
    throw await parseSizeError(response, "The size could not be loaded.");
  }

  return parseSize(response);
}

export async function createSizeWithBackend(
  accessToken: string,
  input: CreateSizeInput,
): Promise<BackendSize> {
  const response = await requestSizeBackend(
    "/sizes/add-size",
    "POST",
    accessToken,
    input,
  );

  if (!response.ok) {
    throw await parseSizeError(response, "The size could not be created.");
  }

  return parseSize(response);
}

export async function updateSizeWithBackend(
  accessToken: string,
  id: number,
  input: UpdateSizeInput,
): Promise<BackendSize> {
  const response = await requestSizeBackend(
    `/sizes/edit-size/${id}`,
    "PUT",
    accessToken,
    input,
  );

  if (!response.ok) {
    throw await parseSizeError(response, "The size could not be updated.");
  }

  return parseSize(response);
}

export async function deactivateSizeWithBackend(
  accessToken: string,
  id: number,
): Promise<string> {
  const response = await requestSizeBackend(
    `/sizes/delete-size/${id}`,
    "DELETE",
    accessToken,
  );

  if (!response.ok) {
    throw await parseSizeError(response, "The size could not be deactivated.");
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
