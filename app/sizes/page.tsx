"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

type Size = {
  id: number;
  name: string;
  is_active: boolean;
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

function isSize(value: unknown): value is Size {
  if (typeof value !== "object" || value === null) return false;

  const size = value as Record<string, unknown>;
  return (
    typeof size.id === "number" &&
    Number.isInteger(size.id) &&
    typeof size.name === "string" &&
    typeof size.is_active === "boolean"
  );
}

function getErrorMessage(value: unknown, fallback: string): string {
  return typeof value === "object" &&
    value !== null &&
    "error" in value &&
    typeof value.error === "string"
    ? value.error
    : fallback;
}

export default function SizesPage() {
  const router = useRouter();
  const [sizes, setSizes] = useState<Size[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingSize, setEditingSize] = useState<Size | null>(null);
  const [sizeName, setSizeName] = useState("");
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [selectedSize, setSelectedSize] = useState<Size | null>(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [sizePendingDeactivation, setSizePendingDeactivation] =
    useState<Size | null>(null);
  const [deactivatingSizeId, setDeactivatingSizeId] = useState<number | null>(
    null,
  );
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadSizes() {
      try {
        const response = await fetch("/api/sizes", {
          signal: controller.signal,
        });

        let result: unknown;
        try {
          result = await response.json();
        } catch {
          setLoadError("The size service returned an invalid response.");
          return;
        }

        if (!response.ok) {
          if (response.status === 401) {
            router.replace("/login?error=session");
            router.refresh();
            return;
          }

          setLoadError(
            getErrorMessage(
              result,
              "Sizes could not be loaded. Please try again.",
            ),
          );
          return;
        }

        if (!Array.isArray(result) || !result.every(isSize)) {
          setLoadError("The size service returned invalid sizes.");
          return;
        }

        setSizes(result);
      } catch {
        if (!controller.signal.aborted) {
          setLoadError("Unable to reach the size service. Please try again.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadSizes();
    return () => controller.abort();
  }, [router]);

  function openCreateForm() {
    setEditingSize(null);
    setSizeName("");
    setFormError("");
    setFormOpen(true);
  }

  function openEditForm(size: Size) {
    setEditingSize(size);
    setSizeName(size.name);
    setFormError("");
    setFormOpen(true);
  }

  async function saveSize(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = sizeName.trim();
    if (!name || name.length > 10 || isSaving) return;

    setFormError("");
    setIsSaving(true);

    try {
      const response = await fetch(
        editingSize
          ? `/api/sizes/${encodeURIComponent(String(editingSize.id))}`
          : "/api/sizes",
        {
          method: editingSize ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name }),
        },
      );

      let result: unknown;
      try {
        result = await response.json();
      } catch {
        setFormError("The size service returned an invalid response.");
        return;
      }

      if (!response.ok) {
        if (response.status === 401) {
          router.replace("/login?error=session");
          router.refresh();
          return;
        }

        setFormError(
          getErrorMessage(
            result,
            `The size could not be ${editingSize ? "updated" : "created"}. Please try again.`,
          ),
        );
        return;
      }

      if (!isSize(result)) {
        setFormError("The size service returned an invalid size.");
        return;
      }

      setSizes((current) =>
        editingSize
          ? current.map((size) => (size.id === result.id ? result : size))
          : [...current, result],
      );
      setFormOpen(false);
    } catch {
      setFormError("Unable to reach the size service. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  async function viewSize(size: Size) {
    setSelectedSize(size);
    setDetailError("");
    setIsLoadingDetails(true);

    try {
      const response = await fetch(
        `/api/sizes/${encodeURIComponent(String(size.id))}`,
      );

      let result: unknown;
      try {
        result = await response.json();
      } catch {
        setDetailError("The size service returned an invalid response.");
        return;
      }

      if (!response.ok) {
        if (response.status === 401) {
          router.replace("/login?error=session");
          router.refresh();
          return;
        }

        setDetailError(getErrorMessage(result, "The size could not be loaded."));
        return;
      }

      if (!isSize(result) || result.id !== size.id) {
        setDetailError("The size service returned an invalid size.");
        return;
      }

      setSelectedSize(result);
      setSizes((current) =>
        current.map((item) => (item.id === result.id ? result : item)),
      );
    } catch {
      setDetailError("Unable to reach the size service. Please try again.");
    } finally {
      setIsLoadingDetails(false);
    }
  }

  async function deactivateSize(size: Size) {
    if (deactivatingSizeId !== null) return;

    setActionError("");
    setDeactivatingSizeId(size.id);

    try {
      const response = await fetch(
        `/api/sizes/${encodeURIComponent(String(size.id))}`,
        { method: "DELETE" },
      );

      let result: unknown;
      try {
        result = await response.json();
      } catch {
        setActionError("The size service returned an invalid response.");
        return;
      }

      if (!response.ok) {
        if (response.status === 401) {
          router.replace("/login?error=session");
          router.refresh();
          return;
        }

        setActionError(
          getErrorMessage(result, "The size could not be deactivated."),
        );
        return;
      }

      if (
        typeof result !== "object" ||
        result === null ||
        !("detail" in result) ||
        typeof result.detail !== "string"
      ) {
        setActionError("The size service returned an invalid response.");
        return;
      }

      setSizes((current) =>
        current.map((item) =>
          item.id === size.id ? { ...item, is_active: false } : item,
        ),
      );
      setSelectedSize((current) =>
        current?.id === size.id ? { ...current, is_active: false } : current,
      );
    } catch {
      setActionError("Unable to reach the size service. Please try again.");
    } finally {
      setDeactivatingSizeId(null);
    }
  }

  const activeCount = sizes.filter((size) => size.is_active).length;

  return (
    <div className="flex min-h-screen bg-[#F8F8F9] text-[#1D1D1F]">
      <aside className="hidden w-60 shrink-0 border-r border-[#E8E8ED] bg-white px-4 py-6 md:flex md:flex-col">
        <Link
          href="/dashboard"
          className="mb-9 px-3 text-sm font-medium tracking-[-0.01em]"
        >
          Uniform Inventory
        </Link>
        <nav aria-label="Main navigation" className="space-y-1">
          {navigationItems.map((item) => {
            const isActive = item.href === "/sizes";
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
            <span aria-hidden="true" className="text-[#D2D2D7]">
              /
            </span>
            <span className="font-medium text-[#1D1D1F]">Sizes</span>
          </div>
          <Link
            href="/dashboard"
            className="rounded-lg px-3 py-2 text-[13px] font-medium text-[#6E6E73] hover:bg-[#F5F5F7] hover:text-[#1D1D1F]"
          >
            Back to dashboard
          </Link>
        </header>

        <div className="mx-auto max-w-[1000px] px-5 py-8 sm:px-8 sm:py-10">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-[0.12em] text-[#86868B]">
                Catalog
              </p>
              <h1 className="text-[30px] font-semibold tracking-[-0.045em] sm:text-[34px]">
                Sizes
              </h1>
              <p className="mt-2 text-sm text-[#6E6E73]">
                Manage the sizes available for your uniform inventory.
              </p>
            </div>
            <button
              type="button"
              onClick={openCreateForm}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#1D1D1F] px-4 text-sm font-medium text-white hover:bg-[#3A3A3C]"
            >
              <span aria-hidden="true" className="text-lg leading-none">
                +
              </span>
              Add size
            </button>
          </div>

          <section aria-labelledby="sizes-heading" className="mt-9">
            <div className="mb-4 flex items-baseline justify-between gap-3">
              <h2 id="sizes-heading" className="text-base font-semibold">
                Size list
              </h2>
              <span className="text-xs text-[#86868B]">
                {activeCount} active · {sizes.length} total
              </span>
            </div>

            {loadError && (
              <p role="alert" className="mb-4 text-sm text-red-600">
                {loadError}
              </p>
            )}
            {actionError && (
              <p role="alert" className="mb-4 text-sm text-red-600">
                {actionError}
              </p>
            )}

            {isLoading ? (
              <div className="rounded-xl border border-[#E8E8ED] bg-white px-6 py-16 text-center text-sm text-[#86868B]">
                Loading sizes…
              </div>
            ) : sizes.length > 0 ? (
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {sizes.map((size) => (
                  <li
                    key={size.id}
                    className="rounded-xl border border-[#E8E8ED] bg-white p-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#F5F5F7] text-base font-semibold">
                          {size.name}
                        </span>
                        <div>
                          <p className="text-sm font-medium">Size {size.name}</p>
                          <p
                            className={`mt-1 text-xs ${
                              size.is_active
                                ? "text-emerald-700"
                                : "text-[#86868B]"
                            }`}
                          >
                            {size.is_active ? "Active" : "Inactive"}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        aria-label={`More actions for size ${size.name}`}
                        onClick={() => void viewSize(size)}
                        className="rounded-md px-2 py-1 text-sm text-[#6E6E73] hover:bg-[#F5F5F7]"
                      >
                        View
                      </button>
                    </div>
                    <div className="mt-5 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => openEditForm(size)}
                        className="rounded-lg border border-[#D2D2D7] px-3 py-2 text-xs font-medium text-[#6E6E73] hover:bg-[#F5F5F7]"
                      >
                        Edit
                      </button>
                      {size.is_active && (
                        <button
                          type="button"
                          disabled={deactivatingSizeId !== null}
                          onClick={() => {
                            setActionError("");
                            setSizePendingDeactivation(size);
                          }}
                          className="rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          Deactivate
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            ) : loadError ? null : (
              <div className="rounded-xl border border-dashed border-[#D2D2D7] bg-white px-6 py-16 text-center">
                <span className="mx-auto flex size-11 items-center justify-center rounded-xl bg-[#F5F5F7] text-[#6E6E73]">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    className="size-5"
                  >
                    <path d="M5 4.75h14v14.5H5z" />
                    <path d="M8 9h8m-8 3h8m-8 3h4" />
                  </svg>
                </span>
                <h3 className="mt-4 text-sm font-medium">No sizes yet</h3>
                <p className="mt-1 text-sm text-[#86868B]">
                  Add your first size to get started.
                </p>
              </div>
            )}
          </section>
        </div>
      </main>

      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#1D1D1F]/30 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isSaving) {
              setFormOpen(false);
            }
          }}
        >
          <form
            onSubmit={saveSize}
            role="dialog"
            aria-modal="true"
            aria-labelledby="size-dialog-title"
            className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-[0_24px_80px_rgba(0,0,0,0.16)] sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.1em] text-[#86868B]">
                  Catalog
                </p>
                <h2
                  id="size-dialog-title"
                  className="mt-2 text-xl font-semibold tracking-[-0.03em]"
                >
                  {editingSize ? "Edit size" : "Add a size"}
                </h2>
                <p className="mt-2 text-sm leading-6 text-[#6E6E73]">
                  {editingSize
                    ? "Update the size label."
                    : "Enter a short size label, such as S, M, L, or XL."}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close dialog"
                disabled={isSaving}
                onClick={() => setFormOpen(false)}
                className="rounded-md p-1.5 text-[#86868B] hover:bg-[#F5F5F7] disabled:opacity-50"
              >
                ×
              </button>
            </div>

            <label
              htmlFor="size-name"
              className="mt-6 block text-[13px] font-medium"
            >
              Size name <span className="text-red-600">*</span>
            </label>
            <input
              id="size-name"
              autoFocus
              required
              maxLength={10}
              value={sizeName}
              onChange={(event) => setSizeName(event.target.value)}
              placeholder="e.g. XL"
              className="mt-2 h-11 w-full rounded-lg border border-[#D2D2D7] px-3 text-sm outline-none focus:border-[#6E6E73]"
            />
            <p className="mt-1 text-xs text-[#86868B]">Up to 10 characters.</p>

            {formError && (
              <p role="alert" className="mt-3 text-sm text-red-600">
                {formError}
              </p>
            )}

            <div className="mt-7 flex justify-end gap-2">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => setFormOpen(false)}
                className="h-10 rounded-lg border border-[#D2D2D7] px-4 text-[13px] font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!sizeName.trim() || sizeName.trim().length > 10 || isSaving}
                className="h-10 rounded-lg bg-[#1D1D1F] px-4 text-[13px] font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSaving
                  ? "Saving…"
                  : editingSize
                    ? "Save changes"
                    : "Add size"}
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedSize && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D1D1F]/30 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isLoadingDetails) {
              setSelectedSize(null);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="size-details-title"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-[0_24px_80px_rgba(0,0,0,0.16)] sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.1em] text-[#86868B]">
                  Size details
                </p>
                <h2
                  id="size-details-title"
                  className="mt-2 text-xl font-semibold tracking-[-0.03em]"
                >
                  Size {selectedSize.name}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close details"
                disabled={isLoadingDetails}
                onClick={() => setSelectedSize(null)}
                className="rounded-md p-1.5 text-[#86868B] hover:bg-[#F5F5F7] disabled:opacity-50"
              >
                ×
              </button>
            </div>
            {isLoadingDetails ? (
              <p className="mt-6 text-sm text-[#86868B]">Loading details…</p>
            ) : detailError ? (
              <p role="alert" className="mt-6 text-sm text-red-600">
                {detailError}
              </p>
            ) : (
              <dl className="mt-6 space-y-4 text-sm">
                <div>
                  <dt className="text-[#86868B]">Name</dt>
                  <dd className="mt-1 font-medium">{selectedSize.name}</dd>
                </div>
                <div>
                  <dt className="text-[#86868B]">Status</dt>
                  <dd className="mt-1 font-medium">
                    {selectedSize.is_active ? "Active" : "Inactive"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#86868B]">Size ID</dt>
                  <dd className="mt-1 font-medium">{selectedSize.id}</dd>
                </div>
              </dl>
            )}
            <div className="mt-7 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedSize(null)}
                className="h-10 rounded-lg border border-[#D2D2D7] px-4 text-[13px] font-medium"
              >
                Close
              </button>
            </div>
          </section>
        </div>
      )}

      {sizePendingDeactivation && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D1D1F]/30 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSizePendingDeactivation(null);
            }
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="deactivate-size-title"
            aria-describedby="deactivate-size-description"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-[0_24px_80px_rgba(0,0,0,0.16)] sm:p-8"
          >
            <p className="text-xs font-medium uppercase tracking-[0.1em] text-red-700">
              Confirm deactivation
            </p>
            <h2
              id="deactivate-size-title"
              className="mt-2 text-xl font-semibold tracking-[-0.03em]"
            >
              Deactivate this size?
            </h2>
            <p
              id="deactivate-size-description"
              className="mt-3 text-sm leading-6 text-[#6E6E73]"
            >
              This will mark{" "}
              <span className="font-medium text-[#1D1D1F]">
                size {sizePendingDeactivation.name}
              </span>{" "}
              as inactive.
            </p>
            <div className="mt-7 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSizePendingDeactivation(null)}
                className="h-10 rounded-lg border border-[#D2D2D7] px-4 text-[13px] font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deactivatingSizeId !== null}
                onClick={() => {
                  const size = sizePendingDeactivation;
                  setSizePendingDeactivation(null);
                  void deactivateSize(size);
                }}
                className="h-10 rounded-lg bg-red-700 px-4 text-[13px] font-medium text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Deactivate size
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
