import { NextRequest, NextResponse } from "next/server";
import {
  BackendCourseError,
  createCourseWithBackend,
  loadCoursesWithBackend,
  type CreateCourseInput,
} from "@/features/courses/services/backend-courses";
import { getAuthenticatedAccessToken } from "@/features/auth/services/backend-session";
import { BackendAuthorizationError } from "@/features/auth/services/backend-auth";

function isCreateCourseInput(value: unknown): value is CreateCourseInput {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const input = value as Record<string, unknown>;
  return typeof input.code === "string" && typeof input.name === "string";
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

export async function GET() {
  const auth = await getAuthenticatedAccessToken();
  if ("response" in auth) return auth.response;

  try {
    const courses = await loadCoursesWithBackend(auth.accessToken);
    return NextResponse.json(courses, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof BackendCourseError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status, headers: { "Cache-Control": "no-store" } },
      );
    }

    if (error instanceof BackendAuthorizationError) {
      return NextResponse.json(
        { error: "Courses could not be loaded." },
        {
          status: getAuthorizationErrorStatus(error.reason),
          headers: { "Cache-Control": "no-store" },
        },
      );
    }

    return NextResponse.json(
      { error: "Courses could not be loaded." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export async function POST(request: NextRequest) {
  let input: unknown;

  try {
    input = await request.json();
  } catch {
    return NextResponse.json(
      { error: "The course details are invalid." },
      { status: 422 },
    );
  }

  if (!isCreateCourseInput(input)) {
    return NextResponse.json(
      { error: "A course code and name are required." },
      { status: 422 },
    );
  }

  const courseData = {
    code: input.code.trim(),
    name: input.name.trim(),
  };

  if (
    !courseData.code ||
    courseData.code.length > 50 ||
    !courseData.name ||
    courseData.name.length > 150
  ) {
    return NextResponse.json(
      {
        error:
          "Course code must be 1–50 characters and course name 1–150 characters.",
      },
      { status: 422 },
    );
  }

  const auth = await getAuthenticatedAccessToken();
  if ("response" in auth) return auth.response;

  try {
    const course = await createCourseWithBackend(auth.accessToken, courseData);
    return NextResponse.json(course, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof BackendCourseError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status, headers: { "Cache-Control": "no-store" } },
      );
    }

    if (error instanceof BackendAuthorizationError) {
      return NextResponse.json(
        { error: "The course could not be created." },
        {
          status: getAuthorizationErrorStatus(error.reason),
          headers: { "Cache-Control": "no-store" },
        },
      );
    }

    return NextResponse.json(
      { error: "The course could not be created." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
