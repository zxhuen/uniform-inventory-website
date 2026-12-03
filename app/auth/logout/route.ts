import { NextResponse } from "next/server";
import { createSupabaseRouteClient } from "@/lib/supabase/server";

function logoutResponse(status: number) {
  return NextResponse.json(
    status === 200 ? { success: true } : { error: "Unable to log out." },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST() {
  try {
    const supabase = await createSupabaseRouteClient();
    const { error } = await supabase.auth.signOut({ scope: "local" });

    if (error) {
      console.error("Supabase sign-out failed:", error);
      return logoutResponse(500);
    }

    return logoutResponse(200);
  } catch (error) {
    console.error("Logout request failed:", error);
    return logoutResponse(500);
  }
}
