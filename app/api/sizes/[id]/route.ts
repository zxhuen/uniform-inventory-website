import { NextRequest, NextResponse } from "next/server";
import { BackendAuthorizationError } from "@/features/auth/services/backend-auth";
import {
  BackendSizeError,
  deactivateSizeWithBackend,
  loadSizeWithBackend,
  updateSizeWithBackend,
  type UpdateSizeInput,
} from "@/features/sizes/services/backend-sizes";
import { getAuthenticatedAccessToken } from "@/features/auth/services/backend-session";

function parseSizeId(idParam: string): number | null {
  const id = Number(idParam);
  return /^\d+$/.test(idParam) && Number.isSafeInteger(id) && id > 0
    ? id
    : null;
}

function isUpdateSizeInput(value: unknown): value is UpdateSizeInput {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const input = value as Record<string, unknown>;
  return (
    Object.prototype.hasOwnProperty.call(input, "name") &&
    typeof input.name === "string" &&
    Boolean(input.name.trim()) &&
    input.name.trim().length <= 10
  );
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

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: idParam } = await params;
  const id = parseSizeId(idParam);

  if (id === null) {
    return NextResponse.json(
      { error: "The size ID is invalid." },
      { status: 422 },
    );
  }

  const auth = await getAuthenticatedAccessToken();
  if ("response" in auth) return auth.response;

  try {
    const size = await loadSizeWithBackend(auth.accessToken, id);
    return NextResponse.json(size, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return errorResponse(error, "The size could not be loaded.");
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: idParam } = await params;
  const id = parseSizeId(idParam);

  if (id === null) {
    return NextResponse.json(
      { error: "The size ID is invalid." },
      { status: 422 },
    );
  }

  let input: unknown;

  try {
    input = await request.json();
  } catch {
    return NextResponse.json(
      { error: "The size details are invalid." },
      { status: 422 },
    );
  }

  if (!isUpdateSizeInput(input)) {
    return NextResponse.json(
      { error: "Provide a non-blank size name of at most 10 characters." },
      { status: 422 },
    );
  }

  const auth = await getAuthenticatedAccessToken();
  if ("response" in auth) return auth.response;

  try {
    const size = await updateSizeWithBackend(auth.accessToken, id, {
      name: input.name.trim(),
    });
    return NextResponse.json(size, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return errorResponse(error, "The size could not be updated.");
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: idParam } = await params;
  const id = parseSizeId(idParam);

  if (id === null) {
    return NextResponse.json(
      { error: "The size ID is invalid." },
      { status: 422 },
    );
  }

  const auth = await getAuthenticatedAccessToken();
  if ("response" in auth) return auth.response;

  try {
    const detail = await deactivateSizeWithBackend(auth.accessToken, id);
    return NextResponse.json(
      { detail },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error, "The size could not be deactivated.");
  }
}
