import { NextRequest, NextResponse } from "next/server";
import { BackendAuthorizationError } from "@/features/auth/services/backend-auth";
import {
  BackendSizeError,
  createSizeWithBackend,
  loadSizesWithBackend,
  type CreateSizeInput,
} from "@/features/sizes/services/backend-sizes";
import { getAuthenticatedAccessToken } from "@/features/auth/services/backend-session";

function isCreateSizeInput(value: unknown): value is CreateSizeInput {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const input = value as Record<string, unknown>;
  return typeof input.name === "string";
}

function getAuthorizationErrorStatus(
  reason: BackendAuthorizationError["reason"],
) {
  switch (reason) {
    case "unauthorized":
      return 401;
    case "forbidden":
      return 403;
    case "unavailable":
      return 503;
    case "configuration":
      return 500;
    case "rejected":
      return 502;
  }
}

function errorResponse(error: unknown, fallback: string) {
  if (error instanceof BackendSizeError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.status, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (error instanceof BackendAuthorizationError) {
    return NextResponse.json(
      { error: fallback },
      {
        status: getAuthorizationErrorStatus(error.reason),
        headers: { "Cache-Control": "no-store" },
      },
    );
  }

  return NextResponse.json(
    { error: fallback },
    { status: 500, headers: { "Cache-Control": "no-store" } },
  );
}

export async function GET() {
  const auth = await getAuthenticatedAccessToken();
  if ("response" in auth) return auth.response;

  try {
    const sizes = await loadSizesWithBackend(auth.accessToken);
    return NextResponse.json(sizes, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return errorResponse(error, "Sizes could not be loaded.");
  }
}

export async function POST(request: NextRequest) {
  let input: unknown;

  try {
    input = await request.json();
  } catch {
    return NextResponse.json(
      { error: "The size details are invalid." },
      { status: 422 },
    );
  }

  if (!isCreateSizeInput(input)) {
    return NextResponse.json(
      { error: "A size name is required." },
      { status: 422 },
    );
  }

  const name = input.name.trim();

  if (!name || name.length > 10) {
    return NextResponse.json(
      { error: "Size name must be 1–10 characters." },
      { status: 422 },
    );
  }

  const auth = await getAuthenticatedAccessToken();
  if ("response" in auth) return auth.response;

  try {
    const size = await createSizeWithBackend(auth.accessToken, { name });
    return NextResponse.json(size, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return errorResponse(error, "The size could not be created.");
  }
}
