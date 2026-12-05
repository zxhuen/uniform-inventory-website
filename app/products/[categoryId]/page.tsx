import { Suspense } from "react";
import Link from "next/link";

type CategoryPageProps = {
  params: Promise<{ categoryId: string }>;
  searchParams: Promise<{
    name?: string | string[];
    description?: string | string[];
  }>;
};

async function CategoryContent({
  params,
  searchParams,
}: CategoryPageProps) {
  const [{ categoryId }, query] = await Promise.all([params, searchParams]);
  const categoryName =
    typeof query.name === "string" && query.name.trim()
      ? query.name
      : "Category";
  const categoryDescription =
    typeof query.description === "string" ? query.description : "";

  return (
    <main
      data-category-id={categoryId}
      className="min-h-screen bg-[#F8F8F9] text-[#1D1D1F]"
    >
      <header className="flex h-16 items-center border-b border-[#E8E8ED] bg-white px-5 sm:px-8">
        <Link
          href="/products"
          className="text-[13px] font-medium text-[#6E6E73] transition-colors hover:text-[#1D1D1F] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D1D1F]"
        >
          Product categories
        </Link>
        <span aria-hidden="true" className="px-2 text-[13px] text-[#D2D2D7]">
          /
        </span>
        <span className="truncate text-[13px] font-medium">{categoryName}</span>
      </header>

      <div className="mx-auto max-w-[1000px] px-5 py-8 sm:px-8 sm:py-10">
        <p className="mb-2 text-xs font-medium uppercase tracking-[0.12em] text-[#86868B]">
          Category
        </p>
        <h1 className="text-[30px] font-semibold tracking-[-0.045em] sm:text-[34px]">
          {categoryName}
        </h1>
        {categoryDescription && (
          <p className="mt-2 max-w-2xl whitespace-pre-wrap text-sm leading-6 text-[#6E6E73]">
            {categoryDescription}
          </p>
        )}

        <section
          aria-labelledby="category-products-heading"
          className="mt-8 rounded-xl border border-[#E8E8ED] bg-white"
        >
          <div className="border-b border-[#E8E8ED] px-5 py-4">
            <h2 id="category-products-heading" className="text-base font-semibold">
              Products
            </h2>
          </div>
          <div className="px-5 py-16 text-center">
            <span className="mx-auto flex size-11 items-center justify-center rounded-xl bg-[#F5F5F7] text-[#6E6E73]">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-5"
              >
                <path d="m12 3 8.25 4.5v9L12 21l-8.25-4.5v-9L12 3Z" />
                <path d="m3.75 7.5 8.25 4.5 8.25-4.5M12 12v9" />
              </svg>
            </span>
            <h3 className="mt-4 text-sm font-medium">No products in this category yet</h3>
            <p className="mt-1 text-sm text-[#86868B]">
              Products added to this category will appear here.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}

function CategoryFallback() {
  return (
    <main className="min-h-screen bg-[#F8F8F9] text-[#1D1D1F]">
      <header className="flex h-16 items-center border-b border-[#E8E8ED] bg-white px-5 sm:px-8">
        <Link
          href="/products"
          className="text-[13px] font-medium text-[#6E6E73] transition-colors hover:text-[#1D1D1F] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D1D1F]"
        >
          Product categories
        </Link>
      </header>
      <div className="mx-auto max-w-[1000px] px-5 py-10 text-sm text-[#86868B] sm:px-8">
        Loading category…
      </div>
    </main>
  );
}

export default function CategoryPage(props: CategoryPageProps) {
  return (
    <Suspense fallback={<CategoryFallback />}>
      <CategoryContent {...props} />
    </Suspense>
  );
}
