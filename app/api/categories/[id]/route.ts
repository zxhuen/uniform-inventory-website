import { NextResponse, type NextRequest } from "next/server";
import {
  BackendAuthorizationError,
  BackendCategoryConflictError,
  BackendCategoryDeactivationServerError,
  BackendCategoryNotFoundError,
  BackendCategoryServerError,
  BackendCategoryValidationError,
  deactivateCategoryWithBackend,
  updateCategoryWithBackend,
  type UpdateCategoryInput,
} from "@/features/auth/services/backend-auth";
import { createSupabaseRouteClient } from "@/lib/supabase/server";

function isUpdateCategoryInput(value: unknown): value is UpdateCategoryInput {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const input = value as Record<string, unknown>;
  const hasName = Object.prototype.hasOwnProperty.call(input, "name");
  const hasDescription = Object.prototype.hasOwnProperty.call(
    input,
    "description",
  );

  if (!hasName && !hasDescription) {
    return false;
  }

  if (hasName && (typeof input.name !== "string" || !input.name.trim())) {
    return false;
  }

  if (
    hasDescription &&
    input.description !== null &&
    (typeof input.description !== "string" ||
      !input.description.trim() ||
      input.description.trim().split(/\s+/).length > 100)
  ) {
    return false;
  }

  return true;
}

function getErrorStatus(reason: BackendAuthorizationError["reason"]) {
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

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: idParam } = await params;
  const id = Number(idParam);

  if (!/^\d+$/.test(idParam) || !Number.isSafeInteger(id) || id < 1) {
    return NextResponse.json(
      { error: "The category ID is invalid." },
      { status: 422 },
    );
  }

  let input: unknown;

  try {
    input = await request.json();
  } catch {
    return NextResponse.json(
      { error: "The category details are invalid." },
      { status: 422 },
    );
  }

  if (!isUpdateCategoryInput(input)) {
    return NextResponse.json(
      {
        error:
          "Provide a non-blank name and/or a non-blank description of at most 100 words.",
      },
      { status: 422 },
    );
  }

  let supabase: Awaited<ReturnType<typeof createSupabaseRouteClient>>;

  try {
    supabase = await createSupabaseRouteClient();
  } catch {
    return NextResponse.json(
      { error: "Authentication is not configured." },
      { status: 500 },
    );
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return NextResponse.json(
      { error: "Sign in to edit categories." },
      { status: 401 },
    );
  }

  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError || !session?.access_token) {
    return NextResponse.json(
      { error: "Your session has expired." },
      { status: 401 },
    );
  }

  try {
    const category = await updateCategoryWithBackend(
      session.access_token,
      id,
      input,
    );

    return NextResponse.json(category, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (
      error instanceof BackendCategoryNotFoundError ||
      error instanceof BackendCategoryConflictError ||
      error instanceof BackendCategoryServerError ||
      error instanceof BackendCategoryValidationError
    ) {
      const status =
        error instanceof BackendCategoryNotFoundError
          ? 404
          : error instanceof BackendCategoryConflictError
            ? 409
            : error instanceof BackendCategoryServerError
              ? 500
              : 422;

      return NextResponse.json(
        { error: error.message },
        { status, headers: { "Cache-Control": "no-store" } },
      );
    }

    if (error instanceof BackendAuthorizationError) {
      return NextResponse.json(
        { error: "The category could not be updated." },
        {
          status: getErrorStatus(error.reason),
          headers: { "Cache-Control": "no-store" },
        },
      );
    }

    return NextResponse.json(
      { error: "The category could not be updated." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: idParam } = await params;
  const id = Number(idParam);

  if (!/^\d+$/.test(idParam) || !Number.isSafeInteger(id) || id < 1) {
    return NextResponse.json(
      { error: "The category ID is invalid." },
      { status: 422 },
    );
  }

  let supabase: Awaited<ReturnType<typeof createSupabaseRouteClient>>;

  try {
    supabase = await createSupabaseRouteClient();
  } catch {
    return NextResponse.json(
      { error: "Authentication is not configured." },
      { status: 500 },
    );
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return NextResponse.json(
      { error: "Sign in to delete categories." },
      { status: 401 },
    );
  }

  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError || !session?.access_token) {
    return NextResponse.json(
      { error: "Your session has expired." },
      { status: 401 },
    );
  }

  try {
    const detail = await deactivateCategoryWithBackend(
      session.access_token,
      id,
    );

    return NextResponse.json(
      { detail },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof BackendCategoryNotFoundError) {
      return NextResponse.json(
        { error: error.message },
        { status: 404, headers: { "Cache-Control": "no-store" } },
      );
    }

    if (error instanceof BackendCategoryDeactivationServerError) {
      return NextResponse.json(
        { error: error.message },
        { status: 500, headers: { "Cache-Control": "no-store" } },
      );
    }

    if (error instanceof BackendAuthorizationError) {
      return NextResponse.json(
        { error: "The category could not be deleted." },
        {
          status: getErrorStatus(error.reason),
          headers: { "Cache-Control": "no-store" },
        },
      );
    }

    return NextResponse.json(
      { error: "The category could not be deleted." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
