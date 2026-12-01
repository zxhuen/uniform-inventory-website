import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Dashboard | Uniform Inventory",
  description: "Your Uniform Inventory management dashboard.",
};

export default function DashboardLayout({
  children,
}: LayoutProps<"/dashboard">) {
  return children;
}
