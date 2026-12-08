import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAccessToken } from "@/features/auth/services/backend-session";
import {
  addStockWithBackend,
  loadInventoryWithBackend,
} from "@/features/inventory/services/backend-inventory";
import {
  inventoryErrorResponse,
  isAddStockInput,
} from "@/features/inventory/services/inventory-api";

export async function GET(request: NextRequest) {
  const rawCategoryId = request.nextUrl.searchParams.get("category_id");
  let categoryId: number | null = null;
  if (rawCategoryId !== null) {
    categoryId = Number(rawCategoryId);
    if (
      !/^\d+$/.test(rawCategoryId) ||
      !Number.isSafeInteger(categoryId) ||
      categoryId <= 0
    ) {
      return NextResponse.json(
        { error: "The category ID is invalid." },
        { status: 422 },
      );
    }
  }

  const auth = await getAuthenticatedAccessToken();
  if ("response" in auth) return auth.response;

  try {
    const inventory = await loadInventoryWithBackend(
      auth.accessToken,
      categoryId,
    );
    return NextResponse.json(inventory, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return inventoryErrorResponse(error, "Inventory could not be loaded.");
  }
}

export async function POST(request: NextRequest) {
  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json(
      { error: "The stock details are invalid." },
      { status: 422 },
    );
  }

  if (!isAddStockInput(input)) {
    return NextResponse.json(
      {
        error:
          "Choose a product and provide a positive whole-number quantity.",
      },
      { status: 422 },
    );
  }

  const auth = await getAuthenticatedAccessToken();
  if ("response" in auth) return auth.response;

  try {
    const inventory = await addStockWithBackend(auth.accessToken, {
      ...input,
      notes: input.notes?.trim() || null,
    });
    return NextResponse.json(inventory, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return inventoryErrorResponse(error, "Stock could not be added.");
  }
}
