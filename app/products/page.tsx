"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { FormEvent } from "react";

type Category = {
  id: string;
  name: string;
};

type Product = {
  id: string;
  name: string;
  sku: string;
  categoryId: string;
  price: number;
  stock: number;
};

type Catalog = {
  categories: Category[];
  products: Product[];
};

const initialCatalog: Catalog = {
  categories: [
    { id: "tops", name: "Tops" },
    { id: "bottoms", name: "Bottoms" },
    { id: "outerwear", name: "Outerwear" },
    { id: "accessories", name: "Accessories" },
  ],
  products: [
    {
      id: "classic-polo",
      name: "Classic Uniform Polo",
      sku: "TOP-001",
      categoryId: "tops",
      price: 28,
      stock: 48,
    },
    {
      id: "everyday-chinos",
      name: "Everyday Chinos",
      sku: "BOT-014",
      categoryId: "bottoms",
      price: 42,
      stock: 26,
    },
    {
      id: "zip-jacket",
      name: "Lightweight Zip Jacket",
      sku: "OUT-008",
      categoryId: "outerwear",
      price: 56,
      stock: 12,
    },
    {
      id: "canvas-belt",
      name: "Canvas Web Belt",
      sku: "ACC-003",
      categoryId: "accessories",
      price: 18,
      stock: 0,
    },
  ],
};

const categoryColors = [
  "bg-[#EFF5F0] text-[#49745A]",
  "bg-[#F2EFF8] text-[#735B95]",
  "bg-[#F9F1E8] text-[#9A6A39]",
  "bg-[#EAF2F6] text-[#4D7186]",
  "bg-[#F8ECEE] text-[#A65E6D]",
];

const navigationItems = [
  { label: "Dashboard", href: "/dashboard", icon: "dashboard" },
  { label: "Inventory", href: "/inventory", icon: "inventory" },
  { label: "Products", href: "/products", icon: "products" },
  { label: "Stock Orders", href: "/stock-orders", icon: "orders" },
  { label: "Sales / Releases", href: "/sales", icon: "sales" },
  { label: "Settings", href: "/settings", icon: "settings" },
] as const;

type IconName = (typeof navigationItems)[number]["icon"];

function NavigationIcon({ name }: { name: IconName }) {
  const paths: Record<IconName, React.ReactNode> = {
    dashboard: (
      <>
        <rect x="3.75" y="3.75" width="6.25" height="6.25" rx="1" />
        <rect x="14" y="3.75" width="6.25" height="6.25" rx="1" />
        <rect x="3.75" y="14" width="6.25" height="6.25" rx="1" />
        <rect x="14" y="14" width="6.25" height="6.25" rx="1" />
      </>
    ),
    inventory: (
      <>
        <path d="m12 3 8.25 4.5v9L12 21l-8.25-4.5v-9L12 3Z" />
        <path d="m3.75 7.5 8.25 4.5 8.25-4.5M12 12v9m-4.1-15.8 8.2 4.5" />
      </>
    ),
    products: (
      <>
        <path d="M20.2 13.2 13 20.4a1.8 1.8 0 0 1-2.55 0L3.6 13.55a1.8 1.8 0 0 1 0-2.55l7.2-7.2H18a2 2 0 0 1 2 2v7.4Z" />
        <circle cx="15.5" cy="8.5" r="1" />
      </>
    ),
    orders: (
      <>
        <path d="M7 7h13l-3-3m3 3-3 3M17 17H4l3 3m-3-3 3-3" />
      </>
    ),
    sales: (
      <>
        <path d="M6 3.75h9l3 3v13.5H6z" />
        <path d="M14.75 3.75v3.5h3.5M9 12h6m-6 3.5h6" />
      </>
    ),
    settings: (
      <>
        <path d="M12 8.75a3.25 3.25 0 1 0 0 6.5 3.25 3.25 0 0 0 0-6.5Z" />
        <path d="m19.4 15 .1.1 1.3 1-1.5 2.6-1.6-.6a8 8 0 0 1-1.8 1l-.3 1.7h-3l-.3-1.7a8 8 0 0 1-1.8-1l-1.6.6-1.5-2.6 1.3-1a7 7 0 0 1 0-2l-1.3-1 1.5-2.6 1.6.6a8 8 0 0 1 1.8-1l.3-1.7h3l.3 1.7a8 8 0 0 1 1.8 1l1.6-.6 1.5 2.6-1.3 1a7 7 0 0 1-.1 2Z" />
      </>
    ),
  };

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-[18px] shrink-0"
    >
      {paths[name]}
    </svg>
  );
}

