import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAccessToken } from "@/features/auth/services/backend-session";
import {
  createSalesOrderWithBackend,
  type SalesOrderCreateInput,
} from "@/features/sales/services/backend-sales";
import {
  isSalesOrderCreateInput,
  salesErrorResponse,
} from "@/features/sales/services/sales-api";

export async function POST(request: NextRequest) {
  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json(
      { error: "The sales order details are invalid." },
      { status: 422 },
    );
  }

  if (!isSalesOrderCreateInput(input)) {
    return NextResponse.json(
      {
        error:
          "Provide a valid student ID and at least one product with a positive whole-number quantity.",
      },
      { status: 422 },
    );
  }

  const payload: SalesOrderCreateInput = {
    student_id: input.student_id,
    items: input.items.map((item) => ({
      product_id: item.product_id,
      quantity: item.quantity,
    })),
    ...(input.student
      ? {
          student: {
            course_id: input.student.course_id,
            last_name: input.student.last_name.trim(),
            first_name: input.student.first_name.trim(),
            middle_initial: input.student.middle_initial?.trim() || null,
          },
        }
      : {}),
  };

  const auth = await getAuthenticatedAccessToken();
  if ("response" in auth) return auth.response;

  try {
    const order = await createSalesOrderWithBackend(auth.accessToken, payload);
    return NextResponse.json(order, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return salesErrorResponse(error, "The sales order could not be created.");
  }
}
