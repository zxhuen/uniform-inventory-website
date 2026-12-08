import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAccessToken } from "@/features/auth/services/backend-session";
import {
  deactivateProductWithBackend,
  updateProductWithBackend,
} from "@/features/products/services/backend-products";
import {
  isProductUpdateInput,
  productErrorResponse,
} from "@/features/products/services/product-api";

function parseProductId(idParam: string): number | null {
  const id = Number(idParam);
  return /^\d+$/.test(idParam) && Number.isSafeInteger(id) && id > 0
    ? id
    : null;
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: idParam } = await params;
  const id = parseProductId(idParam);
  if (id === null) {
    return NextResponse.json({ error: "The product ID is invalid." }, { status: 422 });
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json(
      { error: "The product details are invalid." },
      { status: 422 },
    );
  }

  if (!isProductUpdateInput(input)) {
    return NextResponse.json(
      { error: "Provide at least one valid product field." },
      { status: 422 },
    );
  }

  const updateInput = {
    ...input,
    ...(typeof input.name === "string" ? { name: input.name.trim() } : {}),
    ...(typeof input.description === "string"
      ? { description: input.description.trim() || null }
      : {}),
    ...(typeof input.gender === "string"
      ? { gender: input.gender.trim() || null }
      : {}),
    ...(typeof input.unit_price === "string"
      ? { unit_price: input.unit_price.trim() }
      : {}),
  };
  if (
    ("name" in updateInput &&
      (typeof updateInput.name !== "string" ||
        !updateInput.name ||
        updateInput.name.length > 150)) ||
    ("unit_price" in updateInput &&
      (typeof updateInput.unit_price !== "string" ||
        !/^\d{1,8}(\.\d{1,2})?$/.test(updateInput.unit_price)))
  ) {
    return NextResponse.json(
      { error: "Check the product name and unit price." },
      { status: 422 },
    );
  }

  const auth = await getAuthenticatedAccessToken();
  if ("response" in auth) return auth.response;

  try {
    const product = await updateProductWithBackend(
      auth.accessToken,
      id,
      updateInput,
    );
    return NextResponse.json(product, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return productErrorResponse(error, "The product could not be updated.");
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: idParam } = await params;
  const id = parseProductId(idParam);
  if (id === null) {
    return NextResponse.json({ error: "The product ID is invalid." }, { status: 422 });
  }

  const auth = await getAuthenticatedAccessToken();
  if ("response" in auth) return auth.response;

  try {
    const detail = await deactivateProductWithBackend(auth.accessToken, id);
    return NextResponse.json(
      { detail },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return productErrorResponse(error, "The product could not be deactivated.");
  }
}
