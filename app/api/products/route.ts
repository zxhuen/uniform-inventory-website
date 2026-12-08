import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAccessToken } from "@/features/auth/services/backend-session";
import {
  createProductWithBackend,
  loadProductsWithBackend,
} from "@/features/products/services/backend-products";
import {
  isProductInput,
  productErrorResponse,
} from "@/features/products/services/product-api";

export async function GET() {
  const auth = await getAuthenticatedAccessToken();
  if ("response" in auth) return auth.response;

  try {
    const products = await loadProductsWithBackend(auth.accessToken);
    return NextResponse.json(products, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return productErrorResponse(error, "Products could not be loaded.");
  }
}

export async function POST(request: NextRequest) {
  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json(
      { error: "The product details are invalid." },
      { status: 422 },
    );
  }

  if (!isProductInput(input)) {
    return NextResponse.json(
      { error: "Provide all required product details." },
      { status: 422 },
    );
  }

  const productInput = {
    ...input,
    name: input.name.trim(),
    description: input.description?.trim() || null,
    gender: input.gender?.trim() || null,
    unit_price: input.unit_price.trim(),
  };
  if (
    !productInput.name ||
    productInput.name.length > 150 ||
    !/^\d{1,8}(\.\d{1,2})?$/.test(productInput.unit_price)
  ) {
    return NextResponse.json(
      {
        error:
          "Product name must be 1–150 characters and unit price must be a non-negative amount with up to 2 decimal places.",
      },
      { status: 422 },
    );
  }

  const auth = await getAuthenticatedAccessToken();
  if ("response" in auth) return auth.response;

  try {
    const product = await createProductWithBackend(
      auth.accessToken,
      productInput,
    );
    return NextResponse.json(product, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return productErrorResponse(error, "The product could not be created.");
  }
}
