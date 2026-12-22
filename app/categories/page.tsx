"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

type Category = {
  id: string;
  name: string;
  description: string | null;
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

export default function CategoriesPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [categoriesError, setCategoriesError] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [categoryDescription, setCategoryDescription] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [isSavingCategory, setIsSavingCategory] = useState(false);
  const [formError, setFormError] = useState("");
  const [deletingCategoryId, setDeletingCategoryId] = useState<string | null>(
    null,
  );
  const [categoryPendingDeletion, setCategoryPendingDeletion] =
    useState<Category | null>(null);
  const [categoryActionError, setCategoryActionError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadCategories() {
      try {
        const response = await fetch("/api/categories", {
          signal: controller.signal,
        });

        let result: unknown;
        try {
          result = await response.json();
        } catch {
          setCategoriesError("The category service returned an invalid response.");
          return;
        }

        if (!response.ok) {
          if (response.status === 401) {
            router.replace("/login?error=session");
            router.refresh();
            return;
          }

          const message =
            typeof result === "object" &&
            result !== null &&
            "error" in result &&
            typeof result.error === "string"
              ? result.error
              : "Categories could not be loaded. Please try again.";
          setCategoriesError(message);
          return;
        }

        if (
          !Array.isArray(result) ||
          !result.every(
            (category) =>
              typeof category === "object" &&
              category !== null &&
              "id" in category &&
              typeof category.id === "number" &&
              Number.isInteger(category.id) &&
              "name" in category &&
              typeof category.name === "string" &&
              "description" in category &&
              (typeof category.description === "string" ||
                category.description === null),
          )
        ) {
          setCategoriesError("The category service returned invalid categories.");
          return;
        }

        const loadedCategories: Category[] = result.map((category) => ({
          id: String(category.id),
          name: category.name,
          description: category.description,
        }));
        setCategories((current) => {
          const loadedIds = new Set(loadedCategories.map(({ id }) => id));
          return [
            ...loadedCategories,
            ...current.filter(({ id }) => !loadedIds.has(id)),
          ];
        });
      } catch {
        if (!controller.signal.aborted) {
          setCategoriesError("Unable to reach the category service. Please try again.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingCategories(false);
        }
      }
    }

    void loadCategories();

    return () => controller.abort();
  }, [router]);

  async function addCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = categoryName.trim();
    const description = categoryDescription.trim();

    if (!name || isSavingCategory) return;

    if (description && description.split(/\s+/).length > 100) {
      setFormError("Category descriptions can contain at most 100 words.");
      return;
    }

    setFormError("");
    setIsSavingCategory(true);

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
        if (response.status === 401) {
          router.replace("/login?error=session");
          router.refresh();
          return;
        }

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
        !Number.isInteger(result.id) ||
        !("name" in result) ||
        typeof result.name !== "string" ||
        !("description" in result) ||
        (typeof result.description !== "string" && result.description !== null)
      ) {
        setFormError("The category service returned an invalid category.");
        return;
      }

      const createdCategory: Category = {
        id: String(result.id),
        name: result.name,
        description: result.description,
      };
      setCategories((current) => [...current, createdCategory]);
      setCategoryName("");
      setCategoryDescription("");
      setFormOpen(false);
    } catch {
      setFormError("Unable to reach the category service. Please try again.");
    } finally {
      setIsSavingCategory(false);
    }
  }

  async function editCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = categoryName.trim();
    const description = categoryDescription.trim();

    if (!editingCategory || !name || isSavingCategory) return;

    if (description && description.split(/\s+/).length > 100) {
      setFormError("Category descriptions can contain at most 100 words.");
      return;
    }

    setFormError("");
    setIsSavingCategory(true);

    try {
      const response = await fetch(
        `/api/categories/${encodeURIComponent(editingCategory.id)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, description: description || null }),
        },
      );

      let result: unknown;
      try {
        result = await response.json();
      } catch {
        setFormError("The category service returned an invalid response.");
        return;
      }

      if (!response.ok) {
        if (response.status === 401) {
          router.replace("/login?error=session");
          router.refresh();
          return;
        }

        const message =
          typeof result === "object" &&
          result !== null &&
          "error" in result &&
          typeof result.error === "string"
            ? result.error
            : "The category could not be updated. Please try again.";
        setFormError(message);
        return;
      }

      if (
        typeof result !== "object" ||
        result === null ||
        !("id" in result) ||
        typeof result.id !== "number" ||
        !Number.isInteger(result.id) ||
        result.id !== Number(editingCategory.id) ||
        !("name" in result) ||
        typeof result.name !== "string" ||
        !("description" in result) ||
        (typeof result.description !== "string" && result.description !== null)
      ) {
        setFormError("The category service returned an invalid category.");
        return;
      }

      const updatedCategory: Category = {
        id: String(result.id),
        name: result.name,
        description: result.description,
      };

      setCategories((current) =>
        current.map((category) =>
          category.id === updatedCategory.id ? updatedCategory : category,
        ),
      );
      setEditingCategory(null);
      setCategoryName("");
      setCategoryDescription("");
      setFormOpen(false);
    } catch {
      setFormError("Unable to reach the category service. Please try again.");
    } finally {
      setIsSavingCategory(false);
    }
  }

  async function deleteCategory(category: Category) {
    if (deletingCategoryId) return;

    setCategoryActionError("");
    setDeletingCategoryId(category.id);

    try {
      const response = await fetch(
        `/api/categories/${encodeURIComponent(category.id)}`,
        { method: "DELETE" },
      );

      let result: unknown;
      try {
        result = await response.json();
      } catch {
        setCategoryActionError(
          "The category service returned an invalid response.",
        );
        return;
      }

      if (!response.ok) {
        if (response.status === 401) {
          router.replace("/login?error=session");
          router.refresh();
          return;
        }

        const message =
          typeof result === "object" &&
          result !== null &&
          "error" in result &&
          typeof result.error === "string"
            ? result.error
            : "The category could not be deleted. Please try again.";
        setCategoryActionError(message);
        return;
      }

      if (
        typeof result !== "object" ||
        result === null ||
        !("detail" in result) ||
        typeof result.detail !== "string"
      ) {
        setCategoryActionError(
          "The category service returned an invalid response.",
        );
        return;
      }

      setCategories((current) =>
        current.filter(({ id }) => id !== category.id),
      );
    } catch {
      setCategoryActionError(
        "Unable to reach the category service. Please try again.",
      );
    } finally {
      setDeletingCategoryId(null);
    }
  }

  return (
    <div className="flex min-h-screen bg-[#F8F8F9] text-[#1D1D1F]">
      <aside className="hidden w-60 shrink-0 border-r border-[#E8E8ED] bg-white px-4 py-6 md:flex md:flex-col">
        <Link href="/dashboard" className="mb-9 px-3 text-sm font-medium tracking-[-0.01em]">
          Uniform Inventory
        </Link>
        <nav aria-label="Main navigation" className="space-y-1">
          {navigationItems.map((item) => {
            const isActive = item.href === "/categories";
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`flex h-10 items-center rounded-lg px-3 text-[13px] transition-colors ${isActive ? "bg-[#F5F5F7] font-medium text-[#1D1D1F]" : "text-[#6E6E73] hover:bg-[#F5F5F7] hover:text-[#1D1D1F]"}`}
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
            <span className="font-medium text-[#1D1D1F]">Categories</span>
          </div>
          <Link href="/dashboard" className="rounded-lg px-3 py-2 text-[13px] font-medium text-[#6E6E73] hover:bg-[#F5F5F7] hover:text-[#1D1D1F]">
            Back to dashboard
          </Link>
        </header>

        <div className="mx-auto max-w-[1000px] px-5 py-8 sm:px-8 sm:py-10">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-[0.12em] text-[#86868B]">Catalog</p>
              <h1 className="text-[30px] font-semibold tracking-[-0.045em] sm:text-[34px]">Categories</h1>
              <p className="mt-2 text-sm text-[#6E6E73]">Create categories to organize your products.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingCategory(null);
                setCategoryName("");
                setCategoryDescription("");
                setFormOpen(true);
                setFormError("");
              }}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#1D1D1F] px-4 text-sm font-medium text-white hover:bg-[#3A3A3C]"
            >
              <span aria-hidden="true" className="text-lg leading-none">+</span>
              Add category
            </button>
          </div>

          <section aria-labelledby="categories-heading" className="mt-9">
            <div className="mb-4 flex items-baseline justify-between gap-3">
              <h2 id="categories-heading" className="text-base font-semibold">Categories</h2>
              <span className="text-xs text-[#86868B]">
                {categories.length} {categories.length === 1 ? "category" : "categories"}
              </span>
            </div>

            {categoriesError && (
              <p role="alert" className="mb-4 text-sm text-red-600">
                {categoriesError}
              </p>
            )}

            {categoryActionError && (
              <p role="alert" className="mb-4 text-sm text-red-600">
                {categoryActionError}
              </p>
            )}

            {isLoadingCategories ? (
              <div className="rounded-xl border border-[#E8E8ED] bg-white px-6 py-16 text-center text-sm text-[#86868B]">
                Loading categories…
              </div>
            ) : categories.length > 0 ? (
              <ul className="space-y-4">
                {categories.map((category) => (
                  <li
                    key={category.id}
                    className="min-h-36 rounded-xl border border-[#E8E8ED] bg-white p-5 sm:p-6"
                  >
                    <div className="flex items-start justify-between gap-6">
                      <div className="min-w-0">
                        <p className="break-words text-base font-medium">
                          {category.name}
                        </p>
                        <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-[#6E6E73]">
                          {category.description || "No description"}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          aria-label={`Edit ${category.name}`}
                          onClick={() => {
                            setEditingCategory(category);
                            setCategoryName(category.name);
                            setCategoryDescription(category.description ?? "");
                            setFormOpen(true);
                            setFormError("");
                          }}
                          className="rounded-lg border border-[#D2D2D7] px-3 py-2 text-xs font-medium text-[#6E6E73] hover:bg-[#F5F5F7]"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={deletingCategoryId !== null}
                          aria-label={`Delete ${category.name}`}
                          onClick={() => {
                            setCategoryActionError("");
                            setCategoryPendingDeletion(category);
                          }}
                          className="rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {deletingCategoryId === category.id
                            ? "Deleting…"
                            : "Delete"}
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            ) : categoriesError ? null : (
              <div className="rounded-xl border border-dashed border-[#D2D2D7] bg-white px-6 py-16 text-center">
                <h3 className="text-sm font-medium">No categories yet</h3>
                <p className="mt-1 text-sm text-[#86868B]">Add your first category to get started.</p>
              </div>
            )}
          </section>
        </div>
      </main>

      {categoryPendingDeletion && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D1D1F]/30 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setCategoryPendingDeletion(null);
            }
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-category-title"
            aria-describedby="delete-category-description"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-[0_24px_80px_rgba(0,0,0,0.16)] sm:p-8"
          >
            <p className="text-xs font-medium uppercase tracking-[0.1em] text-red-700">
              Confirm deactivation
            </p>
            <h2
              id="delete-category-title"
              className="mt-2 text-xl font-semibold tracking-[-0.03em]"
            >
              Deactivate this category?
            </h2>
            <p
              id="delete-category-description"
              className="mt-3 text-sm leading-6 text-[#6E6E73]"
            >
              Are you sure you want to deactivate{" "}
              <span className="font-medium text-[#1D1D1F]">
                {categoryPendingDeletion.name}
              </span>
              ?
            </p>
            <div className="mt-7 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCategoryPendingDeletion(null)}
                className="h-10 rounded-lg border border-[#D2D2D7] px-4 text-[13px] font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingCategoryId !== null}
                onClick={() => {
                  const category = categoryPendingDeletion;
                  setCategoryPendingDeletion(null);
                  void deleteCategory(category);
                }}
                className="h-10 rounded-lg bg-red-700 px-4 text-[13px] font-medium text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Deactivate category
              </button>
            </div>
          </section>
        </div>
      )}

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#1D1D1F]/30 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !isSavingCategory) setFormOpen(false); }}>
          <form onSubmit={editingCategory ? editCategory : addCategory} role="dialog" aria-modal="true" aria-labelledby="category-dialog-title" className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-[0_24px_80px_rgba(0,0,0,0.16)] sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.1em] text-[#86868B]">Catalog</p>
                <h2 id="category-dialog-title" className="mt-2 text-xl font-semibold tracking-[-0.03em]">{editingCategory ? "Edit category" : "Add a category"}</h2>
                <p className="mt-2 text-sm leading-6 text-[#6E6E73]">{editingCategory ? "Update the category name or description." : "Give your category a name. You can add products later."}</p>
              </div>
              <button type="button" aria-label="Close dialog" disabled={isSavingCategory} onClick={() => setFormOpen(false)} className="rounded-md p-1.5 text-[#86868B] hover:bg-[#F5F5F7] disabled:opacity-50">×</button>
            </div>

            <label htmlFor="category-name" className="mt-6 block text-[13px] font-medium">Category name <span className="text-red-600">*</span></label>
            <input id="category-name" autoFocus required maxLength={100} value={categoryName} onChange={(event) => setCategoryName(event.target.value)} placeholder="e.g. Tops" className="mt-2 h-11 w-full rounded-lg border border-[#D2D2D7] px-3 text-sm outline-none focus:border-[#6E6E73]" />

            <label htmlFor="category-description" className="mt-5 block text-[13px] font-medium">Description <span className="font-normal text-[#86868B]">(optional)</span></label>
            <textarea id="category-description" rows={3} value={categoryDescription} onChange={(event) => setCategoryDescription(event.target.value)} placeholder="What belongs in this category?" className="mt-2 w-full resize-y rounded-lg border border-[#D2D2D7] px-3 py-2.5 text-sm outline-none focus:border-[#6E6E73]" />

            {formError && <p role="alert" className="mt-3 text-sm text-red-600">{formError}</p>}

            <div className="mt-7 flex justify-end gap-2">
              <button type="button" disabled={isSavingCategory} onClick={() => setFormOpen(false)} className="h-10 rounded-lg border border-[#D2D2D7] px-4 text-[13px] font-medium">Cancel</button>
              <button type="submit" disabled={!categoryName.trim() || isSavingCategory} className="h-10 rounded-lg bg-[#1D1D1F] px-4 text-[13px] font-medium text-white disabled:cursor-not-allowed disabled:opacity-50">
                {isSavingCategory ? (editingCategory ? "Saving…" : "Adding…") : editingCategory ? "Save changes" : "Add category"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
