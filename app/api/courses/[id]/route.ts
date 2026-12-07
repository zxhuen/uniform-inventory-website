import { NextRequest, NextResponse } from "next/server";
import {
  BackendCourseError,
  deactivateCourseWithBackend,
  loadCourseWithBackend,
  updateCourseWithBackend,
  type UpdateCourseInput,
} from "@/features/courses/services/backend-courses";
import { BackendAuthorizationError } from "@/features/auth/services/backend-auth";
import { getAuthenticatedAccessToken } from "@/features/auth/services/backend-session";

function parseCourseId(idParam: string): number | null {
  const id = Number(idParam);
  return /^\d+$/.test(idParam) && Number.isSafeInteger(id) && id > 0
    ? id
    : null;
}

function isUpdateCourseInput(value: unknown): value is UpdateCourseInput {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const input = value as Record<string, unknown>;
  const hasCode = Object.prototype.hasOwnProperty.call(input, "code");
  const hasName = Object.prototype.hasOwnProperty.call(input, "name");

  if (!hasCode && !hasName) return false;

  return (
    (!hasCode ||
      (typeof input.code === "string" &&
        Boolean(input.code.trim()) &&
        input.code.trim().length <= 50)) &&
    (!hasName ||
      (typeof input.name === "string" &&
        Boolean(input.name.trim()) &&
        input.name.trim().length <= 150))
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
  if (error instanceof BackendCourseError) {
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
  const id = parseCourseId(idParam);

  if (id === null) {
    return NextResponse.json(
      { error: "The course ID is invalid." },
      { status: 422 },
    );
  }

  const auth = await getAuthenticatedAccessToken();
  if ("response" in auth) return auth.response;

  try {
    const course = await loadCourseWithBackend(auth.accessToken, id);
    return NextResponse.json(course, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return errorResponse(error, "The course could not be loaded.");
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: idParam } = await params;
  const id = parseCourseId(idParam);

  if (id === null) {
    return NextResponse.json(
      { error: "The course ID is invalid." },
      { status: 422 },
    );
  }

  let input: unknown;

  try {
    input = await request.json();
  } catch {
    return NextResponse.json(
      { error: "The course details are invalid." },
      { status: 422 },
    );
  }

  if (!isUpdateCourseInput(input)) {
    return NextResponse.json(
      {
        error:
          "Provide at least one non-blank course code or name within the allowed length.",
      },
      { status: 422 },
    );
  }

  const courseData: UpdateCourseInput = {};
  if (input.code !== undefined) courseData.code = input.code.trim();
  if (input.name !== undefined) courseData.name = input.name.trim();

  const auth = await getAuthenticatedAccessToken();
  if ("response" in auth) return auth.response;

  try {
    const course = await updateCourseWithBackend(auth.accessToken, id, courseData);
    return NextResponse.json(course, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return errorResponse(error, "The course could not be updated.");
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: idParam } = await params;
  const id = parseCourseId(idParam);

  if (id === null) {
    return NextResponse.json(
      { error: "The course ID is invalid." },
      { status: 422 },
    );
  }

  const auth = await getAuthenticatedAccessToken();
  if ("response" in auth) return auth.response;

  try {
    const detail = await deactivateCourseWithBackend(auth.accessToken, id);
    return NextResponse.json(
      { detail },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error, "The course could not be deactivated.");
  }
}
