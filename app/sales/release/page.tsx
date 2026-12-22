"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

type SalesProduct = {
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
  category: { id: number; name: string; description: string | null };
  size: { id: number; name: string; is_active: boolean } | null;
};

type ProductFilterOptions = {
  categories: { id: number; name: string; description: string | null }[];
  sizes: { id: number; name: string; is_active: boolean }[];
  courses: { id: number; code: string; name: string; is_active: boolean }[];
  genders: string[];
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

function isDecimal(value: unknown): value is string | number {
  return typeof value === "string" || typeof value === "number";
}

function isSalesProduct(value: unknown): value is SalesProduct {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    Number.isInteger(value.id) &&
    typeof value.category_id === "number" &&
    Number.isInteger(value.category_id) &&
    (typeof value.course_id === "number" || value.course_id === null) &&
    typeof value.name === "string" &&
    (typeof value.description === "string" || value.description === null) &&
    (typeof value.gender === "string" || value.gender === null) &&
    (typeof value.size_id === "number" || value.size_id === null) &&
    isDecimal(value.unit_price) &&
    typeof value.is_active === "boolean" &&
    typeof value.created_at === "string" &&
    typeof value.updated_at === "string" &&
    isRecord(value.category) &&
    typeof value.category.id === "number" &&
    Number.isInteger(value.category.id) &&
    typeof value.category.name === "string" &&
    (typeof value.category.description === "string" ||
      value.category.description === null) &&
    (value.size === null ||
      (isRecord(value.size) &&
        typeof value.size.id === "number" &&
        Number.isInteger(value.size.id) &&
        typeof value.size.name === "string" &&
        typeof value.size.is_active === "boolean"))
  );
}

function isProductFilterOptions(value: unknown): value is ProductFilterOptions {
  return (
    isRecord(value) &&
    Array.isArray(value.categories) &&
    value.categories.every(
      (category) =>
        isRecord(category) &&
        typeof category.id === "number" &&
        Number.isInteger(category.id) &&
        typeof category.name === "string" &&
        (typeof category.description === "string" ||
          category.description === null),
    ) &&
    Array.isArray(value.sizes) &&
    value.sizes.every(
      (size) =>
        isRecord(size) &&
        typeof size.id === "number" &&
        Number.isInteger(size.id) &&
        typeof size.name === "string" &&
        typeof size.is_active === "boolean",
    ) &&
    Array.isArray(value.courses) &&
    value.courses.every(
      (course) =>
        isRecord(course) &&
        typeof course.id === "number" &&
        Number.isInteger(course.id) &&
        typeof course.code === "string" &&
        typeof course.name === "string" &&
        typeof course.is_active === "boolean",
    ) &&
    Array.isArray(value.genders) &&
    value.genders.every((gender) => typeof gender === "string")
  );
}

function getErrorMessage(value: unknown, fallback: string): string {
  return isRecord(value) && typeof value.error === "string"
    ? value.error
    : fallback;
}

function formatCurrency(value: string | number): string {
  const amount = Number(value);
  return Number.isFinite(amount)
    ? new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: "PHP",
        minimumFractionDigits: 2,
      }).format(amount)
    : "—";
}

