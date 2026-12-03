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

export class BackendAuthorizationError extends Error {
  constructor(readonly reason: BackendAuthFailure) {
    super(reason);
    this.name = "BackendAuthorizationError";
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

export async function authorizeWithBackend(
  accessToken: string,
): Promise<BackendUser> {
  const backendUrl = process.env.BACKEND_URL;

  if (!backendUrl) {
    throw new BackendAuthorizationError("configuration");
  }

  let response: Response;

  try {
    response = await fetch(`${backendUrl.replace(/\/+$/, "")}/login/`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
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

  if (!response.ok) {
    throw new BackendAuthorizationError("rejected");
  }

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
