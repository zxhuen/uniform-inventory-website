import { BackendAuthorizationError } from "@/features/auth/services/backend-auth";

export type BackendCourse = {
  id: number;
  code: string;
  name: string;
  is_active: boolean;
};

export type CreateCourseInput = {
  code: string;
  name: string;
};

export type UpdateCourseInput = {
  code?: string;
  name?: string;
};

export class BackendCourseError extends Error {
  constructor(
    readonly status: 404 | 409 | 422 | 500,
    message: string,
  ) {
    super(message);
    this.name = "BackendCourseError";
  }
}

function isBackendCourse(value: unknown): value is BackendCourse {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const course = value as Record<string, unknown>;

  return (
    typeof course.id === "number" &&
    Number.isInteger(course.id) &&
    typeof course.code === "string" &&
    typeof course.name === "string" &&
    typeof course.is_active === "boolean"
  );
}

async function requestCourseBackend(
  path: string,
  method: "GET" | "POST" | "PUT" | "DELETE",
  accessToken: string,
  body?: CreateCourseInput | UpdateCourseInput,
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
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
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

  return response;
}

async function parseCourseError(
  response: Response,
  fallback: string,
): Promise<BackendCourseError> {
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
    return new BackendCourseError(response.status, message);
  }

  if (response.status >= 500) {
    return new BackendCourseError(500, fallback);
  }

  throw new BackendAuthorizationError("rejected");
}

async function parseCourse(response: Response): Promise<BackendCourse> {
  let course: unknown;

  try {
    course = await response.json();
  } catch {
    throw new BackendAuthorizationError("rejected");
  }

  if (!isBackendCourse(course)) {
    throw new BackendAuthorizationError("rejected");
  }

  return course;
}

export async function loadCoursesWithBackend(
  accessToken: string,
): Promise<BackendCourse[]> {
  const response = await requestCourseBackend("/courses", "GET", accessToken);

  if (!response.ok) {
    throw await parseCourseError(response, "Courses could not be loaded.");
  }

  let courses: unknown;

  try {
    courses = await response.json();
  } catch {
    throw new BackendAuthorizationError("rejected");
  }

  if (!Array.isArray(courses) || !courses.every(isBackendCourse)) {
    throw new BackendAuthorizationError("rejected");
  }

  return courses;
}

export async function loadCourseWithBackend(
  accessToken: string,
  id: number,
): Promise<BackendCourse> {
  const response = await requestCourseBackend(
    `/courses/get-course/${id}`,
    "GET",
    accessToken,
  );

  if (!response.ok) {
    throw await parseCourseError(response, "The course could not be loaded.");
  }

  return parseCourse(response);
}

export async function createCourseWithBackend(
  accessToken: string,
  input: CreateCourseInput,
): Promise<BackendCourse> {
  const response = await requestCourseBackend(
    "/courses/add-course",
    "POST",
    accessToken,
    input,
  );

  if (!response.ok) {
    throw await parseCourseError(response, "The course could not be created.");
  }

  return parseCourse(response);
}

export async function updateCourseWithBackend(
  accessToken: string,
  id: number,
  input: UpdateCourseInput,
): Promise<BackendCourse> {
  const response = await requestCourseBackend(
    `/courses/edit-course/${id}`,
    "PUT",
    accessToken,
    input,
  );

  if (!response.ok) {
    throw await parseCourseError(response, "The course could not be updated.");
  }

  return parseCourse(response);
}

export async function deactivateCourseWithBackend(
  accessToken: string,
  id: number,
): Promise<string> {
  const response = await requestCourseBackend(
    `/courses/delete-course/${id}`,
    "DELETE",
    accessToken,
  );

  if (!response.ok) {
    throw await parseCourseError(
      response,
      "The course could not be deactivated.",
    );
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
