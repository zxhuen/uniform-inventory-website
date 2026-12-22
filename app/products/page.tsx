"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";

type Product = {
  id: number;
  category_id: number;
  course_id: number | null;
  name: string;
  description: string | null;
  gender: string | null;
  size_id: number | null;
  unit_price: string | number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

type ProductFormOptions = {
  categories: { id: number; name: string; description: string | null }[];
  sizes: { id: number; name: string; is_active: boolean }[];
  courses: { id: number; code: string; name: string; is_active: boolean }[];
};

type ProductPriceHistory = {
  id: number;
  product_id: number;
  price: string | number;
  effective_from: string;
  effective_until: string | null;
  created_at: string;
};

type ProductFormValues = {
  category_id: string;
  course_id: string;
  name: string;
  description: string;
  gender: string;
  size_id: string;
  unit_price: string;
};

const navigationItems = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Inventory", href: "/inventory" },
  { label: "Inventory Logs", href: "/inventory-logs" },
  { label: "Products", href: "/products" },
  { label: "Categories", href: "/categories" },
  { label: "Courses", href: "/courses" },
  { label: "Sizes", href: "/sizes" },
  { label: "Stock Orders", href: "/stock-orders" },
  { label: "Sales / Releases", href: "/sales/release" },
] as const;

const emptyForm: ProductFormValues = {
  category_id: "",
  course_id: "",
  name: "",
  description: "",
  gender: "",
  size_id: "",
  unit_price: "",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isProduct(value: unknown): value is Product {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    typeof value.category_id === "number" &&
    (typeof value.course_id === "number" || value.course_id === null) &&
    typeof value.name === "string" &&
    (typeof value.description === "string" || value.description === null) &&
    (typeof value.gender === "string" || value.gender === null) &&
    (typeof value.size_id === "number" || value.size_id === null) &&
    (typeof value.unit_price === "number" ||
      typeof value.unit_price === "string") &&
    typeof value.is_active === "boolean"
  );
}

function isProductPriceHistory(value: unknown): value is ProductPriceHistory {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    typeof value.product_id === "number" &&
    (typeof value.price === "number" || typeof value.price === "string") &&
    typeof value.effective_from === "string" &&
    (typeof value.effective_until === "string" ||
      value.effective_until === null) &&
    typeof value.created_at === "string"
  );
}

