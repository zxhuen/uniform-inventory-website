import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Sizes | Uniform Inventory",
  description: "Manage sizes in your Uniform Inventory catalog.",
};

export const instant = false;

export default function SizesLayout({
  children,
}: LayoutProps<"/sizes">) {
  return <ProtectedSizes>{children}</ProtectedSizes>;
}

async function ProtectedSizes({ children }: { children: React.ReactNode }) {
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

  if (!isAuthenticated) {
    redirect("/login?error=session");
  }

  return children;
}
