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
};

type InventoryRecord = {
  id: number;
  product_id: number;
  on_hand_quantity: number;
  reserved_quantity: number;
  reorder_level: number;
  created_at: string;
  updated_at: string;
};

type InventoryItem = {
  product: Product;
  inventory: InventoryRecord;
};

type Category = {
  id: number;
  name: string;
  description: string | null;
};

type ProductFormOptions = {
  categories: Category[];
  courses: { id: number; code: string; name: string; is_active: boolean }[];
  sizes: { id: number; name: string; is_active: boolean }[];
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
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
    (typeof value.unit_price === "string" ||
      typeof value.unit_price === "number") &&
    typeof value.is_active === "boolean"
  );
}

function isInventoryItem(value: unknown): value is InventoryItem {
  if (!isRecord(value) || !isRecord(value.inventory)) return false;
  const inventory = value.inventory;
  return (
    isProduct(value.product) &&
    typeof inventory.id === "number" &&
    typeof inventory.product_id === "number" &&
    typeof inventory.on_hand_quantity === "number" &&
    typeof inventory.reserved_quantity === "number" &&
    typeof inventory.reorder_level === "number" &&
    typeof inventory.created_at === "string" &&
    typeof inventory.updated_at === "string"
  );
}

function isCategory(value: unknown): value is Category {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    typeof value.name === "string" &&
    (typeof value.description === "string" || value.description === null)
  );
}

function isProductFormOptions(value: unknown): value is ProductFormOptions {
  return (
    isRecord(value) &&
    Array.isArray(value.categories) &&
    value.categories.every(isCategory) &&
    Array.isArray(value.courses) &&
    value.courses.every(
      (course) =>
        isRecord(course) &&
        typeof course.id === "number" &&
        typeof course.code === "string" &&
        typeof course.name === "string" &&
        typeof course.is_active === "boolean",
    ) &&
    Array.isArray(value.sizes) &&
    value.sizes.every(
      (size) =>
        isRecord(size) &&
        typeof size.id === "number" &&
        typeof size.name === "string" &&
        typeof size.is_active === "boolean",
    )
  );
}

function getErrorMessage(value: unknown, fallback: string): string {
  return isRecord(value) && typeof value.error === "string"
    ? value.error
    : fallback;
}