export default function SalesReleasePage() {
  const router = useRouter();
  const [options, setOptions] = useState<ProductFilterOptions | null>(null);
  const [isLoadingOptions, setIsLoadingOptions] = useState(true);
  const [optionsError, setOptionsError] = useState("");
  const [optionsReloadKey, setOptionsReloadKey] = useState(0);

  const [categoryId, setCategoryId] = useState("");
  const [sizeId, setSizeId] = useState("");
  const [courseId, setCourseId] = useState("");
  const [gender, setGender] = useState("");

  const [products, setProducts] = useState<SalesProduct[] | null>(null);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [productsError, setProductsError] = useState("");
  const requestControllerRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadOptions() {
      try {
        const response = await fetch("/api/sales-orders/products/options", {
          signal: controller.signal,
        });

        let result: unknown;
        try {
          result = await response.json();
        } catch {
          if (!controller.signal.aborted) {
            setOptionsError("The sales service returned an invalid response.");
            setIsLoadingOptions(false);
          }
          return;
        }

        if (response.status === 401) {
          if (!controller.signal.aborted) {
            setOptionsError("Your session has expired. Please sign in again.");
            setIsLoadingOptions(false);
          }
          return;
        }
        if (!response.ok) {
          if (!controller.signal.aborted) {
            setOptionsError(
              getErrorMessage(
                result,
                "Product filter options could not be loaded.",
              ),
            );
            setIsLoadingOptions(false);
          }
          return;
        }
        if (!isProductFilterOptions(result)) {
          if (!controller.signal.aborted) {
            setOptionsError("The sales service returned invalid options.");
            setIsLoadingOptions(false);
          }
          return;
        }

        if (!controller.signal.aborted) {
          setOptions(result);
          setOptionsError("");
          setIsLoadingOptions(false);
        }
      } catch {
        if (!controller.signal.aborted) {
          setOptionsError("Unable to reach the sales service. Please try again.");
          setIsLoadingOptions(false);
        }
      }
    }

    void loadOptions();
    return () => controller.abort();
  }, [optionsReloadKey, router]);

  useEffect(() => {
    return () => {
      requestControllerRef.current?.abort();
    };
  }, []);

  function retryOptions() {
    setIsLoadingOptions(true);
    setOptionsError("");
    setOptionsReloadKey((value) => value + 1);
  }

  async function submitFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    requestControllerRef.current?.abort();
    const controller = new AbortController();
    requestControllerRef.current = controller;
    const requestId = ++requestIdRef.current;

    setIsLoadingProducts(true);
    setProductsError("");

    try {
      const params = new URLSearchParams();
      if (categoryId) params.set("category_id", categoryId);
      if (sizeId) params.set("size_id", sizeId);
      if (courseId) params.set("course_id", courseId);
      if (gender) params.set("gender", gender);
      const suffix = params.size > 0 ? `?${params.toString()}` : "";

      const response = await fetch(`/api/sales-orders/products${suffix}`, {
        signal: controller.signal,
      });

      let result: unknown;
      try {
        result = await response.json();
      } catch {
        if (requestId === requestIdRef.current && !controller.signal.aborted) {
          setProductsError("The sales service returned an invalid response.");
          setIsLoadingProducts(false);
        }
        return;
      }

      if (requestId !== requestIdRef.current || controller.signal.aborted) {
        return;
      }

      if (response.status === 401) {
        setProductsError("Your session has expired. Please sign in again.");
        setIsLoadingProducts(false);
        return;
      }
      if (!response.ok) {
        const fallback =
          response.status === 422
            ? "The selected filters are invalid."
            : response.status >= 500
              ? "Unable to load products. Please try again."
              : "Products could not be loaded.";
        setProductsError(getErrorMessage(result, fallback));
        setIsLoadingProducts(false);
        return;
      }
      if (!Array.isArray(result) || !result.every(isSalesProduct)) {
        setProductsError("The sales service returned invalid data.");
        setIsLoadingProducts(false);
        return;
      }

      setProducts(result);
      setProductsError("");
      setIsLoadingProducts(false);
    } catch {
      if (controller.signal.aborted || requestId !== requestIdRef.current) {
        return;
      }
      setProductsError("Unable to reach the sales service. Please try again.");
      setIsLoadingProducts(false);
    }
  }

  const inputClass =
    "mt-1.5 min-h-11 w-full rounded-lg border border-[#D2D2D7] bg-white px-3 text-sm text-[#1D1D1F] outline-none transition focus:border-[#1D1D1F] focus:ring-2 focus:ring-[#1D1D1F]/10";
  const courseNameById = new Map(
    (options?.courses ?? []).map((course) => [course.id, course.name]),
  );

  return (
    <div className="flex min-h-screen bg-[#F8F8F9] text-[#1D1D1F]">
      <aside className="hidden w-60 shrink-0 border-r border-[#E8E8ED] bg-white px-4 py-6 md:flex md:flex-col">
        <Link href="/dashboard" className="mb-9 px-3 text-sm font-medium">
          Uniform Inventory
        </Link>
        <nav aria-label="Main navigation" className="space-y-1">
          {navigationItems.map((item) => {
            const active = item.href === "/sales/release";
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
            <span className="font-medium text-[#1D1D1F]">Sales / Release</span>
          </div>
          <Link
            href="/dashboard"
            className="rounded-lg px-3 py-2 text-[13px] font-medium text-[#6E6E73] hover:bg-[#F5F5F7] hover:text-[#1D1D1F]"
          >
            Back to dashboard
          </Link>
        </header>

        <div className="mx-auto max-w-[1200px] px-5 py-8 sm:px-8 sm:py-10">
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-[0.12em] text-[#86868B]">
              Sales
            </p>
            <h1 className="text-[30px] font-semibold tracking-[-0.045em] sm:text-[34px]">
              Sales / Release
            </h1>
            <p className="mt-2 text-sm text-[#6E6E73]">
              Choose filters and load the products available for sale.
            </p>
          </div>

          {isLoadingOptions ? (
            <section className="mt-8 rounded-xl border border-[#E8E8ED] bg-white">
              <p className="px-5 py-16 text-center text-sm text-[#86868B]">
                Loading filter options…
              </p>
            </section>
          ) : optionsError ? (
            <section className="mt-8 rounded-xl border border-[#E8E8ED] bg-white">
              <div
                role="alert"
                className="m-5 rounded-lg border border-[#F2C6C6] bg-[#FFF6F6] p-4 text-sm text-[#8A2525]"
              >
                <p>{optionsError}</p>
                <button
                  type="button"
                  onClick={retryOptions}
                  className="mt-3 font-medium underline underline-offset-2"
                >
                  Retry
                </button>
              </div>
            </section>
          ) : options ? (
            <>
              <section className="mt-8 rounded-xl border border-[#E8E8ED] bg-white">
                <div className="border-b border-[#E8E8ED] px-5 py-4 sm:px-6">
                  <h2 className="text-base font-semibold">Filters</h2>
                  <p className="mt-1 text-xs text-[#86868B]">
                    Select any combination, then press Submit to load products.
                  </p>
                </div>
                <form onSubmit={submitFilters} className="p-5 sm:p-6">
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <label className="text-sm">
                      <span className="text-[#6E6E73]">Category</span>
                      <select
                        value={categoryId}
                        onChange={(event) => setCategoryId(event.target.value)}
                        className={inputClass}
                      >
                        <option value="">All</option>
                        {options.categories.map((category) => (
                          <option key={category.id} value={category.id}>
                            {category.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="text-sm">
                      <span className="text-[#6E6E73]">Size</span>
                      <select
                        value={sizeId}
                        onChange={(event) => setSizeId(event.target.value)}
                        className={inputClass}
                      >
                        <option value="">All</option>
                        {options.sizes.map((size) => (
                          <option key={size.id} value={size.id}>
                            {size.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="text-sm">
                      <span className="text-[#6E6E73]">Course</span>
                      <select
                        value={courseId}
                        onChange={(event) => setCourseId(event.target.value)}
                        className={inputClass}
                      >
                        <option value="">All</option>
                        {options.courses.map((course) => (
                          <option key={course.id} value={course.id}>
                            {course.code} — {course.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="text-sm">
                      <span className="text-[#6E6E73]">Gender</span>
                      <select
                        value={gender}
                        onChange={(event) => setGender(event.target.value)}
                        className={inputClass}
                      >
                        <option value="">All</option>
                        {options.genders.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <div className="mt-5 flex justify-end">
                    <button
                      type="submit"
                      aria-busy={isLoadingProducts}
                      className="min-h-11 rounded-lg bg-[#1D1D1F] px-5 text-sm font-medium text-white transition hover:bg-[#3A3A3C] disabled:cursor-wait disabled:opacity-60"
                    >
                      {isLoadingProducts ? "Loading…" : "Submit"}
                    </button>
                  </div>
                </form>
              </section>

              <section className="mt-6 overflow-hidden rounded-xl border border-[#E8E8ED] bg-white">
                <div className="border-b border-[#E8E8ED] px-5 py-4 sm:px-6">
                  <h2 className="text-base font-semibold">Products</h2>
                  <p className="mt-1 text-xs text-[#86868B]">
                    {isLoadingProducts
                      ? "Loading products…"
                      : products
                        ? `${products.length} ${products.length === 1 ? "product" : "products"} found`
                        : "Submit the filters to view products."}
                  </p>
                </div>

                {productsError ? (
                  <div
                    role="alert"
                    className="m-5 rounded-lg border border-[#F2C6C6] bg-[#FFF6F6] p-4 text-sm text-[#8A2525]"
                  >
                    {productsError}
                  </div>
                ) : isLoadingProducts ? (
                  <p className="px-5 py-16 text-center text-sm text-[#86868B]">
                    Loading products…
                  </p>
                ) : products === null ? (
                  <div className="px-5 py-16 text-center">
                    <p className="text-sm font-medium">
                      No filters submitted yet
                    </p>
                    <p className="mt-1 text-sm text-[#86868B]">
                      Choose your filters and press Submit to load products.
                    </p>
                  </div>
                ) : products.length === 0 ? (
                  <div className="px-5 py-16 text-center">
                    <p className="text-sm font-medium">
                      No products match the selected filters
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[920px] text-left text-sm">
                      <thead className="bg-[#FAFAFB] text-xs font-medium uppercase tracking-wide text-[#86868B]">
                        <tr>
                          <th scope="col" className="px-5 py-3">Product</th>
                          <th scope="col" className="px-5 py-3">Category</th>
                          <th scope="col" className="px-5 py-3">Course</th>
                          <th scope="col" className="px-5 py-3">Size</th>
                          <th scope="col" className="px-5 py-3">Gender</th>
                          <th scope="col" className="px-5 py-3 text-right">Unit price</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E8E8ED]">
                        {products.map((product) => (
                          <tr key={product.id} className="hover:bg-[#FAFAFB]">
                            <td className="px-5 py-4 font-medium text-[#1D1D1F]">
                              {product.name}
                            </td>
                            <td className="px-5 py-4 text-[#454548]">
                              {product.category.name}
                            </td>
                            <td className="px-5 py-4 text-[#454548]">
                              {product.course_id === null
                                ? "No course"
                                : courseNameById.get(product.course_id) ??
                                  "Unknown course"}
                            </td>
                            <td className="px-5 py-4 text-[#454548]">
                              {product.size?.name ?? "No size"}
                            </td>
                            <td className="px-5 py-4 text-[#454548]">
                              {product.gender ?? "—"}
                            </td>
                            <td className="px-5 py-4 text-right font-medium tabular-nums">
                              {formatCurrency(product.unit_price)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          ) : null}
        </div>
      </main>
    </div>
  );
}
