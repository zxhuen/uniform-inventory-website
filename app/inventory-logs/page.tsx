"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";

type MovementProduct = {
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

type InventoryMovement = {
  id: string;
  product_id: number;
  movement_type: string;
  quantity: number;
  stock_receipt_item_id: number | null;
  sales_order_item_id: number | null;
  created_by: string;
  notes: string | null;
  created_at: string;
  product: MovementProduct;
};

type Category = {
  id: number;
  name: string;
  description: string | null;
};

type Course = {
  id: number;
  code: string;
  name: string;
  is_active: boolean;
};

type Size = {
  id: number;
  name: string;
  is_active: boolean;
};

type ProductOptions = {
  categories: Category[];
  courses: Course[];
  sizes: Size[];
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

function isMovementProduct(value: unknown): value is MovementProduct {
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
    typeof value.is_active === "boolean" &&
    typeof value.created_at === "string" &&
    typeof value.updated_at === "string"
  );
}

function isMovement(value: unknown): value is InventoryMovement {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.product_id === "number" &&
    typeof value.movement_type === "string" &&
    typeof value.quantity === "number" &&
    (typeof value.stock_receipt_item_id === "number" ||
      value.stock_receipt_item_id === null) &&
    (typeof value.sales_order_item_id === "number" ||
      value.sales_order_item_id === null) &&
    typeof value.created_by === "string" &&
    (typeof value.notes === "string" || value.notes === null) &&
    typeof value.created_at === "string" &&
    isMovementProduct(value.product)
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

function isOptions(value: unknown): value is ProductOptions {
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

function formatMovementType(value: string) {
  return value
    .toLowerCase()
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-PH", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default function InventoryLogsPage() {
  const router = useRouter();
  const [movements, setMovements] = useState<InventoryMovement[]>([]);
  const [movementTypes, setMovementTypes] = useState<string[]>([]);
  const [options, setOptions] = useState<ProductOptions>({
    categories: [],
    courses: [],
    sizes: [],
  });
  const [products, setProducts] = useState<MovementProduct[]>([]);
  const [productFilter, setProductFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [expandedMovementId, setExpandedMovementId] = useState<string | null>(
    null,
  );

  useEffect(() => {
    const controller = new AbortController();
    async function loadInitialData() {
      setLoadError("");
      try {
        const [movementResponse, optionsResponse, productsResponse] =
          await Promise.all([
            fetch("/api/inventory-movements", { signal: controller.signal }),
            fetch("/api/products/form-options", { signal: controller.signal }),
            fetch("/api/products/list-all", { signal: controller.signal }),
          ]);
        const [movementData, optionsData, productsData]: unknown[] =
          await Promise.all([
            movementResponse.json(),
            optionsResponse.json(),
            productsResponse.json(),
          ]);

        if (
          [movementResponse, optionsResponse, productsResponse].some(
            (response) => response.status === 401,
          )
        ) {
          router.replace("/login?error=session");
          router.refresh();
          return;
        }
        if (!movementResponse.ok) {
          setLoadError(
            getErrorMessage(
              movementData,
              "Inventory logs could not be loaded.",
            ),
          );
          return;
        }
        if (!optionsResponse.ok) {
          setLoadError(
            getErrorMessage(optionsData, "Product details could not be loaded."),
          );
          return;
        }
        if (!productsResponse.ok) {
          setLoadError(
            getErrorMessage(productsData, "Product list could not be loaded."),
          );
          return;
        }
        if (
          !Array.isArray(movementData) ||
          !movementData.every(isMovement) ||
          !isOptions(optionsData) ||
          !Array.isArray(productsData) ||
          !productsData.every(isMovementProduct)
        ) {
          setLoadError("The inventory log service returned invalid data.");
          return;
        }

        setMovements(movementData);
        setMovementTypes(
          Array.from(
            new Set(
              movementData.map((movement: InventoryMovement) => movement.movement_type),
            ),
          ).sort((a, b) => a.localeCompare(b)),
        );
        setOptions(optionsData);
        setProducts(productsData);
      } catch {
        if (!controller.signal.aborted) {
          setLoadError("Unable to reach the inventory log service.");
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }
    void loadInitialData();
    return () => controller.abort();
  }, [router]);

  const visibleMovements = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return movements;
    return movements.filter((movement) => {
      const { product } = movement;
      const category =
        options.categories.find((item) => item.id === product.category_id)
          ?.name ?? "";
      const course =
        options.courses.find((item) => item.id === product.course_id)?.name ??
        "";
      return [
        product.name,
        product.description ?? "",
        product.gender ?? "",
        category,
        course,
        movement.movement_type,
        movement.notes ?? "",
        movement.created_by,
      ]
        .join(" ")
        .toLocaleLowerCase()
        .includes(query);
    });
  }, [movements, options, search]);

  async function loadFilteredMovements(
    selectedProduct: string,
    selectedCategory: string,
    selectedType: string,
  ) {
    setIsLoading(true);
    setLoadError("");
    const query = new URLSearchParams();
    if (selectedProduct) query.set("product_id", selectedProduct);
    if (selectedCategory) query.set("category_id", selectedCategory);
    if (selectedType) query.set("movement_type", selectedType);
    const url = query.size
      ? `/api/inventory-movements?${query.toString()}`
      : "/api/inventory-movements";

    try {
      const response = await fetch(url);
      let result: unknown;
      try {
        result = await response.json();
      } catch {
        setLoadError("The inventory log service returned an invalid response.");
        return;
      }
      if (response.status === 401) {
        router.replace("/login?error=session");
        router.refresh();
        return;
      }
      if (!response.ok) {
        setLoadError(
          getErrorMessage(result, "Inventory logs could not be filtered."),
        );
        return;
      }
      if (!Array.isArray(result) || !result.every(isMovement)) {
        setLoadError("The inventory log service returned invalid data.");
        return;
      }
      setMovements(result);
      setExpandedMovementId(null);
    } catch {
      setLoadError("Unable to reach the inventory log service.");
    } finally {
      setIsLoading(false);
    }
  }

  async function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await loadFilteredMovements(productFilter, categoryFilter, typeFilter);
  }

  function clearFilters() {
    setProductFilter("");
    setCategoryFilter("");
    setTypeFilter("");
    setSearch("");
    void loadFilteredMovements("", "", "");
  }

  const inputClass =
    "min-h-10 rounded-lg border border-[#D2D2D7] bg-white px-3 text-sm outline-none focus:border-[#1D1D1F] focus:ring-2 focus:ring-[#1D1D1F]/10";

  return (
    <div className="flex min-h-screen bg-[#F8F8F9] text-[#1D1D1F]">
      <aside className="hidden w-60 shrink-0 border-r border-[#E8E8ED] bg-white px-4 py-6 md:flex md:flex-col">
        <Link href="/dashboard" className="mb-9 px-3 text-sm font-medium">
          Uniform Inventory
        </Link>
        <nav aria-label="Main navigation" className="space-y-1">
          {navigationItems.map((item) => {
            const active = item.href === "/inventory-logs";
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
            <span className="font-medium text-[#1D1D1F]">Inventory Logs</span>
          </div>
          <Link
            href="/inventory"
            className="rounded-lg px-3 py-2 text-[13px] font-medium text-[#6E6E73] hover:bg-[#F5F5F7] hover:text-[#1D1D1F]"
          >
            Back to inventory
          </Link>
        </header>

        <div className="mx-auto max-w-[1200px] px-5 py-8 sm:px-8 sm:py-10">
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-[0.12em] text-[#86868B]">
              Stock history
            </p>
            <h1 className="text-[30px] font-semibold tracking-[-0.045em] sm:text-[34px]">
              Inventory Logs
            </h1>
            <p className="mt-2 text-sm text-[#6E6E73]">
              Review stock movement history, product details, and transaction notes.
            </p>
          </div>

          <section className="mt-8 rounded-xl border border-[#E8E8ED] bg-white p-5 sm:p-6">
            <form onSubmit={applyFilters}>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <label className="text-sm font-medium">
                  Category
                  <select
                    value={categoryFilter}
                    onChange={(event) => {
                      setCategoryFilter(event.target.value);
                      setProductFilter("");
                    }}
                    className={`${inputClass} mt-1.5 w-full font-normal`}
                  >
                    <option value="">All categories</option>
                    {options.categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-sm font-medium">
                  Product
                  <select
                    value={productFilter}
                    onChange={(event) => setProductFilter(event.target.value)}
                    className={`${inputClass} mt-1.5 w-full font-normal`}
                  >
                    <option value="">All products</option>
                    {products
                      .filter(
                        (product) =>
                          !categoryFilter ||
                          product.category_id === Number(categoryFilter),
                      )
                      .map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.name}
                        </option>
                      ))}
                  </select>
                </label>
                <label className="text-sm font-medium">
                  Movement type
                  <select
                    value={typeFilter}
                    onChange={(event) => setTypeFilter(event.target.value)}
                    className={`${inputClass} mt-1.5 w-full font-normal`}
                  >
                    <option value="">All movement types</option>
                    {movementTypes.map((type) => (
                      <option key={type} value={type}>
                        {formatMovementType(type)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-sm font-medium">
                  Search logs
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Product, note, user…"
                    className={`${inputClass} mt-1.5 w-full font-normal`}
                  />
                </label>
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="min-h-10 rounded-lg bg-[#1D1D1F] px-4 text-sm font-medium text-white hover:bg-[#3A3A3C] disabled:opacity-60"
                >
                  {isLoading ? "Loading…" : "Apply filters"}
                </button>
                <button
                  type="button"
                  onClick={clearFilters}
                  disabled={isLoading}
                  className="min-h-10 rounded-lg border border-[#D2D2D7] px-4 text-sm font-medium hover:bg-[#F8F8F9] disabled:opacity-60"
                >
                  Clear filters
                </button>
                <span className="text-sm text-[#86868B]">
                  {isLoading ? "Loading movements…" : `${visibleMovements.length} movements`}
                </span>
              </div>
            </form>
          </section>

          {loadError ? (
            <div role="alert" className="mt-5 rounded-lg border border-[#F2C6C6] bg-[#FFF6F6] p-4 text-sm text-[#8A2525]">
              {loadError}
            </div>
          ) : isLoading ? (
            <div className="mt-6 rounded-xl border border-[#E8E8ED] bg-white px-5 py-16 text-center text-sm text-[#86868B]">
              Loading inventory logs…
            </div>
          ) : visibleMovements.length === 0 ? (
            <div className="mt-6 rounded-xl border border-[#E8E8ED] bg-white px-5 py-16 text-center">
              <h2 className="text-sm font-medium">No inventory movements found</h2>
              <p className="mt-1 text-sm text-[#86868B]">
                Try changing the filters or check back after stock activity.
              </p>
            </div>
          ) : (
            <section aria-label="Inventory movements" className="mt-6 space-y-4">
              {visibleMovements.map((movement) => {
                const { product } = movement;
                const category = options.categories.find(
                  (item) => item.id === product.category_id,
                );
                const course = options.courses.find(
                  (item) => item.id === product.course_id,
                );
                const size = options.sizes.find(
                  (item) => item.id === product.size_id,
                );
                const isExpanded = expandedMovementId === movement.id;

                return (
                  <article
                    key={movement.id}
                    className="overflow-hidden rounded-xl border border-[#E8E8ED] bg-white"
                  >
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() =>
                        setExpandedMovementId(isExpanded ? null : movement.id)
                      }
                      className="flex w-full flex-col gap-4 px-5 py-5 text-left transition hover:bg-[#FAFAFB] sm:flex-row sm:items-start sm:justify-between sm:px-6"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-[#F1F1F3] px-2.5 py-1 text-xs font-semibold text-[#454548]">
                            {formatMovementType(movement.movement_type)}
                          </span>
                          <span className="text-xs text-[#86868B]">
                            {formatDate(movement.created_at)}
                          </span>
                        </div>
                        <h2 className="mt-3 truncate text-base font-semibold">
                          {product.name}
                        </h2>
                        <p className="mt-1 text-sm text-[#6E6E73]">
                          {[
                            category?.name,
                            product.gender,
                            course ? `${course.code} · ${course.name}` : null,
                            size?.name,
                          ]
                            .filter(Boolean)
                            .join(" · ") || "No additional product details"}
                        </p>
                        {product.description && (
                          <p className="mt-2 line-clamp-2 text-sm leading-5 text-[#86868B]">
                            {product.description}
                          </p>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center justify-between gap-5 sm:justify-end">
                        <div className="text-left sm:text-right">
                          <p className="text-xs text-[#86868B]">Quantity moved</p>
                          <p className="mt-1 text-xl font-semibold tabular-nums">
                            {movement.quantity > 0 ? "+" : ""}
                            {movement.quantity}
                          </p>
                        </div>
                        <span
                          aria-hidden="true"
                          className="text-lg text-[#86868B]"
                        >
                          {isExpanded ? "−" : "+"}
                        </span>
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="border-t border-[#E8E8ED] bg-[#FAFAFB] px-5 py-5 sm:px-6">
                        <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
                          <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-[#86868B]">
                              Product details
                            </p>
                            <dl className="mt-2 space-y-1.5 text-sm">
                              <div className="flex justify-between gap-3">
                                <dt className="text-[#6E6E73]">Product ID</dt>
                                <dd className="font-medium">{product.id}</dd>
                              </div>
                              <div className="flex justify-between gap-3">
                                <dt className="text-[#6E6E73]">Category</dt>
                                <dd className="text-right font-medium">{category?.name ?? "—"}</dd>
                              </div>
                              <div className="flex justify-between gap-3">
                                <dt className="text-[#6E6E73]">Gender</dt>
                                <dd className="font-medium">{product.gender ?? "—"}</dd>
                              </div>
                              <div className="flex justify-between gap-3">
                                <dt className="text-[#6E6E73]">Course</dt>
                                <dd className="text-right font-medium">
                                  {course ? `${course.code} · ${course.name}` : "—"}
                                </dd>
                              </div>
                              <div className="flex justify-between gap-3">
                                <dt className="text-[#6E6E73]">Size</dt>
                                <dd className="font-medium">{size?.name ?? "—"}</dd>
                              </div>
                              <div className="flex justify-between gap-3">
                                <dt className="text-[#6E6E73]">Listed price</dt>
                                <dd className="font-medium tabular-nums">
                                  {Number(product.unit_price).toLocaleString(
                                    "en-PH",
                                    {
                                      style: "currency",
                                      currency: "PHP",
                                    },
                                  )}
                                </dd>
                              </div>
                              <div className="flex justify-between gap-3">
                                <dt className="text-[#6E6E73]">Product status</dt>
                                <dd className="font-medium">
                                  {product.is_active ? "Active" : "Inactive"}
                                </dd>
                              </div>
                              <div className="flex justify-between gap-3">
                                <dt className="text-[#6E6E73]">Last updated</dt>
                                <dd className="text-right font-medium">
                                  {formatDate(product.updated_at)}
                                </dd>
                              </div>
                            </dl>
                          </div>
                          <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-[#86868B]">
                              Movement details
                            </p>
                            <dl className="mt-2 space-y-1.5 text-sm">
                              <div className="flex justify-between gap-3">
                                <dt className="text-[#6E6E73]">Movement ID</dt>
                                <dd className="max-w-[65%] break-all text-right font-mono text-xs">
                                  {movement.id}
                                </dd>
                              </div>
                              <div className="flex justify-between gap-3">
                                <dt className="text-[#6E6E73]">Type</dt>
                                <dd className="font-medium">
                                  {formatMovementType(movement.movement_type)}
                                </dd>
                              </div>
                              <div className="flex justify-between gap-3">
                                <dt className="text-[#6E6E73]">Quantity</dt>
                                <dd className="font-medium tabular-nums">{movement.quantity}</dd>
                              </div>
                              <div className="flex justify-between gap-3">
                                <dt className="text-[#6E6E73]">Recorded</dt>
                                <dd className="text-right font-medium">{formatDate(movement.created_at)}</dd>
                              </div>
                            </dl>
                          </div>
                          <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-[#86868B]">
                              References
                            </p>
                            <dl className="mt-2 space-y-1.5 text-sm">
                              <div className="flex justify-between gap-3">
                                <dt className="text-[#6E6E73]">Created by</dt>
                                <dd className="max-w-[65%] break-all text-right font-mono text-xs">
                                  {movement.created_by}
                                </dd>
                              </div>
                              <div className="flex justify-between gap-3">
                                <dt className="text-[#6E6E73]">Stock receipt item</dt>
                                <dd className="font-medium">
                                  {movement.stock_receipt_item_id ?? "—"}
                                </dd>
                              </div>
                              <div className="flex justify-between gap-3">
                                <dt className="text-[#6E6E73]">Sales order item</dt>
                                <dd className="font-medium">
                                  {movement.sales_order_item_id ?? "—"}
                                </dd>
                              </div>
                            </dl>
                          </div>
                          <div className="sm:col-span-2 lg:col-span-3">
                            <p className="text-xs font-medium uppercase tracking-wide text-[#86868B]">
                              Notes
                            </p>
                            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#454548]">
                              {movement.notes || "No notes were added for this movement."}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
