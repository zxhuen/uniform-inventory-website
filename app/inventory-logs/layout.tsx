import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Inventory Logs | Uniform Inventory",
  description: "Review detailed inventory movement history.",
};

export const instant = false;

export default function InventoryLogsLayout({
  children,
}: LayoutProps<"/inventory-logs">) {
  return <ProtectedInventoryLogs>{children}</ProtectedInventoryLogs>;
}

async function ProtectedInventoryLogs({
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

  let isAuthenticated = false;
  try {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    isAuthenticated = !error && Boolean(user);
  } catch {
    redirect("/login?error=session");
  }

  if (!isAuthenticated) redirect("/login?error=session");
  return children;
}
