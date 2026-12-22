import { NextResponse } from "next/server";
import { getAuthenticatedAccessToken } from "@/features/auth/services/backend-session";
import { loadSalesProductOptionsWithBackend } from "@/features/sales/services/backend-sales";
import { salesErrorResponse } from "@/features/sales/services/sales-api";

export async function GET() {
  const auth = await getAuthenticatedAccessToken();
  if ("response" in auth) return auth.response;

  try {
    const options = await loadSalesProductOptionsWithBackend(auth.accessToken);
    return NextResponse.json(options, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return salesErrorResponse(
      error,
      "Sales product options could not be loaded.",
    );
  }
}
