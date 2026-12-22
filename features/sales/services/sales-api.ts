import { NextResponse } from "next/server";
import { BackendAuthorizationError } from "@/features/auth/services/backend-auth";
import { BackendSalesError, type SalesOrderCreateInput } from "./backend-sales";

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

export function salesErrorResponse(error: unknown, fallback: string) {
  if (error instanceof BackendSalesError) {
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseSalesProductsQuery(url: URL): {
  gender?: string;
  size_id?: number;
  category_id?: number;
  course_id?: number;
} | { error: string } {
  const gender = url.searchParams.get("gender")?.trim();
  const sizeId = url.searchParams.get("size_id");
  const categoryId = url.searchParams.get("category_id");
  const courseId = url.searchParams.get("course_id");
  const query: {
    gender?: string;
    size_id?: number;
    category_id?: number;
    course_id?: number;
  } = {};

  if (gender) query.gender = gender;
  if (sizeId) {
    const parsed = Number(sizeId);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      return { error: "Size must be a positive whole number." };
    }
    query.size_id = parsed;
  }
  if (categoryId) {
    const parsed = Number(categoryId);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      return { error: "Category must be a positive whole number." };
    }
    query.category_id = parsed;
  }
  if (courseId) {
    const parsed = Number(courseId);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      return { error: "Course must be a positive whole number." };
    }
    query.course_id = parsed;
  }
  return query;
}

export function isSalesOrderCreateInput(
  value: unknown,
): value is SalesOrderCreateInput {
  if (!isRecord(value)) return false;
  const allowedKeys = new Set(["student_id", "student", "items"]);
  if (Object.keys(value).some((key) => !allowedKeys.has(key))) return false;
  if (
    typeof value.student_id !== "number" ||
    !Number.isInteger(value.student_id) ||
    value.student_id <= 0
  ) {
    return false;
  }
  if (!Array.isArray(value.items) || value.items.length === 0) return false;

  const productIds = new Set<number>();
  const itemsValid = value.items.every((item) => {
    if (!isRecord(item)) return false;
    if (
      Object.keys(item).some(
        (key) => key !== "product_id" && key !== "quantity",
      )
    ) {
      return false;
    }
    if (
      typeof item.product_id !== "number" ||
      !Number.isInteger(item.product_id) ||
      item.product_id <= 0 ||
      typeof item.quantity !== "number" ||
      !Number.isInteger(item.quantity) ||
      item.quantity <= 0 ||
      productIds.has(item.product_id)
    ) {
      return false;
    }
    productIds.add(item.product_id);
    return true;
  });
  if (!itemsValid) return false;

  if (value.student == null) return true;
  if (!isRecord(value.student)) return false;
  if (
    Object.keys(value.student).some(
      (key) =>
        !["course_id", "last_name", "first_name", "middle_initial"].includes(
          key,
        ),
    )
  ) {
    return false;
  }
  if (
    typeof value.student.course_id !== "number" ||
    !Number.isInteger(value.student.course_id) ||
    value.student.course_id <= 0
  ) {
    return false;
  }
  if (
    typeof value.student.last_name !== "string" ||
    value.student.last_name.trim().length === 0 ||
    value.student.last_name.trim().length > 100
  ) {
    return false;
  }
  if (
    typeof value.student.first_name !== "string" ||
    value.student.first_name.trim().length === 0 ||
    value.student.first_name.trim().length > 100
  ) {
    return false;
  }
  if (
    value.student.middle_initial !== undefined &&
    value.student.middle_initial !== null &&
    (typeof value.student.middle_initial !== "string" ||
      value.student.middle_initial.trim().length > 10)
  ) {
    return false;
  }
  return true;
}