function formatPrice(price: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(price);
}

function PackageIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="m12 3 8.25 4.5v9L12 21l-8.25-4.5v-9L12 3Z" />
      <path d="m3.75 7.5 8.25 4.5 8.25-4.5M12 12v9" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      className="size-4"
    >
      <path d="M10 4v12M4 10h12" />
    </svg>
  );
}

function ProductPage() {
  const [catalog, setCatalog] = useState(initialCatalog);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [categoryInputOpen, setCategoryInputOpen] = useState(false);
  const [categoryName, setCategoryName] = useState("");
  const [categoryDescription, setCategoryDescription] = useState("");
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [productName, setProductName] = useState("");
  const [sku, setSku] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [formError, setFormError] = useState("");

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return catalog.products.filter((product) => {
      const matchesCategory =
        categoryFilter === "all" || product.categoryId === categoryFilter;
      const matchesSearch =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.sku.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [catalog.products, categoryFilter, search]);

  const totalUnits = catalog.products.reduce(
    (total, product) => total + product.stock,
    0,
  );
  const lowStockCount = catalog.products.filter(
    (product) => product.stock > 0 && product.stock < 15,
  ).length;

  async function addCategory() {
    const name = categoryName.trim();
    const description = categoryDescription.trim();
    if (!name || isAddingCategory) return;

    if (description && description.split(/\s+/).length > 100) {
      setFormError("Category descriptions can contain at most 100 words.");
      return;
    }

    setFormError("");
    setIsAddingCategory(true);

    try {
      const response = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description: description || null }),
      });

      let result: unknown;
      try {
        result = await response.json();
      } catch {
        setFormError("The category service returned an invalid response.");
        return;
      }

      if (!response.ok) {
        const message =
          typeof result === "object" &&
          result !== null &&
          "error" in result &&
          typeof result.error === "string"
            ? result.error
            : "The category could not be created. Please try again.";
        setFormError(message);
        return;
      }

      if (
        typeof result !== "object" ||
        result === null ||
        !("id" in result) ||
        typeof result.id !== "number" ||
        !("name" in result) ||
        typeof result.name !== "string"
      ) {
        setFormError("The category service returned an invalid category.");
        return;
      }

      const category = { id: String(result.id), name: result.name };
      setCatalog((current) => ({
        ...current,
        categories: [...current.categories, category],
      }));
      setSelectedCategoryId(category.id);
      setCategoryName("");
      setCategoryDescription("");
      setCategoryInputOpen(false);
    } catch {
      setFormError("Unable to reach the category service. Please try again.");
    } finally {
      setIsAddingCategory(false);
    }
  }

  function addProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!productName.trim() || !selectedCategoryId) {
      setFormError("Add a product name and choose a category to continue.");
      return;
    }

    setCatalog((current) => ({
      ...current,
      products: [
        {
          id: `product-${crypto.randomUUID()}`,
          name: productName.trim(),
          sku: sku.trim() || `UNI-${String(current.products.length + 1).padStart(3, "0")}`,
          categoryId: selectedCategoryId,
          price: Number(price) || 0,
          stock: Number(stock) || 0,
        },
        ...current.products,
      ],
    }));
    setProductName("");
    setSku("");
    setPrice("");
    setStock("");
    setFormError("");
    setFormOpen(false);
  }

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
                className={`flex h-10 items-center gap-3 rounded-lg px-3 text-[13px] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D1D1F] ${
                  isActive
                    ? "bg-[#F5F5F7] font-medium text-[#1D1D1F]"
                    : "text-[#6E6E73] hover:bg-[#F5F5F7] hover:text-[#1D1D1F]"
                }`}
              >
                <NavigationIcon name={item.icon} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto rounded-xl bg-[#F7F7F8] p-4">
          <p className="text-xs font-medium text-[#1D1D1F]">Need a hand?</p>
          <p className="mt-1 text-xs leading-5 text-[#86868B]">
            Keep your catalog organized by grouping similar items.
          </p>
        </div>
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
            className="rounded-lg px-3 py-2 text-[13px] font-medium text-[#6E6E73] transition-colors hover:bg-[#F5F5F7] hover:text-[#1D1D1F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D1D1F]"
          >
            Back to dashboard
          </Link>
        </header>

        <div className="mx-auto max-w-[1200px] px-5 py-8 sm:px-8 sm:py-10">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-[0.12em] text-[#86868B]">
                Catalog
              </p>
              <h1 className="text-[30px] font-semibold tracking-[-0.045em] sm:text-[34px]">
                Products
              </h1>
              <p className="mt-2 text-sm text-[#6E6E73]">
                Manage your uniform catalog and keep every item in its place.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setFormOpen(true);
                setFormError("");
              }}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#1D1D1F] px-4 text-sm font-medium text-white transition-colors hover:bg-[#3A3A3C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D1D1F]"
            >
              <PlusIcon />
              Add product
            </button>
          </div>

          <section aria-label="Catalog overview" className="mt-8 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-[#E8E8ED] bg-white p-5">
              <p className="text-[13px] text-[#86868B]">Products</p>
              <p className="mt-3 text-2xl font-semibold tracking-[-0.04em]">
                {catalog.products.length}
              </p>
              <p className="mt-1 text-xs text-[#86868B]">Items in your catalog</p>
            </div>
            <div className="rounded-xl border border-[#E8E8ED] bg-white p-5">
              <p className="text-[13px] text-[#86868B]">Categories</p>
              <p className="mt-3 text-2xl font-semibold tracking-[-0.04em]">
                {catalog.categories.length}
              </p>
              <p className="mt-1 text-xs text-[#86868B]">Ways to organize products</p>
            </div>
            <div className="rounded-xl border border-[#E8E8ED] bg-white p-5">
              <p className="text-[13px] text-[#86868B]">Units in stock</p>
              <p className="mt-3 text-2xl font-semibold tracking-[-0.04em]">
                {totalUnits}
              </p>
              <p className="mt-1 text-xs text-[#86868B]">
                {lowStockCount} {lowStockCount === 1 ? "item needs" : "items need"} a restock
              </p>
            </div>
          </section>

          <section className="mt-8 overflow-hidden rounded-xl border border-[#E8E8ED] bg-white">
            <div className="flex flex-col gap-4 border-b border-[#E8E8ED] p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold tracking-[-0.02em]">All products</h2>
                <p className="mt-1 text-xs text-[#86868B]">
                  Browse and manage the items in your catalog.
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <label className="relative block">
                  <span className="sr-only">Search products</span>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#86868B]"
                  >
                    <circle cx="8.75" cy="8.75" r="5.75" />
                    <path d="m13 13 4 4" />
                  </svg>
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search products"
                    className="h-10 w-full rounded-lg border border-[#E8E8ED] bg-white pl-9 pr-3 text-[13px] outline-none transition focus:border-[#9A9AA0] sm:w-52"
                  />
                </label>
                <label>
                  <span className="sr-only">Filter by category</span>
                  <select
                    value={categoryFilter}
                    onChange={(event) => setCategoryFilter(event.target.value)}
                    className="h-10 w-full rounded-lg border border-[#E8E8ED] bg-white px-3 text-[13px] outline-none transition focus:border-[#9A9AA0] sm:w-40"
                  >
                    <option value="all">All categories</option>
                    {catalog.categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            {visibleProducts.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left">
                  <thead>
                    <tr className="bg-[#FAFAFB] text-[11px] font-medium uppercase tracking-[0.08em] text-[#86868B]">
                      <th scope="col" className="px-5 py-3.5">Product</th>
                      <th scope="col" className="px-5 py-3.5">Category</th>
                      <th scope="col" className="px-5 py-3.5">Price</th>
                      <th scope="col" className="px-5 py-3.5">In stock</th>
                      <th scope="col" className="px-5 py-3.5">SKU</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0F0F2]">
                    {visibleProducts.map((product) => {
                      const categoryIndex = catalog.categories.findIndex(
                        (category) => category.id === product.categoryId,
                      );
                      const category = catalog.categories[categoryIndex];
                      return (
                        <tr key={product.id} className="transition-colors hover:bg-[#FCFCFD]">
                          <th scope="row" className="px-5 py-4 font-medium">
                            <span className="flex items-center gap-3">
                              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#F5F5F7] text-[#6E6E73]">
                                <PackageIcon className="size-[18px]" />
                              </span>
                              <span className="text-[13px]">{product.name}</span>
                            </span>
                          </th>
                          <td className="px-5 py-4">
                            {category ? (
                              <span
                                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${categoryColors[categoryIndex % categoryColors.length]}`}
                              >
                                {category.name}
                              </span>
                            ) : (
                              <span className="text-xs text-[#86868B]">Uncategorized</span>
                            )}
                          </td>
                          <td className="px-5 py-4 text-[13px]">{formatPrice(product.price)}</td>
                          <td className="px-5 py-4">
                            <span
                              className={`text-[13px] ${product.stock === 0 ? "font-medium text-[#B34F4F]" : product.stock < 15 ? "text-[#9A6A39]" : "text-[#1D1D1F]"}`}
                            >
                              {product.stock === 0 ? "Out of stock" : product.stock}
                            </span>
                          </td>
                          <td className="px-5 py-4 font-mono text-xs text-[#86868B]">{product.sku}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="px-5 py-16 text-center">
                <span className="mx-auto flex size-11 items-center justify-center rounded-xl bg-[#F5F5F7] text-[#86868B]">
                  <PackageIcon />
                </span>
                <h3 className="mt-4 text-sm font-medium">No products found</h3>
                <p className="mt-1 text-sm text-[#86868B]">
                  Try another search or add a new product to your catalog.
                </p>
              </div>
            )}
            <div className="border-t border-[#E8E8ED] px-5 py-3 text-xs text-[#86868B]">
              Showing {visibleProducts.length} of {catalog.products.length} products
            </div>
          </section>
        </div>
      </main>

      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#1D1D1F]/30 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setFormOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-dialog-title"
            className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-[0_24px_80px_rgba(0,0,0,0.16)] sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.1em] text-[#86868B]">
                  Catalog
                </p>
                <h2 id="product-dialog-title" className="mt-2 text-xl font-semibold tracking-[-0.03em]">
                  Add a product
                </h2>
                <p className="mt-1 text-sm text-[#6E6E73]">
                  Add an item and assign it to a category.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close dialog"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-2 text-[#86868B] transition hover:bg-[#F5F5F7] hover:text-[#1D1D1F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D1D1F]"
              >
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-5">
                  <path d="m5 5 10 10M15 5 5 15" />
                </svg>
              </button>
            </div>

            <form onSubmit={addProduct} className="mt-7 space-y-5">
              <label className="block">
                <span className="mb-2 block text-[13px] font-medium">Product name</span>
                <input
                  required
                  autoFocus
                  maxLength={80}
                  value={productName}
                  onChange={(event) => setProductName(event.target.value)}
                  placeholder="e.g. Classic Uniform Polo"
                  className="h-11 w-full rounded-lg border border-[#E1E1E6] px-3.5 text-sm outline-none transition placeholder:text-[#A1A1A6] focus:border-[#77777D] focus:ring-2 focus:ring-[#1D1D1F]/5"
                />
              </label>

              <div>
                <label htmlFor="product-category" className="mb-2 block text-[13px] font-medium">
                  Category
                </label>
                <div className="flex gap-2">
                  <select
                    id="product-category"
                    required
                    value={selectedCategoryId}
                    onChange={(event) => setSelectedCategoryId(event.target.value)}
                    className="h-11 min-w-0 flex-1 rounded-lg border border-[#E1E1E6] bg-white px-3.5 text-sm outline-none transition focus:border-[#77777D] focus:ring-2 focus:ring-[#1D1D1F]/5"
                  >
                    <option value="" disabled>
                      Choose a category
                    </option>
                    {catalog.categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryInputOpen((open) => !open);
                      setFormError("");
                    }}
                    className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-lg border border-[#E1E1E6] px-3 text-[13px] font-medium transition hover:bg-[#F8F8F9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D1D1F]"
                  >
                    <PlusIcon />
                    <span className="hidden sm:inline">New category</span>
                    <span className="sm:hidden">Add</span>
                  </button>
                </div>

                {categoryInputOpen && (
                  <div
                    className="mt-3 rounded-lg bg-[#F8F8F9] p-2"
                  >
                    <div className="flex gap-2">
                      <label className="sr-only" htmlFor="new-category-name">
                        New category name
                      </label>
                      <input
                        id="new-category-name"
                        type="text"
                        autoFocus
                        required
                        maxLength={32}
                        value={categoryName}
                        onChange={(event) => setCategoryName(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            event.preventDefault();
                            void addCategory();
                          }
                        }}
                        placeholder="Name your category"
                        className="h-10 min-w-0 flex-1 rounded-md border border-[#E1E1E6] bg-white px-3 text-sm outline-none focus:border-[#77777D]"
                      />
                      <button
                        type="button"
                        onClick={() => void addCategory()}
                        disabled={isAddingCategory || !categoryName.trim()}
                        className="h-10 rounded-md bg-[#1D1D1F] px-3 text-xs font-medium text-white transition hover:bg-[#3A3A3C] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isAddingCategory ? "Adding..." : "Add"}
                      </button>
                    </div>
                    <label className="sr-only" htmlFor="new-category-description">
                      Category description (optional, up to 100 words)
                    </label>
                    <textarea
                      id="new-category-description"
                      rows={2}
                      maxLength={1000}
                      value={categoryDescription}
                      onChange={(event) => setCategoryDescription(event.target.value)}
                      placeholder="Description (optional, up to 100 words)"
                      className="min-h-16 w-full resize-y rounded-md border border-[#E1E1E6] bg-white px-3 py-2 text-sm outline-none focus:border-[#77777D]"
                    />
                  </div>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="mb-2 block text-[13px] font-medium">SKU</span>
                  <input
                    maxLength={32}
                    value={sku}
                    onChange={(event) => setSku(event.target.value)}
                    placeholder="Optional"
                    className="h-11 w-full rounded-lg border border-[#E1E1E6] px-3 text-sm outline-none transition placeholder:text-[#A1A1A6] focus:border-[#77777D]"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-[13px] font-medium">Price</span>
                  <span className="relative block">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#86868B]">$</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={price}
                      onChange={(event) => setPrice(event.target.value)}
                      placeholder="0.00"
                      className="h-11 w-full rounded-lg border border-[#E1E1E6] pl-7 pr-2 text-sm outline-none transition placeholder:text-[#A1A1A6] focus:border-[#77777D]"
                    />
                  </span>
                </label>
                <label className="block">
                  <span className="mb-2 block text-[13px] font-medium">Stock</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={stock}
                    onChange={(event) => setStock(event.target.value)}
                    placeholder="0"
                    className="h-11 w-full rounded-lg border border-[#E1E1E6] px-3 text-sm outline-none transition placeholder:text-[#A1A1A6] focus:border-[#77777D]"
                  />
                </label>
              </div>

              {formError && (
                <p role="status" className="rounded-lg bg-[#FFF5F3] px-3 py-2.5 text-xs text-[#A34235]">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-2 border-t border-[#EEEEF0] pt-5">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="h-10 rounded-lg px-4 text-[13px] font-medium text-[#6E6E73] transition hover:bg-[#F5F5F7]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-10 rounded-lg bg-[#1D1D1F] px-4 text-[13px] font-medium text-white transition hover:bg-[#3A3A3C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D1D1F]"
                >
                  Save product
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

export default ProductPage;