function formatHistoryDate(value: string | null) {
  if (!value) return "Present";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en-PH", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

function isProductFormOptions(value: unknown): value is ProductFormOptions {
  return (
    isRecord(value) &&
    Array.isArray(value.categories) &&
    value.categories.every(
      (category) =>
        isRecord(category) &&
        typeof category.id === "number" &&
        typeof category.name === "string" &&
        (typeof category.description === "string" ||
          category.description === null),
    ) &&
    Array.isArray(value.sizes) &&
    value.sizes.every(
      (size) =>
        isRecord(size) &&
        typeof size.id === "number" &&
        typeof size.name === "string" &&
        typeof size.is_active === "boolean",
    ) &&
    Array.isArray(value.courses) &&
    value.courses.every(
      (course) =>
        isRecord(course) &&
        typeof course.id === "number" &&
        typeof course.code === "string" &&
        typeof course.name === "string" &&
        typeof course.is_active === "boolean",
    )
  );
}

function getErrorMessage(value: unknown, fallback: string): string {
  return isRecord(value) &&
    typeof value.error === "string"
    ? value.error
    : fallback;
}

function toProductPayload(values: ProductFormValues) {
  return {
    category_id: Number(values.category_id),
    course_id: values.course_id ? Number(values.course_id) : null,
    name: values.name.trim(),
    description: values.description.trim() || null,
    gender: values.gender.trim() || null,
    size_id: values.size_id ? Number(values.size_id) : null,
    unit_price: values.unit_price.trim(),
  };
}

export default function ProductsPage() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [options, setOptions] = useState<ProductFormOptions | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductFormValues>(emptyForm);
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [pendingDeactivation, setPendingDeactivation] = useState<Product | null>(
    null,
  );
  const [deactivatingId, setDeactivatingId] = useState<number | null>(null);
  const [actionError, setActionError] = useState("");
  const [historyProduct, setHistoryProduct] = useState<Product | null>(null);
  const [priceHistory, setPriceHistory] = useState<ProductPriceHistory[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState("");

  const loadProducts = useCallback(async (signal?: AbortSignal) => {
    setLoadError("");
    try {
      const [activeResponse, allResponse, optionsResponse] = await Promise.all([
        fetch("/api/products", { signal }),
        fetch("/api/products/list-all", { signal }),
        fetch("/api/products/form-options", { signal }),
      ]);

      const [activeResult, allResult, optionsResult]: unknown[] =
        await Promise.all([
          activeResponse.json(),
          allResponse.json(),
          optionsResponse.json(),
        ]);

      if ([activeResponse, allResponse, optionsResponse].some(
        (response) => response.status === 401,
      )) {
        router.replace("/login?error=session");
        router.refresh();
        return;
      }

      if (!activeResponse.ok) {
        setLoadError(
          getErrorMessage(activeResult, "Products could not be loaded."),
        );
        return;
      }
      if (!allResponse.ok) {
        setLoadError(
          getErrorMessage(allResult, "All products could not be loaded."),
        );
        return;
      }
      if (!optionsResponse.ok) {
        setLoadError(
          getErrorMessage(
            optionsResult,
            "Product form options could not be loaded.",
          ),
        );
        return;
      }
      if (
        !Array.isArray(activeResult) ||
        !activeResult.every(isProduct) ||
        !Array.isArray(allResult) ||
        !allResult.every(isProduct) ||
        !isProductFormOptions(optionsResult)
      ) {
        setLoadError("The product service returned invalid data.");
        return;
      }

      setProducts(activeResult);
      setAllProducts(allResult);
      setOptions(optionsResult);
    } catch {
      if (!signal?.aborted) {
        setLoadError("Unable to reach the product service. Please try again.");
      }
    } finally {
      if (!signal?.aborted) setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const controller = new AbortController();
    async function initializeProducts() {
      await loadProducts(controller.signal);
    }

    void initializeProducts();
    return () => controller.abort();
  }, [loadProducts]);

  const visibleProducts = useMemo(() => {
    const source = showAll ? allProducts : products;
    const query = search.trim().toLocaleLowerCase();
    return source.filter((product) => {
      if (!query) return true;
      const categoryName =
        options?.categories.find(
          (category) => category.id === product.category_id,
        )?.name ?? "";
      return `${product.name} ${categoryName} ${product.gender ?? ""}`
        .toLocaleLowerCase()
        .includes(query);
    });
  }, [allProducts, options, products, search, showAll]);

  function openCreateForm() {
    setEditingProduct(null);
    setForm(emptyForm);
    setFormError("");
    setFormOpen(true);
  }

  function openEditForm(product: Product) {
    setEditingProduct(product);
    setForm({
      category_id: String(product.category_id),
      course_id: product.course_id === null ? "" : String(product.course_id),
      name: product.name,
      description: product.description ?? "",
      gender: product.gender ?? "",
      size_id: product.size_id === null ? "" : String(product.size_id),
      unit_price: String(product.unit_price),
    });
    setFormError("");
    setFormOpen(true);
  }

  async function viewPriceHistory(product: Product) {
    setHistoryProduct(product);
    setPriceHistory([]);
    setHistoryError("");
    setIsLoadingHistory(true);

    try {
      const response = await fetch(
        `/api/products/${encodeURIComponent(String(product.id))}/price-history`,
      );
      let result: unknown;
      try {
        result = await response.json();
      } catch {
        setHistoryError("The product service returned an invalid response.");
        return;
      }

      if (response.status === 401) {
        router.replace("/login?error=session");
        router.refresh();
        return;
      }
      if (!response.ok) {
        setHistoryError(
          getErrorMessage(
            result,
            "Price history could not be loaded. Please try again.",
          ),
        );
        return;
      }
      if (!Array.isArray(result) || !result.every(isProductPriceHistory)) {
        setHistoryError("The product service returned invalid price history.");
        return;
      }

      setPriceHistory(result);
    } catch {
      setHistoryError("Unable to reach the product service. Please try again.");
    } finally {
      setIsLoadingHistory(false);
    }
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;

    const payload = toProductPayload(form);
    if (
      !payload.category_id ||
      !payload.name ||
      payload.name.length > 150 ||
      !/^\d{1,8}(\.\d{1,2})?$/.test(payload.unit_price) ||
      (payload.gender !== null && payload.gender.length > 20)
    ) {
      setFormError(
        "Check the required fields. Name is limited to 150 characters, gender to 20, and price to 2 decimal places.",
      );
      return;
    }

    setFormError("");
    setIsSaving(true);
    try {
      const response = await fetch(
        editingProduct
          ? `/api/products/${encodeURIComponent(String(editingProduct.id))}`
          : "/api/products",
        {
          method: editingProduct ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      let result: unknown;
      try {
        result = await response.json();
      } catch {
        setFormError("The product service returned an invalid response.");
        return;
      }
      if (response.status === 401) {
        router.replace("/login?error=session");
        router.refresh();
        return;
      }
      if (!response.ok) {
        setFormError(
          getErrorMessage(
            result,
            `The product could not be ${editingProduct ? "updated" : "created"}.`,
          ),
        );
        return;
      }
      if (!isProduct(result)) {
        setFormError("The product service returned an invalid product.");
        return;
      }

      setProducts((current) =>
        editingProduct
          ? current.map((item) => (item.id === result.id ? result : item))
          : [result, ...current],
      );
      setAllProducts((current) =>
        editingProduct
          ? current.map((item) => (item.id === result.id ? result : item))
          : [result, ...current],
      );
      setFormOpen(false);
    } catch {
      setFormError("Unable to reach the product service. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  async function deactivateProduct() {
    if (!pendingDeactivation || deactivatingId !== null) return;
    const product = pendingDeactivation;
    setActionError("");
    setDeactivatingId(product.id);
    try {
      const response = await fetch(
        `/api/products/${encodeURIComponent(String(product.id))}`,
        { method: "DELETE" },
      );
      let result: unknown;
      try {
        result = await response.json();
      } catch {
        setActionError("The product service returned an invalid response.");
        return;
      }
      if (response.status === 401) {
        router.replace("/login?error=session");
        router.refresh();
        return;
      }
      if (!response.ok) {
        setActionError(
          getErrorMessage(result, "The product could not be deactivated."),
        );
        return;
      }
      setProducts((current) => current.filter((item) => item.id !== product.id));
      setAllProducts((current) =>
        current.map((item) =>
          item.id === product.id ? { ...item, is_active: false } : item,
        ),
      );
      setPendingDeactivation(null);
    } catch {
      setActionError("Unable to reach the product service. Please try again.");
    } finally {
      setDeactivatingId(null);
    }
  }

  const inputClass =
    "mt-1.5 min-h-11 w-full rounded-lg border border-[#D2D2D7] bg-white px-3 text-sm text-[#1D1D1F] outline-none transition focus:border-[#1D1D1F] focus:ring-2 focus:ring-[#1D1D1F]/10";

  return (
    <div className="flex min-h-screen bg-[#F8F8F9] text-[#1D1D1F]">
      <aside className="hidden w-60 shrink-0 border-r border-[#E8E8ED] bg-white px-4 py-6 md:flex md:flex-col">
        <Link href="/dashboard" className="mb-9 px-3 text-sm font-medium">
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
                className={`flex h-10 items-center rounded-lg px-3 text-[13px] transition-colors ${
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
            className="rounded-lg px-3 py-2 text-[13px] font-medium text-[#6E6E73] hover:bg-[#F5F5F7] hover:text-[#1D1D1F]"
          >
            Back to dashboard
          </Link>
        </header>

        <div className="mx-auto max-w-[1200px] px-5 py-8 sm:px-8 sm:py-10">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-[0.12em] text-[#86868B]">
                Catalog
              </p>
              <h1 className="text-[30px] font-semibold tracking-[-0.045em] sm:text-[34px]">
                Products
              </h1>
              <p className="mt-2 text-sm text-[#6E6E73]">
                Organize your uniform catalog, pricing, sizes, and course assignments.
              </p>
            </div>
            <button
              type="button"
              onClick={openCreateForm}
              disabled={!options || options.categories.length === 0}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#1D1D1F] px-4 text-sm font-medium text-white transition hover:bg-[#3A3A3C] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span aria-hidden="true" className="text-lg leading-none">+</span>
              Add product
            </button>
          </div>

          <section
            aria-labelledby="products-heading"
            className="mt-8 overflow-hidden rounded-xl border border-[#E8E8ED] bg-white"
          >
            <div className="flex flex-col gap-4 border-b border-[#E8E8ED] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 id="products-heading" className="text-base font-semibold">
                  Product catalog
                </h2>
                <p className="mt-1 text-xs text-[#86868B]">
                  {showAll ? allProducts.length : products.length}{" "}
                  {showAll ? "total products" : "active products"}
                </p>
                {options?.categories.length === 0 && (
                  <p className="mt-2 text-xs text-[#9A3030]">
                    Add a category before creating products.
                  </p>
                )}
              </div>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <label className="sr-only" htmlFor="product-search">
                  Search products
                </label>
                <input
                  id="product-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search products"
                  className="min-h-10 rounded-lg border border-[#D2D2D7] px-3 text-sm outline-none focus:border-[#1D1D1F] focus:ring-2 focus:ring-[#1D1D1F]/10"
                />
                <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm text-[#6E6E73]">
                  <input
                    type="checkbox"
                    checked={showAll}
                    onChange={(event) => setShowAll(event.target.checked)}
                    className="size-4 accent-[#1D1D1F]"
                  />
                  Include inactive
                </label>
              </div>
            </div>

            {loadError ? (
              <div role="alert" className="m-5 rounded-lg border border-[#F2C6C6] bg-[#FFF6F6] p-4 text-sm text-[#8A2525]">
                <p>{loadError}</p>
                <button
                  type="button"
                  onClick={() => {
                    setIsLoading(true);
                    void loadProducts();
                  }}
                  className="mt-3 font-medium underline underline-offset-2"
                >
                  Try again
                </button>
              </div>
            ) : isLoading ? (
              <div className="px-5 py-16 text-center text-sm text-[#86868B]">
                Loading products…
              </div>
            ) : visibleProducts.length === 0 ? (
              <div className="px-5 py-16 text-center">
                <span className="mx-auto flex size-11 items-center justify-center rounded-xl bg-[#F5F5F7] text-[#6E6E73]">
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="size-5">
                    <path d="m12 3 8.25 4.5v9L12 21l-8.25-4.5v-9L12 3Z" />
                    <path d="m3.75 7.5 8.25 4.5 8.25-4.5M12 12v9" />
                  </svg>
                </span>
                <h3 className="mt-4 text-sm font-medium">
                  {search
                    ? "No matching products"
                    : showAll
                      ? "No products yet"
                      : "No active products"}
                </h3>
                <p className="mt-1 text-sm text-[#86868B]">
                  {search
                    ? "Try a different search term."
                    : "Add a product to get started with your catalog."}
                </p>
                {!search && (
                  <button
                    type="button"
                    onClick={openCreateForm}
                    className="mt-4 text-sm font-medium underline underline-offset-4"
                  >
                    Add your first product
                  </button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="bg-[#FAFAFB] text-xs font-medium uppercase tracking-wide text-[#86868B]">
                    <tr>
                      <th scope="col" className="px-5 py-3">Product</th>
                      <th scope="col" className="px-5 py-3">Category</th>
                      <th scope="col" className="px-5 py-3">Course / size</th>
                      <th scope="col" className="px-5 py-3">Unit price</th>
                      <th scope="col" className="px-5 py-3">Status</th>
                      <th scope="col" className="px-5 py-3"><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8E8ED]">
                    {visibleProducts.map((product) => {
                      const category = options?.categories.find(
                        (item) => item.id === product.category_id,
                      );
                      const course = options?.courses.find(
                        (item) => item.id === product.course_id,
                      );
                      const size = options?.sizes.find(
                        (item) => item.id === product.size_id,
                      );
                      return (
                        <tr key={product.id} className="hover:bg-[#FAFAFB]">
                          <td className="px-5 py-4">
                            <button
                              type="button"
                              onClick={() => void viewPriceHistory(product)}
                              className="text-left font-medium underline decoration-[#D2D2D7] underline-offset-4 hover:decoration-current focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D1D1F]"
                              aria-label={`View price history for ${product.name}`}
                            >
                              {product.name}
                            </button>
                            <p className="mt-1 max-w-xs truncate text-xs text-[#86868B]">
                              {[product.gender, product.description]
                                .filter(Boolean)
                                .join(" · ") || "No additional details"}
                            </p>
                          </td>
                          <td className="px-5 py-4 text-[#454548]">
                            {category?.name ?? "Unknown category"}
                          </td>
                          <td className="px-5 py-4 text-[#6E6E73]">
                            <p>{course ? `${course.code} · ${course.name}` : "—"}</p>
                            <p className="mt-1 text-xs">{size?.name ?? "No size"}</p>
                          </td>
                          <td className="px-5 py-4 font-medium">
                            ₱{Number(product.unit_price).toFixed(2)}
                          </td>
                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                                product.is_active
                                  ? "bg-[#EAF7EF] text-[#236B3B]"
                                  : "bg-[#F1F1F3] text-[#6E6E73]"
                              }`}
                            >
                              {product.is_active ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => openEditForm(product)}
                                className="rounded-md px-2.5 py-1.5 text-xs font-medium hover:bg-[#F1F1F3]"
                              >
                                Edit
                              </button>
                              {product.is_active && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActionError("");
                                    setPendingDeactivation(product);
                                  }}
                                  className="rounded-md px-2.5 py-1.5 text-xs font-medium text-[#9A3030] hover:bg-[#FFF1F1]"
                                >
                                  Deactivate
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </main>

      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#1D1D1F]/35 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isSaving) {
              setFormOpen(false);
            }
          }}
        >
          <form
            onSubmit={saveProduct}
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-dialog-title"
            className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-[0_24px_80px_rgba(0,0,0,0.16)]"
          >
            <div className="border-b border-[#E8E8ED] px-6 py-5 sm:px-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#86868B]">
                    Product details
                  </p>
                  <h2 id="product-dialog-title" className="mt-1 text-xl font-semibold tracking-tight">
                    {editingProduct ? "Edit product" : "Add product"}
                  </h2>
                  <p className="mt-1 text-sm text-[#6E6E73]">
                    Fields marked with <span className="text-[#B42318]">*</span> are required.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  disabled={isSaving}
                  aria-label="Close form"
                  className="flex size-9 items-center justify-center rounded-lg text-[#6E6E73] hover:bg-[#F5F5F7] disabled:opacity-50"
                >
                  ×
                </button>
              </div>
            </div>
            <div className="grid gap-x-5 gap-y-4 px-6 py-6 sm:grid-cols-2 sm:px-8">
              <label className="text-sm font-medium sm:col-span-2">
                Product name <span className="text-[#B42318]">*</span>
                <input
                  required
                  maxLength={150}
                  autoFocus
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  placeholder="e.g. PE shirt"
                  className={inputClass}
                />
              </label>
              <label className="text-sm font-medium">
                Category <span className="text-[#B42318]">*</span>
                <select
                  required
                  value={form.category_id}
                  onChange={(event) => setForm({ ...form, category_id: event.target.value })}
                  className={inputClass}
                >
                  <option value="">Select category</option>
                  {options?.categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                  {editingProduct &&
                    !options?.categories.some(
                      (category) => category.id === editingProduct.category_id,
                    ) && (
                      <option value={editingProduct.category_id}>
                        Unavailable category (#{editingProduct.category_id})
                      </option>
                    )}
                </select>
              </label>
              <label className="text-sm font-medium">
                Unit price <span className="text-[#B42318]">*</span>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#86868B]">₱</span>
                  <input
                    required
                    type="number"
                    min="0"
                    max="99999999.99"
                    step="0.01"
                    inputMode="decimal"
                    value={form.unit_price}
                    onChange={(event) => setForm({ ...form, unit_price: event.target.value })}
                    placeholder="0.00"
                    className={`${inputClass} pl-7`}
                  />
                </div>
              </label>
              <label className="text-sm font-medium">
                Course <span className="font-normal text-[#86868B]">(optional)</span>
                <select
                  value={form.course_id}
                  onChange={(event) => setForm({ ...form, course_id: event.target.value })}
                  className={inputClass}
                >
                  <option value="">No course</option>
                  {options?.courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.code} · {course.name}
                    </option>
                  ))}
                  {editingProduct?.course_id !== null &&
                    editingProduct?.course_id !== undefined &&
                    !options?.courses.some(
                      (course) => course.id === editingProduct.course_id,
                    ) && (
                      <option value={editingProduct.course_id}>
                        Unavailable course (#{editingProduct.course_id})
                      </option>
                    )}
                </select>
              </label>
              <label className="text-sm font-medium">
                Size <span className="font-normal text-[#86868B]">(optional)</span>
                <select
                  value={form.size_id}
                  onChange={(event) => setForm({ ...form, size_id: event.target.value })}
                  className={inputClass}
                >
                  <option value="">No size</option>
                  {options?.sizes.map((size) => (
                    <option key={size.id} value={size.id}>{size.name}</option>
                  ))}
                  {editingProduct?.size_id !== null &&
                    editingProduct?.size_id !== undefined &&
                    !options?.sizes.some(
                      (size) => size.id === editingProduct.size_id,
                    ) && (
                      <option value={editingProduct.size_id}>
                        Unavailable size (#{editingProduct.size_id})
                      </option>
                    )}
                </select>
              </label>
              <label className="text-sm font-medium">
                Gender <span className="font-normal text-[#86868B]">(optional)</span>
                <input
                  maxLength={20}
                  value={form.gender}
                  onChange={(event) => setForm({ ...form, gender: event.target.value })}
                  placeholder="e.g. Unisex"
                  className={inputClass}
                />
                <span className="mt-1 block text-xs font-normal text-[#86868B]">
                  Up to 20 characters
                </span>
              </label>
              <label className="text-sm font-medium sm:col-span-2">
                Description <span className="font-normal text-[#86868B]">(optional)</span>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                  placeholder="Add helpful details about this product"
                  className={`${inputClass} resize-y py-2.5`}
                />
              </label>
              {formError && (
                <p role="alert" className="rounded-lg border border-[#F2C6C6] bg-[#FFF6F6] p-3 text-sm text-[#8A2525] sm:col-span-2">
                  {formError}
                </p>
              )}
            </div>
            <div className="flex flex-col-reverse gap-3 border-t border-[#E8E8ED] px-6 py-4 sm:flex-row sm:justify-end sm:px-8">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                disabled={isSaving}
                className="min-h-11 rounded-lg border border-[#D2D2D7] px-4 text-sm font-medium hover:bg-[#F8F8F9] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="min-h-11 rounded-lg bg-[#1D1D1F] px-5 text-sm font-medium text-white hover:bg-[#3A3A3C] disabled:cursor-wait disabled:opacity-60"
              >
                {isSaving
                  ? "Saving…"
                  : editingProduct
                    ? "Save changes"
                    : "Create product"}
              </button>
            </div>
          </form>
        </div>
      )}

      {pendingDeactivation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D1D1F]/35 p-4">
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="deactivate-title"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-[0_24px_80px_rgba(0,0,0,0.16)]"
          >
            <h2 id="deactivate-title" className="text-lg font-semibold">
              Deactivate product?
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#6E6E73]">
              <span className="font-medium text-[#1D1D1F]">
                {pendingDeactivation.name}
              </span>{" "}
              will be marked inactive. You can still find it when inactive products are included.
            </p>
            {actionError && (
              <p role="alert" className="mt-4 rounded-lg border border-[#F2C6C6] bg-[#FFF6F6] p-3 text-sm text-[#8A2525]">
                {actionError}
              </p>
            )}
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setPendingDeactivation(null)}
                disabled={deactivatingId !== null}
                className="min-h-10 rounded-lg border border-[#D2D2D7] px-4 text-sm font-medium hover:bg-[#F8F8F9]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void deactivateProduct()}
                disabled={deactivatingId !== null}
                className="min-h-10 rounded-lg bg-[#9A3030] px-4 text-sm font-medium text-white hover:bg-[#7E2525] disabled:opacity-60"
              >
                {deactivatingId === pendingDeactivation.id
                  ? "Deactivating…"
                  : "Deactivate product"}
              </button>
            </div>
          </section>
        </div>
      )}

      {historyProduct && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-[#1D1D1F]/35 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setHistoryProduct(null);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="price-history-title"
            className="my-auto max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-[0_24px_80px_rgba(0,0,0,0.16)]"
          >
            <header className="flex items-start justify-between gap-4 border-b border-[#E8E8ED] px-6 py-5 sm:px-8">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#86868B]">
                  Product pricing
                </p>
                <h2
                  id="price-history-title"
                  className="mt-1 text-xl font-semibold tracking-tight"
                >
                  {historyProduct.name}
                </h2>
                <p className="mt-1 text-sm text-[#6E6E73]">
                  Price history · Product #{historyProduct.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryProduct(null)}
                aria-label="Close price history"
                className="flex size-9 shrink-0 items-center justify-center rounded-lg text-[#6E6E73] hover:bg-[#F5F5F7]"
              >
                ×
              </button>
            </header>

            <div className="max-h-[calc(90vh-180px)] overflow-y-auto px-6 py-5 sm:px-8">
              {isLoadingHistory ? (
                <p className="py-12 text-center text-sm text-[#86868B]">
                  Loading price history…
                </p>
              ) : historyError ? (
                <div
                  role="alert"
                  className="rounded-lg border border-[#F2C6C6] bg-[#FFF6F6] p-4 text-sm text-[#8A2525]"
                >
                  <p>{historyError}</p>
                  <button
                    type="button"
                    onClick={() => void viewPriceHistory(historyProduct)}
                    className="mt-3 font-medium underline underline-offset-2"
                  >
                    Try again
                  </button>
                </div>
              ) : priceHistory.length === 0 ? (
                <div className="py-12 text-center">
                  <h3 className="text-sm font-medium">No price history found</h3>
                  <p className="mt-1 text-sm text-[#86868B]">
                    There are no recorded price changes for this product.
                  </p>
                </div>
              ) : (
                <ol className="space-y-3">
                  {priceHistory.map((entry) => (
                    <li
                      key={entry.id}
                      className="rounded-xl border border-[#E8E8ED] p-4 sm:p-5"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <p className="text-xs font-medium uppercase tracking-wide text-[#86868B]">
                            Effective period
                          </p>
                          <p className="mt-1 text-sm font-medium">
                            {formatHistoryDate(entry.effective_from)}
                          </p>
                          <p className="mt-1 text-sm text-[#6E6E73]">
                            through {formatHistoryDate(entry.effective_until)}
                          </p>
                        </div>
                        <p className="text-xl font-semibold tabular-nums">
                          ₱{Number(entry.price).toFixed(2)}
                        </p>
                      </div>
                      <div className="mt-4 border-t border-[#E8E8ED] pt-3 text-xs text-[#86868B]">
                        Price record #{entry.id} · Recorded{" "}
                        {formatHistoryDate(entry.created_at)}
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
