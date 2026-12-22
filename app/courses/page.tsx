"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

type Course = {
  id: number;
  code: string;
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

function isCourse(value: unknown): value is Course {
  if (typeof value !== "object" || value === null) return false;

  const course = value as Record<string, unknown>;
  return (
    typeof course.id === "number" &&
    Number.isInteger(course.id) &&
    typeof course.code === "string" &&
    typeof course.name === "string" &&
    typeof course.is_active === "boolean"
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

export default function CoursesPage() {
  const router = useRouter();
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [courseCode, setCourseCode] = useState("");
  const [courseName, setCourseName] = useState("");
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [coursePendingDeactivation, setCoursePendingDeactivation] =
    useState<Course | null>(null);
  const [deactivatingCourseId, setDeactivatingCourseId] = useState<
    number | null
  >(null);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadCourses() {
      try {
        const response = await fetch("/api/courses", {
          signal: controller.signal,
        });

        let result: unknown;
        try {
          result = await response.json();
        } catch {
          setLoadError("The course service returned an invalid response.");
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
              "Courses could not be loaded. Please try again.",
            ),
          );
          return;
        }

        if (!Array.isArray(result) || !result.every(isCourse)) {
          setLoadError("The course service returned invalid courses.");
          return;
        }

        setCourses(result);
      } catch {
        if (!controller.signal.aborted) {
          setLoadError("Unable to reach the course service. Please try again.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadCourses();
    return () => controller.abort();
  }, [router]);

  function openCreateForm() {
    setEditingCourse(null);
    setCourseCode("");
    setCourseName("");
    setFormError("");
    setFormOpen(true);
  }

  function openEditForm(course: Course) {
    setEditingCourse(course);
    setCourseCode(course.code);
    setCourseName(course.name);
    setFormError("");
    setFormOpen(true);
  }

  async function saveCourse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = courseCode.trim();
    const name = courseName.trim();
    if (!code || !name || isSaving) return;

    setFormError("");
    setIsSaving(true);

    try {
      const response = await fetch(
        editingCourse
          ? `/api/courses/${encodeURIComponent(String(editingCourse.id))}`
          : "/api/courses",
        {
          method: editingCourse ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code, name }),
        },
      );

      let result: unknown;
      try {
        result = await response.json();
      } catch {
        setFormError("The course service returned an invalid response.");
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
            `The course could not be ${editingCourse ? "updated" : "created"}. Please try again.`,
          ),
        );
        return;
      }

      if (!isCourse(result)) {
        setFormError("The course service returned an invalid course.");
        return;
      }

      setCourses((current) =>
        editingCourse
          ? current.map((course) =>
              course.id === result.id ? result : course,
            )
          : [...current, result],
      );
      setFormOpen(false);
    } catch {
      setFormError("Unable to reach the course service. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  async function viewCourse(course: Course) {
    setSelectedCourse(course);
    setDetailError("");
    setIsLoadingDetails(true);

    try {
      const response = await fetch(
        `/api/courses/${encodeURIComponent(String(course.id))}`,
      );

      let result: unknown;
      try {
        result = await response.json();
      } catch {
        setDetailError("The course service returned an invalid response.");
        return;
      }

      if (!response.ok) {
        if (response.status === 401) {
          router.replace("/login?error=session");
          router.refresh();
          return;
        }
        setDetailError(
          getErrorMessage(result, "The course could not be loaded."),
        );
        return;
      }

      if (!isCourse(result) || result.id !== course.id) {
        setDetailError("The course service returned an invalid course.");
        return;
      }

      setSelectedCourse(result);
      setCourses((current) =>
        current.map((item) => (item.id === result.id ? result : item)),
      );
    } catch {
      setDetailError("Unable to reach the course service. Please try again.");
    } finally {
      setIsLoadingDetails(false);
    }
  }

  async function deactivateCourse(course: Course) {
    if (deactivatingCourseId !== null) return;

    setActionError("");
    setDeactivatingCourseId(course.id);

    try {
      const response = await fetch(
        `/api/courses/${encodeURIComponent(String(course.id))}`,
        { method: "DELETE" },
      );

      let result: unknown;
      try {
        result = await response.json();
      } catch {
        setActionError("The course service returned an invalid response.");
        return;
      }

      if (!response.ok) {
        if (response.status === 401) {
          router.replace("/login?error=session");
          router.refresh();
          return;
        }
        setActionError(
          getErrorMessage(result, "The course could not be deactivated."),
        );
        return;
      }

      if (
        typeof result !== "object" ||
        result === null ||
        !("detail" in result) ||
        typeof result.detail !== "string"
      ) {
        setActionError("The course service returned an invalid response.");
        return;
      }

      setCourses((current) =>
        current.map((item) =>
          item.id === course.id ? { ...item, is_active: false } : item,
        ),
      );
      setSelectedCourse((current) =>
        current?.id === course.id ? { ...current, is_active: false } : current,
      );
    } catch {
      setActionError("Unable to reach the course service. Please try again.");
    } finally {
      setDeactivatingCourseId(null);
    }
  }

  const activeCount = courses.filter((course) => course.is_active).length;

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
            const isActive = item.href === "/courses";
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
            <span className="font-medium text-[#1D1D1F]">Courses</span>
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
                Courses
              </h1>
              <p className="mt-2 text-sm text-[#6E6E73]">
                Manage the courses associated with your uniform inventory.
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
              Add course
            </button>
          </div>

          <section aria-labelledby="courses-heading" className="mt-9">
            <div className="mb-4 flex items-baseline justify-between gap-3">
              <h2 id="courses-heading" className="text-base font-semibold">
                Course list
              </h2>
              <span className="text-xs text-[#86868B]">
                {activeCount} active · {courses.length} total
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
                Loading courses…
              </div>
            ) : courses.length > 0 ? (
              <ul className="space-y-3">
                {courses.map((course) => (
                  <li
                    key={course.id}
                    className="rounded-xl border border-[#E8E8ED] bg-white p-5 sm:p-6"
                  >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-[#F5F5F7] px-2 py-1 font-mono text-xs font-medium text-[#6E6E73]">
                            {course.code}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                              course.is_active
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-[#F5F5F7] text-[#86868B]"
                            }`}
                          >
                            {course.is_active ? "Active" : "Inactive"}
                          </span>
                        </div>
                        <p className="mt-2 break-words text-base font-medium">
                          {course.name}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void viewCourse(course)}
                          className="rounded-lg border border-[#D2D2D7] px-3 py-2 text-xs font-medium text-[#6E6E73] hover:bg-[#F5F5F7]"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditForm(course)}
                          className="rounded-lg border border-[#D2D2D7] px-3 py-2 text-xs font-medium text-[#6E6E73] hover:bg-[#F5F5F7]"
                        >
                          Edit
                        </button>
                        {course.is_active && (
                          <button
                            type="button"
                            disabled={deactivatingCourseId !== null}
                            onClick={() => {
                              setActionError("");
                              setCoursePendingDeactivation(course);
                            }}
                            className="rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            Deactivate
                          </button>
                        )}
                      </div>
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
                    <path d="M8.5 9h7m-7 3h7m-7 3h4" />
                  </svg>
                </span>
                <h3 className="mt-4 text-sm font-medium">No courses yet</h3>
                <p className="mt-1 text-sm text-[#86868B]">
                  Add your first course to get started.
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
            onSubmit={saveCourse}
            role="dialog"
            aria-modal="true"
            aria-labelledby="course-dialog-title"
            className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-[0_24px_80px_rgba(0,0,0,0.16)] sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.1em] text-[#86868B]">
                  Catalog
                </p>
                <h2
                  id="course-dialog-title"
                  className="mt-2 text-xl font-semibold tracking-[-0.03em]"
                >
                  {editingCourse ? "Edit course" : "Add a course"}
                </h2>
                <p className="mt-2 text-sm leading-6 text-[#6E6E73]">
                  {editingCourse
                    ? "Update the course code or name."
                    : "Enter a unique course code and its name."}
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
              htmlFor="course-code"
              className="mt-6 block text-[13px] font-medium"
            >
              Course code <span className="text-red-600">*</span>
            </label>
            <input
              id="course-code"
              autoFocus
              required
              maxLength={50}
              value={courseCode}
              onChange={(event) => setCourseCode(event.target.value)}
              placeholder="e.g. BSIT"
              className="mt-2 h-11 w-full rounded-lg border border-[#D2D2D7] px-3 text-sm outline-none focus:border-[#6E6E73]"
            />

            <label
              htmlFor="course-name"
              className="mt-5 block text-[13px] font-medium"
            >
              Course name <span className="text-red-600">*</span>
            </label>
            <input
              id="course-name"
              required
              maxLength={150}
              value={courseName}
              onChange={(event) => setCourseName(event.target.value)}
              placeholder="e.g. Bachelor of Science in Information Technology"
              className="mt-2 h-11 w-full rounded-lg border border-[#D2D2D7] px-3 text-sm outline-none focus:border-[#6E6E73]"
            />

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
                disabled={!courseCode.trim() || !courseName.trim() || isSaving}
                className="h-10 rounded-lg bg-[#1D1D1F] px-4 text-[13px] font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSaving
                  ? "Saving…"
                  : editingCourse
                    ? "Save changes"
                    : "Add course"}
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedCourse && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D1D1F]/30 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isLoadingDetails) {
              setSelectedCourse(null);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="course-details-title"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-[0_24px_80px_rgba(0,0,0,0.16)] sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.1em] text-[#86868B]">
                  Course details
                </p>
                <h2
                  id="course-details-title"
                  className="mt-2 text-xl font-semibold tracking-[-0.03em]"
                >
                  {selectedCourse.name}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close details"
                disabled={isLoadingDetails}
                onClick={() => setSelectedCourse(null)}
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
                  <dt className="text-[#86868B]">Course code</dt>
                  <dd className="mt-1 font-medium">{selectedCourse.code}</dd>
                </div>
                <div>
                  <dt className="text-[#86868B]">Status</dt>
                  <dd className="mt-1 font-medium">
                    {selectedCourse.is_active ? "Active" : "Inactive"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#86868B]">Course ID</dt>
                  <dd className="mt-1 font-medium">{selectedCourse.id}</dd>
                </div>
              </dl>
            )}
            <div className="mt-7 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedCourse(null)}
                className="h-10 rounded-lg border border-[#D2D2D7] px-4 text-[13px] font-medium"
              >
                Close
              </button>
            </div>
          </section>
        </div>
      )}

      {coursePendingDeactivation && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D1D1F]/30 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setCoursePendingDeactivation(null);
            }
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="deactivate-course-title"
            aria-describedby="deactivate-course-description"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-[0_24px_80px_rgba(0,0,0,0.16)] sm:p-8"
          >
            <p className="text-xs font-medium uppercase tracking-[0.1em] text-red-700">
              Confirm deactivation
            </p>
            <h2
              id="deactivate-course-title"
              className="mt-2 text-xl font-semibold tracking-[-0.03em]"
            >
              Deactivate this course?
            </h2>
            <p
              id="deactivate-course-description"
              className="mt-3 text-sm leading-6 text-[#6E6E73]"
            >
              This will mark{" "}
              <span className="font-medium text-[#1D1D1F]">
                {coursePendingDeactivation.name}
              </span>{" "}
              as inactive.
            </p>
            <div className="mt-7 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCoursePendingDeactivation(null)}
                className="h-10 rounded-lg border border-[#D2D2D7] px-4 text-[13px] font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deactivatingCourseId !== null}
                onClick={() => {
                  const course = coursePendingDeactivation;
                  setCoursePendingDeactivation(null);
                  void deactivateCourse(course);
                }}
                className="h-10 rounded-lg bg-red-700 px-4 text-[13px] font-medium text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Deactivate course
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
