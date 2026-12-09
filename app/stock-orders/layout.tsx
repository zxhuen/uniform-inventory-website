import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Stock Orders | Uniform Inventory",
  description: "Create and review stock orders for your products.",
};

export const instant = false;

export default function StockOrdersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ProtectedStockOrders>{children}</ProtectedStockOrders>;
}

async function ProtectedStockOrders({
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