export default function InventoryPage() {
  const router = useRouter();
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [courses, setCourses] = useState<ProductFormOptions["courses"]>([]);
  const [sizes, setSizes] = useState<ProductFormOptions["sizes"]>([]);
  const [categoryId, setCategoryId] = useState("");
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [stockFormOpen, setStockFormOpen] = useState(false);
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [notes, setNotes] = useState("");
  const [stockError, setStockError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const loadData = useCallback(async (signal?: AbortSignal, selectedCategory = categoryId) => {
    setLoadError("");
    const inventoryUrl = selectedCategory
      ? `/api/inventory?category_id=${encodeURIComponent(selectedCategory)}`
      : "/api/inventory";

    try {
      const [inventoryResponse, productsResponse, optionsResponse] =
        await Promise.all([
          fetch(inventoryUrl, { signal }),
          fetch("/api/products", { signal }),
          fetch("/api/products/form-options", { signal }),
        ]);
      const [inventoryResult, productsResult, optionsResult]: unknown[] =
        await Promise.all([
          inventoryResponse.json(),
          productsResponse.json(),
          optionsResponse.json(),
        ]);

      if (
        [inventoryResponse, productsResponse, optionsResponse].some(
          (response) => response.status === 401,
        )
      ) {
        router.replace("/login?error=session");
        router.refresh();
        return;
      }
      if (!inventoryResponse.ok) {
        setLoadError(
          getErrorMessage(inventoryResult, "Inventory could not be loaded."),
        );
        return;
      }
      if (!productsResponse.ok) {
        setLoadError(
          getErrorMessage(productsResult, "Products could not be loaded."),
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
        !Array.isArray(inventoryResult) ||
        !inventoryResult.every(isInventoryItem) ||
        !Array.isArray(productsResult) ||
        !productsResult.every(isProduct) ||
        !isProductFormOptions(optionsResult)
      ) {
        setLoadError("The inventory service returned invalid data.");
        return;
      }

      setInventory(inventoryResult);
      setProducts(productsResult);
      setCategories(optionsResult.categories);
      setCourses(optionsResult.courses);
      setSizes(optionsResult.sizes);
    } catch {
      if (!signal?.aborted) {
        setLoadError("Unable to reach the inventory service. Please try again.");
      }
    } finally {
      if (!signal?.aborted) setIsLoading(false);
    }
  }, [categoryId, router]);

  useEffect(() => {
    const controller = new AbortController();
    async function initializeInventory() {
      await loadData(controller.signal);
    }
    void initializeInventory();
    return () => controller.abort();
  }, [loadData]);

  const filteredInventory = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return inventory;
    return inventory.filter(({ product }) =>
      `${product.name} ${product.gender ?? ""} ${
        courses.find((course) => course.id === product.course_id)?.name ?? ""
      }`
        .toLocaleLowerCase()
        .includes(query),
    );
  }, [courses, inventory, search]);

  const lowStockCount = inventory.filter(
    ({ inventory: record }) =>
      record.on_hand_quantity - record.reserved_quantity <= record.reorder_level,
  ).length;

  function openStockForm(selectedProductId: number) {
    setProductId(String(selectedProductId));
    setQuantity("");
    setNotes("");
    setStockError("");
    setStockFormOpen(true);
  }

  async function addStock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    const parsedProductId = Number(productId);
    const parsedQuantity = Number(quantity);
    if (
      !Number.isSafeInteger(parsedProductId) ||
      parsedProductId <= 0 ||
      !Number.isSafeInteger(parsedQuantity) ||
      parsedQuantity <= 0
    ) {
      setStockError("Select a product and enter a positive whole-number quantity.");
      return;
    }

    setStockError("");
    setIsSaving(true);
    try {
      const response = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product_id: parsedProductId,
          quantity: parsedQuantity,
          notes: notes.trim() || null,
        }),
      });

      let result: unknown;
      try {
        result = await response.json();
      } catch {
        setStockError("The inventory service returned an invalid response.");
        return;
      }
      if (response.status === 401) {
        router.replace("/login?error=session");
        router.refresh();
        return;
      }
      if (!response.ok) {
        setStockError(getErrorMessage(result, "Stock could not be added."));
        return;
      }

      setStockFormOpen(false);
      setIsLoading(true);
      await loadData(undefined, categoryId);
    } catch {
      setStockError("Unable to reach the inventory service. Please try again.");
    } finally {
      setIsSaving(false);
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
            const active = item.href === "/inventory";
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex h-10 items-center rounded-lg px-3 text-[13px] transition-colors ${
                  active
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
            <span className="font-medium text-[#1D1D1F]">Inventory</span>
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
                Stock management
              </p>
              <h1 className="text-[30px] font-semibold tracking-[-0.045em] sm:text-[34px]">
                Inventory
              </h1>
              <p className="mt-2 text-sm text-[#6E6E73]">
                Track available stock and record incoming products.
              </p>
            </div>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <section className="rounded-xl border border-[#E8E8ED] bg-white p-5">
              <p className="text-sm text-[#6E6E73]">Products in this view</p>
              <p className="mt-2 text-2xl font-semibold">
                {isLoading ? "—" : inventory.length}
              </p>
            </section>
            <section className="rounded-xl border border-[#E8E8ED] bg-white p-5">
              <p className="text-sm text-[#6E6E73]">Units on hand</p>
              <p className="mt-2 text-2xl font-semibold">
                {isLoading
                  ? "—"
                  : inventory.reduce(
                      (total, item) =>
                        total + item.inventory.on_hand_quantity,
                      0,
                    )}
              </p>
            </section>
            <section className="rounded-xl border border-[#E8E8ED] bg-white p-5">
              <p className="text-sm text-[#6E6E73]">At or below reorder level</p>
              <p className={`mt-2 text-2xl font-semibold ${lowStockCount > 0 ? "text-[#9A3030]" : ""}`}>
                {isLoading ? "—" : lowStockCount}
              </p>
            </section>
          </div>

          <section className="mt-6 overflow-hidden rounded-xl border border-[#E8E8ED] bg-white">
            <div className="flex flex-col gap-4 border-b border-[#E8E8ED] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold">Stock levels</h2>
                <p className="mt-1 text-xs text-[#86868B]">
                  Filter by category or view all categories.
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <label className="text-sm">
                  <span className="sr-only">Filter by category</span>
                  <select
                    value={categoryId}
                    onChange={(event) => {
                      setCategoryId(event.target.value);
                      setIsLoading(true);
                    }}
                    className="min-h-10 rounded-lg border border-[#D2D2D7] bg-white px-3 text-sm outline-none focus:border-[#1D1D1F] focus:ring-2 focus:ring-[#1D1D1F]/10"
                  >
                    <option value="">All categories</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-sm">
                  <span className="sr-only">Search inventory</span>
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search products"
                    className="min-h-10 rounded-lg border border-[#D2D2D7] px-3 text-sm outline-none focus:border-[#1D1D1F] focus:ring-2 focus:ring-[#1D1D1F]/10"
                  />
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
                    void loadData(undefined, categoryId);
                  }}
                  className="mt-3 font-medium underline underline-offset-2"
                >
                  Try again
                </button>
              </div>
            ) : isLoading ? (
              <p className="px-5 py-16 text-center text-sm text-[#86868B]">
                Loading inventory…
              </p>
            ) : filteredInventory.length === 0 ? (
              <div className="px-5 py-16 text-center">
                <h3 className="text-sm font-medium">
                  {search ? "No matching products" : "No inventory found"}
                </h3>
                <p className="mt-1 text-sm text-[#86868B]">
                  {search
                    ? "Try a different search term."
                    : "There are no stock records for this category yet."}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1040px] text-left text-sm">
                  <thead className="bg-[#FAFAFB] text-xs font-medium uppercase tracking-wide text-[#86868B]">
                    <tr>
                      <th scope="col" className="px-5 py-3">Product</th>
                      <th scope="col" className="px-5 py-3">Category</th>
                      <th scope="col" className="px-5 py-3">Gender</th>
                      <th scope="col" className="px-5 py-3">Course</th>
                      <th scope="col" className="px-5 py-3">Size</th>
                      <th scope="col" className="px-5 py-3 text-right">On hand</th>
                      <th scope="col" className="px-5 py-3 text-right">Reserved</th>
                      <th scope="col" className="px-5 py-3 text-right">Available</th>
                      <th scope="col" className="px-5 py-3 text-right">Reorder at</th>
                      <th scope="col" className="px-5 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8E8ED]">
                    {filteredInventory.map(({ product, inventory: record }) => {
                      const available =
                        record.on_hand_quantity - record.reserved_quantity;
                      const lowStock = available <= record.reorder_level;
                      const category = categories.find(
                        (item) => item.id === product.category_id,
                      );
                      const course = courses.find(
                        (item) => item.id === product.course_id,
                      );
                      const size = sizes.find(
                        (item) => item.id === product.size_id,
                      );
                      return (
                        <tr
                          key={product.id}
                          onClick={() => openStockForm(product.id)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              openStockForm(product.id);
                            }
                          }}
                          tabIndex={0}
                          role="button"
                          aria-label={`Add stock for ${product.name}`}
                          className="cursor-pointer hover:bg-[#F3F4F6] focus-visible:bg-[#F3F4F6] focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#1D1D1F]"
                        >
                          <td className="px-5 py-4">
                            <p className="font-medium text-[#1D1D1F] underline decoration-[#D2D2D7] underline-offset-4">
                              {product.name}
                            </p>
                          <p className="mt-1 text-xs font-medium text-[#6E6E73]">
                            Select to add stock
                          </p>
                          {product.description && (
                            <p className="mt-1 max-w-xs truncate text-xs text-[#86868B]">
                              {product.description}
                            </p>
                          )}
                          </td>
                          <td className="px-5 py-4 text-[#454548]">
                            {category?.name ?? "Unknown category"}
                          </td>
                        <td className="px-5 py-4 text-[#454548]">
                          {product.gender ?? "—"}
                        </td>
                        <td className="px-5 py-4 text-[#454548]">
                          {course ? `${course.code} · ${course.name}` : "—"}
                        </td>
                        <td className="px-5 py-4 text-[#454548]">
                          {size?.name ?? "—"}
                        </td>
                          <td className="px-5 py-4 text-right tabular-nums">
                            {record.on_hand_quantity}
                          </td>
                          <td className="px-5 py-4 text-right tabular-nums text-[#6E6E73]">
                            {record.reserved_quantity}
                          </td>
                          <td className="px-5 py-4 text-right font-semibold tabular-nums">
                            {available}
                          </td>
                          <td className="px-5 py-4 text-right tabular-nums text-[#6E6E73]">
                            {record.reorder_level}
                          </td>
                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                                lowStock
                                  ? "bg-[#FFF1E8] text-[#9A4A18]"
                                  : "bg-[#EAF7EF] text-[#236B3B]"
                              }`}
                            >
                              {lowStock ? "Reorder" : "In stock"}
                            </span>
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

      {stockFormOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#1D1D1F]/35 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isSaving) {
              setStockFormOpen(false);
            }
          }}
        >
          <form
            onSubmit={addStock}
            role="dialog"
            aria-modal="true"
            aria-labelledby="stock-dialog-title"
            className="my-auto w-full max-w-lg rounded-2xl bg-white shadow-[0_24px_80px_rgba(0,0,0,0.16)]"
          >
            <div className="border-b border-[#E8E8ED] px-6 py-5 sm:px-8">
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#86868B]">
                Inventory adjustment
              </p>
              <h2 id="stock-dialog-title" className="mt-1 text-xl font-semibold tracking-tight">
                {productId
                  ? `Add stock · ${products.find((product) => String(product.id) === productId)?.name ?? "product"}`
                  : "Add stock"}
              </h2>
              <p className="mt-1 text-sm text-[#6E6E73]">
                Record a delivery to increase the product’s on-hand quantity.
              </p>
            </div>
            <div className="space-y-4 px-6 py-6 sm:px-8">
              <div className="rounded-lg border border-[#E8E8ED] bg-[#FAFAFB] px-4 py-3">
                <p className="text-xs font-medium uppercase tracking-wide text-[#86868B]">
                  Selected product
                </p>
                <p className="mt-1 text-sm font-medium">
                  {products.find((product) => String(product.id) === productId)?.name}
                </p>
              </div>
              <label className="block text-sm font-medium">
                Quantity received <span className="text-[#B42318]">*</span>
                <input
                  required
                  type="number"
                  min="1"
                  step="1"
                  inputMode="numeric"
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                  placeholder="Enter whole units"
                  className={inputClass}
                />
                <span className="mt-1 block text-xs font-normal text-[#86868B]">
                  Quantity must be a positive whole number.
                </span>
              </label>
              <label className="block text-sm font-medium">
                Notes <span className="font-normal text-[#86868B]">(optional)</span>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Supplier, delivery reference, or other details"
                  className={`${inputClass} resize-y py-2.5`}
                />
              </label>
              {stockError && (
                <p role="alert" className="rounded-lg border border-[#F2C6C6] bg-[#FFF6F6] p-3 text-sm text-[#8A2525]">
                  {stockError}
                </p>
              )}
            </div>
            <div className="flex flex-col-reverse gap-3 border-t border-[#E8E8ED] px-6 py-4 sm:flex-row sm:justify-end sm:px-8">
              <button
                type="button"
                onClick={() => setStockFormOpen(false)}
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
                {isSaving ? "Adding stock…" : "Confirm stock in"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
