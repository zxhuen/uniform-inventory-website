import { NextResponse, type NextRequest } from "next/server";
import {
  authorizeWithBackend,
  BackendAuthorizationError,
} from "@/features/auth/services/backend-auth";
import { createSupabaseRouteClient } from "@/lib/supabase/server";

function loginRedirect(request: NextRequest, error: string) {
  const url = new URL("/login", request.url);
  url.searchParams.set("error", error);
  const response = NextResponse.redirect(url);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

function getLoginError(reason: BackendAuthorizationError["reason"]) {
  switch (reason) {
    case "unauthorized":
      return "session";
    case "forbidden":
      return "unauthorized";
    case "unavailable":
      return "backend_unavailable";
    case "configuration":
      return "configuration";
    case "rejected":
      return "backend_error";
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const providerError = searchParams.get("error");

  if (providerError) {
    return loginRedirect(
      request,
      providerError === "access_denied" ? "cancelled" : "oauth",
    );
  }

  const code = searchParams.get("code");
  if (!code) {
    return loginRedirect(request, "session");
  }

  let supabase: Awaited<ReturnType<typeof createSupabaseRouteClient>>;

  try {
    supabase = await createSupabaseRouteClient();
  } catch {
    return loginRedirect(request, "configuration");
  }

  try {
    const { error: exchangeError } =
      await supabase.auth.exchangeCodeForSession(code);

    if (exchangeError) {
      return loginRedirect(request, "oauth");
    }

    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError || !session?.access_token) {
      await supabase.auth.signOut({ scope: "local" });
      return loginRedirect(request, "session");
    }

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      await supabase.auth.signOut({ scope: "local" });
      return loginRedirect(request, "session");
    }

    try {
      await authorizeWithBackend(session.access_token);
    } catch (error) {
      if (error instanceof BackendAuthorizationError) {
        if (
          error.reason === "unauthorized" ||
          error.reason === "forbidden"
        ) {
          await supabase.auth.signOut({ scope: "local" });
        }

        return loginRedirect(request, getLoginError(error.reason));
      }

      return loginRedirect(request, "backend_error");
    }

    const response = NextResponse.redirect(new URL("/dashboard", request.url));
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch {
    return loginRedirect(request, "oauth");
  }
}
