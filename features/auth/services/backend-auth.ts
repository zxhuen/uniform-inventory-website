export type BackendAuthFailure =
  | "unauthorized"
  | "forbidden"
  | "unavailable"
  | "rejected"
  | "configuration";

export class BackendAuthorizationError extends Error {
  constructor(readonly reason: BackendAuthFailure) {
    super(reason);
    this.name = "BackendAuthorizationError";
  }
}

export async function authorizeWithBackend(
  accessToken: string,
): Promise<void> {
  const backendUrl = process.env.BACKEND_URL;

  if (!backendUrl) {
    throw new BackendAuthorizationError("configuration");
  }

  let response: Response;

  try {
    response = await fetch(`${backendUrl.replace(/\/+$/, "")}/Login/`, {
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
}
