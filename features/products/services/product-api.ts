import { NextResponse } from "next/server";
import { BackendAuthorizationError } from "@/features/auth/services/backend-auth";
import {
  BackendProductError,
  type ProductUpdateInput,
} from "./backend-products";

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

export function productErrorResponse(error: unknown, fallback: string) {
  if (error instanceof BackendProductError) {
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

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isProductInput(value: unknown): value is {
  category_id: number;
  course_id: number | null;
  name: string;
  description: string | null;
  gender: string | null;
  size_id: number | null;
  unit_price: string;
} {
  if (!isRecord(value)) return false;

  return (
    typeof value.category_id === "number" &&
    Number.isInteger(value.category_id) &&
    (typeof value.course_id === "number" || value.course_id === null) &&
    typeof value.name === "string" &&
    (typeof value.description === "string" || value.description === null) &&
    (typeof value.gender === "string" || value.gender === null) &&
    (typeof value.size_id === "number" || value.size_id === null) &&
    typeof value.unit_price === "string"
  );
}

export function isProductUpdateInput(
  value: unknown,
): value is ProductUpdateInput {
  if (!isRecord(value)) return false;
  const allowedFields = new Set([
    "category_id",
    "course_id",
    "name",
    "description",
    "gender",
    "size_id",
    "unit_price",
  ]);
  if (Object.keys(value).some((key) => !allowedFields.has(key))) return false;

  const integerOrNull = (field: unknown) =>
    field === null ||
    (typeof field === "number" && Number.isInteger(field));
  const stringOrNull = (field: unknown) =>
    typeof field === "string" || field === null;

  return (
    ("category_id" in value
      ? typeof value.category_id === "number" &&
        Number.isInteger(value.category_id)
      : true) &&
    ("course_id" in value ? integerOrNull(value.course_id) : true) &&
    ("name" in value ? typeof value.name === "string" : true) &&
    ("description" in value ? stringOrNull(value.description) : true) &&
    ("gender" in value ? stringOrNull(value.gender) : true) &&
    ("size_id" in value ? integerOrNull(value.size_id) : true) &&
    ("unit_price" in value ? typeof value.unit_price === "string" : true) &&
    Object.keys(value).length > 0
  );
}
