import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Products | Uniform Inventory",
  description: "Manage products and categories in your Uniform Inventory catalog.",
};

export default function ProductsLayout({
  children,
}: LayoutProps<"/products">) {
  return children;
}
