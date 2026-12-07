import { NextResponse } from "next/server";
import { createSupabaseRouteClient } from "@/lib/supabase/server";

export async function getAuthenticatedAccessToken(): Promise<
  { accessToken: string } | { response: NextResponse }
> {
  let supabase: Awaited<ReturnType<typeof createSupabaseRouteClient>>;

  try {
    supabase = await createSupabaseRouteClient();
  } catch {
    return {
      response: NextResponse.json(
        { error: "Authentication is not configured." },
        { status: 500 },
      ),
    };
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return {
      response: NextResponse.json(
        { error: "Sign in to manage courses." },
        { status: 401 },
      ),
    };
  }

  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError || !session?.access_token) {
    return {
      response: NextResponse.json(
        { error: "Your session has expired." },
        { status: 401 },
      ),
    };
  }

  return { accessToken: session.access_token };
}
