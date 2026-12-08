import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Inventory | Uniform Inventory",
  description: "Review stock levels and add inventory for your products.",
};

export const instant = false;

export default function InventoryLayout({
  children,
}: LayoutProps<"/inventory">) {
  return <ProtectedInventory>{children}</ProtectedInventory>;
}

async function ProtectedInventory({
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
