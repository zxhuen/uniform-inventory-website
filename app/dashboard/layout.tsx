import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  BackendAuthorizationError,
  loadDashboardWithBackend,
  type BackendUser,
} from "@/features/auth/services/backend-auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { DashboardProfileProvider } from "./dashboard-profile-provider";

export const metadata: Metadata = {
  title: "Dashboard | Uniform Inventory",
  description: "Your Uniform Inventory management dashboard.",
};

export const instant = false;

export default function DashboardLayout({
  children,
}: LayoutProps<"/dashboard">) {
  return <ProtectedDashboard>{children}</ProtectedDashboard>;
}

async function ProtectedDashboard({
  children,
}: {
  children: React.ReactNode;
}) {
  let supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>;

  try {
    supabase = await createSupabaseServerClient();
  } catch {
    redirect("/login?error=configuration");
  }

  let accessToken: string | null = null;

  try {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (!userError && user) {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (!sessionError) {
        accessToken = session?.access_token ?? null;
      }
    }
  } catch {
    redirect("/login?error=session");
  }

  if (!accessToken) {
    redirect("/login?error=session");
  }

  let profile: BackendUser | null = null;

  let backendError: BackendAuthorizationError | null = null;

  try {
    profile = await loadDashboardWithBackend(accessToken);
  } catch (error) {
    if (error instanceof BackendAuthorizationError) {
      backendError = error;
    } else {
      redirect("/login?error=backend_error");
    }
  }

  if (backendError) {
    switch (backendError.reason) {
      case "unauthorized":
        redirect("/login?error=session");
      case "forbidden":
        redirect("/login?error=unauthorized");
      case "unavailable":
        redirect("/login?error=backend_unavailable");
      case "configuration":
        redirect("/login?error=configuration");
      case "rejected":
        redirect("/login?error=backend_error");
    }
  }

  if (!profile) {
    redirect("/login?error=backend_error");
  }

  return (
    <DashboardProfileProvider profile={profile}>
      {children}
    </DashboardProfileProvider>
  );
}
