"use client";

import Link from "next/link";

const navigationItems = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Inventory", href: "/inventory" },
  { label: "Products", href: "/products" },
  { label: "Categories", href: "/categories" },
  { label: "Courses", href: "/courses" },
  { label: "Sizes", href: "/sizes" },
  { label: "Stock Orders", href: "/stock-orders" },
  { label: "Sales / Releases", href: "/sales" },
  { label: "Settings", href: "/settings" },
] as const;

export default function ProductsPage() {
  return (
    <div className="flex min-h-screen bg-[#F8F8F9] text-[#1D1D1F]">
      <aside className="hidden w-60 shrink-0 border-r border-[#E8E8ED] bg-white px-4 py-6 md:flex md:flex-col">
        <Link
          href="/dashboard"
          className="mb-9 px-3 text-sm font-medium tracking-[-0.01em] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D1D1F]"
        >
          Uniform Inventory
        </Link>
        <nav aria-label="Main navigation" className="space-y-1">
          {navigationItems.map((item) => {
            const isActive = item.href === "/products";
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`flex h-10 items-center rounded-lg px-3 text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D1D1F] ${
                  isActive
                    ? "bg-[#F5F5F7] font-medium text-[#1D1D1F]"
                    : "text-[#6E6E73] hover:bg-[#F5F5F7] hover:text-[#1D1D1F]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      <main className="min-w-0 flex-1">
        <header className="flex h-16 items-center justify-between border-b border-[#E8E8ED] bg-white px-5 sm:px-8">
          <div className="flex items-center gap-2 text-[13px] text-[#86868B]">
            <span>Workspace</span>
            <span aria-hidden="true" className="text-[#D2D2D7]">/</span>
            <span className="font-medium text-[#1D1D1F]">Products</span>
          </div>
          <Link
            href="/dashboard"
            className="rounded-lg px-3 py-2 text-[13px] font-medium text-[#6E6E73] transition-colors hover:bg-[#F5F5F7] hover:text-[#1D1D1F]"
          >
            Back to dashboard
          </Link>
        </header>

        <div className="mx-auto max-w-[1000px] px-5 py-8 sm:px-8 sm:py-10">
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-[0.12em] text-[#86868B]">
              Catalog
            </p>
            <h1 className="text-[30px] font-semibold tracking-[-0.045em] sm:text-[34px]">
              Products
            </h1>
          </div>

          <section aria-labelledby="products-heading" className="mt-9 rounded-xl border border-[#E8E8ED] bg-white">
            <div className="border-b border-[#E8E8ED] px-5 py-4">
              <h2 id="products-heading" className="text-base font-semibold">Products</h2>
            </div>
            <div className="px-5 py-16 text-center">
              <span className="mx-auto flex size-11 items-center justify-center rounded-xl bg-[#F5F5F7] text-[#6E6E73]">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="size-5">
                  <path d="m12 3 8.25 4.5v9L12 21l-8.25-4.5v-9L12 3Z" />
                  <path d="m3.75 7.5 8.25 4.5 8.25-4.5M12 12v9" />
                </svg>
              </span>
              <h3 className="mt-4 text-sm font-medium">No products yet</h3>
              <p className="mt-1 text-sm text-[#86868B]">Products will appear here when they are added.</p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
