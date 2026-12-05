import { NextResponse, type NextRequest } from "next/server";
import {
  BackendCategoryConflictError,
  BackendAuthorizationError,
  createCategoryWithBackend,
  loadCategoriesWithBackend,
} from "@/features/auth/services/backend-auth";
import { createSupabaseRouteClient } from "@/lib/supabase/server";

function isCategoryInput(
  value: unknown,
): value is { name: string; description: string | null } {
  if (typeof value !== "object" || value === null) return false;

  const input = value as Record<string, unknown>;
  return (
    typeof input.name === "string" &&
    (typeof input.description === "string" || input.description === null)
  );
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

export async function GET() {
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
      { error: "Sign in to view categories." },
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
    const categories = await loadCategoriesWithBackend(session.access_token);

    return NextResponse.json(categories, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof BackendAuthorizationError) {
      return NextResponse.json(
        { error: "Categories could not be loaded." },
        {
          status: getErrorStatus(error.reason),
          headers: { "Cache-Control": "no-store" },
        },
      );
    }

    return NextResponse.json(
      { error: "Categories could not be loaded." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export async function POST(request: NextRequest) {
  let input: unknown;

  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request." }, { status: 400 });
  }

  if (!isCategoryInput(input)) {
    return NextResponse.json(
      { error: "A category name and description are required." },
      { status: 400 },
    );
  }

  const name = input.name.trim();
  const description = input.description?.trim() || null;

  if (!name) {
    return NextResponse.json(
      { error: "Category name cannot be empty." },
      { status: 400 },
    );
  }

  if (description && description.split(/\s+/).length > 100) {
    return NextResponse.json(
      { error: "Description must contain at most 100 words." },
      { status: 400 },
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
    return NextResponse.json({ error: "Sign in to add a category." }, { status: 401 });
  }

  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError || !session?.access_token) {
    return NextResponse.json({ error: "Your session has expired." }, { status: 401 });
  }

  try {
    const category = await createCategoryWithBackend(session.access_token, {
      name,
      description,
    });

    return NextResponse.json(category, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof BackendCategoryConflictError) {
      return NextResponse.json(
        { error: error.message },
        { status: 409, headers: { "Cache-Control": "no-store" } },
      );
    }

    if (error instanceof BackendAuthorizationError) {
      const status = getErrorStatus(error.reason);
      return NextResponse.json(
        { error: "The category could not be created." },
        { status, headers: { "Cache-Control": "no-store" } },
      );
    }

    return NextResponse.json(
      { error: "The category could not be created." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
