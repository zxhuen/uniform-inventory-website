"use client";

import Link from "next/link";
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

type SalesOrderItem = {
  id: number;
  product_id: number;
  product_name_snapshot: string;
  sku_snapshot: string | null;
  course_snapshot: string | null;
  gender_snapshot: string | null;
  size_snapshot: string | null;
  color_snapshot: string | null;
  unit_price_snapshot: string | number;
  quantity: number;
  amount: string | number;
};

type SalesStudent = {
  student_id: number;
  course_id: number;
  last_name: string;
  first_name: string;
  middle_initial: string | null;
  created_at: string;
  updated_at: string;
};

type SalesOrderUser = {
  id: string;
  email: string;
  display_name: string;
  avatar_url: string | null;
};

type SalesOrderDetail = {
  id: string;
  student_id: number;
  created_by: string;
  reference_number: string;
  total_amount: string | number;
  payment_status: string;
  fulfillment_status: string;
  created_at: string;
  updated_at: string;
  paid_at: string | null;
  released_at: string | null;
  student: SalesStudent;
  creator: SalesOrderUser;
  items: SalesOrderItem[];
};

type CreatedSalesOrder = {
  id: string;
  student_id: number;
  created_by: string;
  reference_number: string;
  total_amount: string | number;
  payment_status: string;
  fulfillment_status: string;
  items: SalesOrderItem[];
};

type SelectedSaleProduct = {
  product: SalesProduct;
  quantity: string;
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

function isSalesOrderItem(value: unknown): value is SalesOrderItem {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    Number.isInteger(value.id) &&
    typeof value.product_id === "number" &&
    Number.isInteger(value.product_id) &&
    typeof value.product_name_snapshot === "string" &&
    (typeof value.sku_snapshot === "string" || value.sku_snapshot === null) &&
    (typeof value.course_snapshot === "string" ||
      value.course_snapshot === null) &&
    (typeof value.gender_snapshot === "string" ||
      value.gender_snapshot === null) &&
    (typeof value.size_snapshot === "string" || value.size_snapshot === null) &&
    (typeof value.color_snapshot === "string" ||
      value.color_snapshot === null) &&
    isDecimal(value.unit_price_snapshot) &&
    typeof value.quantity === "number" &&
    Number.isInteger(value.quantity) &&
    isDecimal(value.amount)
  );
}

function isSalesStudent(value: unknown): value is SalesStudent {
  return (
    isRecord(value) &&
    typeof value.student_id === "number" &&
    Number.isInteger(value.student_id) &&
    typeof value.course_id === "number" &&
    Number.isInteger(value.course_id) &&
    typeof value.last_name === "string" &&
    typeof value.first_name === "string" &&
    (typeof value.middle_initial === "string" ||
      value.middle_initial === null) &&
    typeof value.created_at === "string" &&
    typeof value.updated_at === "string"
  );
}

function isSalesOrderUser(value: unknown): value is SalesOrderUser {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.email === "string" &&
    typeof value.display_name === "string" &&
    (typeof value.avatar_url === "string" || value.avatar_url === null)
  );
}

function isSalesOrderDetail(value: unknown): value is SalesOrderDetail {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.student_id === "number" &&
    Number.isInteger(value.student_id) &&
    typeof value.created_by === "string" &&
    typeof value.reference_number === "string" &&
    isDecimal(value.total_amount) &&
    typeof value.payment_status === "string" &&
    typeof value.fulfillment_status === "string" &&
    typeof value.created_at === "string" &&
    typeof value.updated_at === "string" &&
    (typeof value.paid_at === "string" || value.paid_at === null) &&
    (typeof value.released_at === "string" || value.released_at === null) &&
    isSalesStudent(value.student) &&
    isSalesOrderUser(value.creator) &&
    Array.isArray(value.items) &&
    value.items.every(isSalesOrderItem)
  );
}

function isCreatedSalesOrder(value: unknown): value is CreatedSalesOrder {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.student_id === "number" &&
    Number.isInteger(value.student_id) &&
    typeof value.created_by === "string" &&
    typeof value.reference_number === "string" &&
    isDecimal(value.total_amount) &&
    typeof value.payment_status === "string" &&
    typeof value.fulfillment_status === "string" &&
    Array.isArray(value.items) &&
    value.items.every(isSalesOrderItem)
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

function formatDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

function displayReference(value: string): string {
  return value.slice(0, 8).toUpperCase();
}

function formatStatus(value: string): string {
  return value.replaceAll("_", " ");
}

function statusStyle(status: string): string {
  const normalized = status.toLocaleLowerCase();
  if (
    normalized.includes("cancel") ||
    normalized.includes("reject") ||
    normalized.includes("fail") ||
    normalized.includes("void")
  ) {
    return "bg-[#FCE8E8] text-[#9A3030]";
  }
  if (
    normalized.includes("paid") ||
    normalized.includes("complete") ||
    normalized.includes("release") ||
    normalized.includes("fulfill")
  ) {
    return "bg-[#E8F4EA] text-[#28633A]";
  }
  if (
    normalized.includes("pending") ||
    normalized.includes("partial") ||
    normalized.includes("process") ||
    normalized.includes("unpaid")
  ) {
    return "bg-[#FFF3D9] text-[#815B13]";
  }
  return "bg-[#F5F5F7] text-[#6E6E73]";
}

function studentName(student: SalesStudent): string {
  const initial = student.middle_initial?.trim();
  return `${student.last_name}, ${student.first_name}${
    initial ? ` ${initial}` : ""
  }`;
}

export default function SalesReleasePage() {
  const [orders, setOrders] = useState<SalesOrderDetail[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(true);
  const [ordersError, setOrdersError] = useState("");
  const [ordersReloadKey, setOrdersReloadKey] = useState(0);

  const [createSalesOpen, setCreateSalesOpen] = useState(false);
  const [options, setOptions] = useState<ProductFilterOptions | null>(null);
  const [isLoadingOptions, setIsLoadingOptions] = useState(false);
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

  const [selectedProducts, setSelectedProducts] = useState<
    SelectedSaleProduct[]
  >([]);
  const [studentId, setStudentId] = useState("");
  const [studentCourseId, setStudentCourseId] = useState("");
  const [studentLastName, setStudentLastName] = useState("");
  const [studentFirstName, setStudentFirstName] = useState("");
  const [studentMiddleInitial, setStudentMiddleInitial] = useState("");
  const [isCreatingOrder, setIsCreatingOrder] = useState(false);
  const [createOrderError, setCreateOrderError] = useState("");
  const [createdMessage, setCreatedMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadOrders() {
      try {
        const response = await fetch("/api/sales-orders/list-sales-order", {
          signal: controller.signal,
        });

        let result: unknown;
        try {
          result = await response.json();
        } catch {
          if (!controller.signal.aborted) {
            setOrdersError("The sales service returned an invalid response.");
            setIsLoadingOrders(false);
          }
          return;
        }

        if (controller.signal.aborted) return;

        if (response.status === 401) {
          setOrdersError("Your session has expired. Please sign in again.");
          setIsLoadingOrders(false);
          return;
        }
        if (!response.ok) {
          setOrdersError(
            getErrorMessage(result, "Sales orders could not be loaded."),
          );
          setIsLoadingOrders(false);
          return;
        }
        if (!Array.isArray(result) || !result.every(isSalesOrderDetail)) {
          setOrdersError("The sales service returned invalid sales data.");
          setIsLoadingOrders(false);
          return;
        }

        setOrders(result);
        setOrdersError("");
        setIsLoadingOrders(false);
      } catch {
        if (!controller.signal.aborted) {
          setOrdersError("Unable to reach the sales service. Please try again.");
          setIsLoadingOrders(false);
        }
      }
    }

    void loadOrders();
    return () => controller.abort();
  }, [ordersReloadKey]);

  useEffect(() => {
    if (!createSalesOpen) return;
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
  }, [createSalesOpen, optionsReloadKey]);

  useEffect(() => {
    return () => {
      requestControllerRef.current?.abort();
    };
  }, []);

  function retryOrders() {
    setIsLoadingOrders(true);
    setOrdersError("");
    setOrdersReloadKey((value) => value + 1);
  }

  function resetProductFilterState() {
    requestControllerRef.current?.abort();
    requestControllerRef.current = null;
    requestIdRef.current += 1;
    setCategoryId("");
    setSizeId("");
    setCourseId("");
    setGender("");
    setProducts(null);
    setProductsError("");
    setIsLoadingProducts(false);
  }

  function resetSaleForm() {
    setSelectedProducts([]);
    setStudentId("");
    setStudentCourseId("");
    setStudentLastName("");
    setStudentFirstName("");
    setStudentMiddleInitial("");
    setCreateOrderError("");
  }

  function openCreateSales() {
    resetProductFilterState();
    resetSaleForm();
    setCreatedMessage("");
    setOptions(null);
    setOptionsError("");
    setIsLoadingOptions(true);
    setCreateSalesOpen(true);
  }

  function closeCreateSales() {
    setCreateSalesOpen(false);
    setOptions(null);
    setOptionsError("");
    setIsLoadingOptions(false);
    resetProductFilterState();
    resetSaleForm();
  }

  function toggleProductSelection(product: SalesProduct, selected: boolean) {
    setSelectedProducts((current) => {
      if (!selected) {
        return current.filter((item) => item.product.id !== product.id);
      }
      if (current.some((item) => item.product.id === product.id)) {
        return current;
      }
      return [...current, { product, quantity: "1" }];
    });
  }

  function updateSelectedProductQuantity(productId: number, quantity: string) {
    setSelectedProducts((current) =>
      current.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item,
      ),
    );
  }

  function removeSelectedProduct(productId: number) {
    setSelectedProducts((current) =>
      current.filter((item) => item.product.id !== productId),
    );
  }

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
    setProducts(null);
    setProductsError("");
    setCreateOrderError("");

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

  async function createSalesOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isCreatingOrder) return;

    const normalizedStudentId = studentId.trim();
    if (!/^\d+$/.test(normalizedStudentId)) {
      setCreateOrderError("Enter a valid student ID.");
      return;
    }
    const parsedStudentId = Number(normalizedStudentId);
    if (!Number.isSafeInteger(parsedStudentId) || parsedStudentId <= 0) {
      setCreateOrderError("Enter a valid student ID.");
      return;
    }

    const lastName = studentLastName.trim();
    const firstName = studentFirstName.trim();
    const middleInitial = studentMiddleInitial.trim();
    const hasStudentDetails =
      studentCourseId !== "" ||
      lastName !== "" ||
      firstName !== "" ||
      middleInitial !== "";
    if (
      hasStudentDetails &&
      (studentCourseId === "" || lastName === "" || firstName === "")
    ) {
      setCreateOrderError(
        "Enter the course, last name, and first name to create a new student, or leave all student detail fields blank.",
      );
      return;
    }
    if (lastName.length > 100 || firstName.length > 100) {
      setCreateOrderError(
        "Student last name and first name must be 100 characters or fewer.",
      );
      return;
    }
    if (middleInitial.length > 10) {
      setCreateOrderError(
        "Student middle initial must be 10 characters or fewer.",
      );
      return;
    }

    const parsedCourseId = Number(studentCourseId);
    if (
      hasStudentDetails &&
      (!/^\d+$/.test(studentCourseId) ||
        !Number.isSafeInteger(parsedCourseId) ||
        parsedCourseId <= 0)
    ) {
      setCreateOrderError("Select a valid course for the new student.");
      return;
    }

    const items = selectedProducts.map(({ product, quantity }) => ({
      product_id: product.id,
      quantity: Number(quantity),
    }));
    const itemsValid =
      items.length > 0 &&
      items.every(
        (item) =>
          Number.isSafeInteger(item.product_id) &&
          item.product_id > 0 &&
          Number.isSafeInteger(item.quantity) &&
          item.quantity > 0,
      );
    if (!itemsValid) {
      setCreateOrderError(
        "Pick at least one product and enter a positive whole-number quantity for each selected product.",
      );
      return;
    }

    const payload = {
      student_id: parsedStudentId,
      items,
      ...(hasStudentDetails
        ? {
            student: {
              course_id: parsedCourseId,
              last_name: lastName,
              first_name: firstName,
              middle_initial: middleInitial || null,
            },
          }
        : {}),
    };

    setIsCreatingOrder(true);
    setCreateOrderError("");
    try {
      const response = await fetch("/api/sales-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      let result: unknown;
      try {
        result = await response.json();
      } catch {
        setCreateOrderError("The sales service returned an invalid response.");
        return;
      }

      if (response.status === 401) {
        setCreateOrderError("Your session has expired. Please sign in again.");
        return;
      }
      if (!response.ok) {
        const fallback =
          response.status === 409
            ? "The sale conflicts with an existing record."
            : response.status === 422
              ? "Check the student details and sale items, then try again."
              : response.status >= 500
                ? "Unable to create the sale. Please try again."
                : "The sale could not be created.";
        setCreateOrderError(getErrorMessage(result, fallback));
        return;
      }
      if (!isCreatedSalesOrder(result)) {
        setCreateOrderError(
          "The sales service returned invalid sales order data.",
        );
        return;
      }

      closeCreateSales();
      setCreatedMessage(`Sale ${result.reference_number} created successfully.`);
      setIsLoadingOrders(true);
      setOrdersError("");
      setOrdersReloadKey((value) => value + 1);
    } catch {
      setCreateOrderError(
        "Unable to reach the sales service. Please try again.",
      );
    } finally {
      setIsCreatingOrder(false);
    }
  }

  const inputClass =
    "mt-1.5 min-h-11 w-full rounded-lg border border-[#D2D2D7] bg-white px-3 text-sm text-[#1D1D1F] outline-none transition focus:border-[#1D1D1F] focus:ring-2 focus:ring-[#1D1D1F]/10";
  const courseNameById = new Map(
    (options?.courses ?? []).map((course) => [course.id, course.name]),
  );
  const selectedProductMap = new Map(
    selectedProducts.map((item) => [item.product.id, item]),
  );
  const selectedTotal = selectedProducts.reduce(
    (total, { product, quantity }) => {
      const parsedQuantity = Number(quantity);
      const unitPrice = Number(product.unit_price);
      return Number.isFinite(parsedQuantity) &&
        parsedQuantity > 0 &&
        Number.isFinite(unitPrice)
        ? total + parsedQuantity * unitPrice
        : total;
    },
    0,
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

        <div className="mx-auto max-w-[1320px] px-5 py-8 sm:px-8 sm:py-10">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-[0.12em] text-[#86868B]">
                Sales
              </p>
              <h1 className="text-[30px] font-semibold tracking-[-0.045em] sm:text-[34px]">
                Sales / Release
              </h1>
              <p className="mt-2 text-sm text-[#6E6E73]">
                Review recorded sales, or create a sale by picking products from
                the catalog.
              </p>
            </div>
            <button
              type="button"
              onClick={createSalesOpen ? closeCreateSales : openCreateSales}
              disabled={isCreatingOrder}
              className="min-h-11 rounded-lg bg-[#1D1D1F] px-4 text-sm font-medium text-white transition hover:bg-[#3A3A3C] disabled:cursor-wait disabled:opacity-60"
            >
              {createSalesOpen ? "Close" : "Create Sales"}
            </button>
          </div>

          {createdMessage && (
            <div
              role="status"
              className="mt-6 rounded-lg border border-[#C7E6CF] bg-[#F1FAF3] px-4 py-3 text-sm text-[#28633A]"
            >
              {createdMessage}
            </div>
          )}

          {createSalesOpen && (
            <section className="mt-6 overflow-hidden rounded-xl border border-[#E8E8ED] bg-white">
              <div className="border-b border-[#E8E8ED] px-5 py-4 sm:px-6">
                <h2 className="text-base font-semibold">Create Sales</h2>
                <p className="mt-1 text-xs text-[#86868B]">
                  Filter the catalog, pick as many products as you need, then
                  enter the student details. Picked products stay in your sale
                  when you change filters.
                </p>
              </div>

              {isLoadingOptions ? (
                <p className="px-5 py-16 text-center text-sm text-[#86868B]">
                  Loading filter options…
                </p>
              ) : optionsError ? (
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
              ) : options ? (
                <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_360px]">
                  <div className="min-w-0 space-y-5">
                    <form
                      onSubmit={submitFilters}
                      className="rounded-xl border border-[#E8E8ED] p-4 sm:p-5"
                    >
                      <h3 className="text-base font-semibold">
                        Filter products
                      </h3>
                      <p className="mt-1 text-xs text-[#86868B]">
                        Narrow the catalog and press Show products. You can
                        change filters as many times as you need.
                      </p>
                      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <label className="text-sm">
                          <span className="text-[#6E6E73]">Category</span>
                          <select
                            value={categoryId}
                            onChange={(event) =>
                              setCategoryId(event.target.value)
                            }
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
                            onChange={(event) =>
                              setCourseId(event.target.value)
                            }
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
                      <div className="mt-4 flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setCategoryId("");
                            setSizeId("");
                            setCourseId("");
                            setGender("");
                          }}
                          disabled={isLoadingProducts}
                          className="min-h-11 rounded-lg border border-[#D2D2D7] px-4 text-sm font-medium hover:bg-[#F5F5F7] disabled:cursor-wait disabled:opacity-60"
                        >
                          Reset filters
                        </button>
                        <button
                          type="submit"
                          aria-busy={isLoadingProducts}
                          disabled={isLoadingProducts}
                          className="min-h-11 rounded-lg bg-[#1D1D1F] px-5 text-sm font-medium text-white transition hover:bg-[#3A3A3C] disabled:cursor-wait disabled:opacity-60"
                        >
                          {isLoadingProducts ? "Loading…" : "Show products"}
                        </button>
                      </div>
                    </form>

                    <div className="overflow-hidden rounded-xl border border-[#E8E8ED]">
                      <div className="border-b border-[#E8E8ED] px-4 py-4 sm:px-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-base font-semibold">
                            Available products
                          </h3>
                          {products && (
                            <span className="text-xs text-[#86868B]">
                              {products.length}{" "}
                              {products.length === 1
                                ? "product found"
                                : "products found"}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-[#86868B]">
                          Check products to add them to the sale. Changing
                          filters will not remove your picked products.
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
                        <p className="px-5 py-14 text-center text-sm text-[#86868B]">
                          Loading products…
                        </p>
                      ) : products === null ? (
                        <div className="px-5 py-14 text-center">
                          <p className="text-sm font-medium">
                            No products loaded yet
                          </p>
                          <p className="mt-1 text-sm text-[#86868B]">
                            Choose your filters and press Show products to
                            start picking.
                          </p>
                        </div>
                      ) : products.length === 0 ? (
                        <div className="px-5 py-14 text-center">
                          <p className="text-sm font-medium">
                            No products match the selected filters
                          </p>
                          <p className="mt-1 text-sm text-[#86868B]">
                            Try different filters. Your picked products are
                            still kept on the right.
                          </p>
                        </div>
                      ) : (
                        <div className="max-h-[520px] overflow-auto">
                          <table className="w-full min-w-[580px] text-left text-sm">
                            <thead className="sticky top-0 z-10 bg-[#FAFAFB] text-xs font-medium uppercase tracking-wide text-[#86868B]">
                              <tr>
                                <th scope="col" className="px-4 py-3">
                                  Pick
                                </th>
                                <th scope="col" className="px-4 py-3">
                                  Product
                                </th>
                                <th scope="col" className="px-4 py-3">
                                  Details
                                </th>
                                <th scope="col" className="px-4 py-3 text-right">
                                  Unit price
                                </th>
                                <th scope="col" className="px-4 py-3 text-right">
                                  Quantity
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#E8E8ED]">
                              {products.map((product) => {
                                const selectedItem = selectedProductMap.get(
                                  product.id,
                                );
                                const isSelected = selectedItem !== undefined;
                                return (
                                  <tr
                                    key={product.id}
                                    className={
                                      isSelected
                                        ? "bg-[#F5F5F7]"
                                        : "hover:bg-[#FAFAFB]"
                                    }
                                  >
                                    <td className="px-4 py-3">
                                      <input
                                        type="checkbox"
                                        checked={isSelected}
                                        onChange={(event) =>
                                          toggleProductSelection(
                                            product,
                                            event.target.checked,
                                          )
                                        }
                                        aria-label={`Pick ${product.name}`}
                                        className="size-4 cursor-pointer accent-[#1D1D1F]"
                                      />
                                    </td>
                                    <td className="px-4 py-3 font-medium text-[#1D1D1F]">
                                      {product.name}
                                    </td>
                                    <td className="px-4 py-3 text-xs text-[#6E6E73]">
                                      <span className="block">
                                        {product.category.name}
                                      </span>
                                      <span className="mt-0.5 block">
                                        {product.course_id === null
                                          ? "No course"
                                          : courseNameById.get(
                                              product.course_id,
                                            ) ?? "Unknown course"}
                                        {product.size
                                          ? ` · ${product.size.name}`
                                          : ""}
                                        {product.gender
                                          ? ` · ${product.gender}`
                                          : ""}
                                      </span>
                                    </td>
                                    <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums">
                                      {formatCurrency(product.unit_price)}
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                      <input
                                        type="number"
                                        min="1"
                                        step="1"
                                        required={isSelected}
                                        disabled={!isSelected}
                                        value={
                                          selectedItem?.quantity ?? "1"
                                        }
                                        onChange={(event) =>
                                          updateSelectedProductQuantity(
                                            product.id,
                                            event.target.value,
                                          )
                                        }
                                        aria-label={`Quantity for ${product.name}`}
                                        className="min-h-9 w-20 rounded-lg border border-[#D2D2D7] bg-white px-2 text-right text-sm tabular-nums outline-none transition focus:border-[#1D1D1F] focus:ring-2 focus:ring-[#1D1D1F]/10 disabled:bg-[#F5F5F7] disabled:text-[#A1A1A6]"
                                      />
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>

                  <aside className="min-w-0 lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:self-start lg:overflow-y-auto">
                    <form
                      onSubmit={createSalesOrder}
                      className="space-y-5 rounded-xl border border-[#E8E8ED] bg-[#FAFAFB] p-4 sm:p-5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-base font-semibold">
                            Selected products
                          </h3>
                          <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-[#6E6E73] ring-1 ring-[#E8E8ED]">
                            {selectedProducts.length}
                          </span>
                        </div>

                        {selectedProducts.length === 0 ? (
                          <p className="mt-2 text-xs leading-5 text-[#86868B]">
                            No products picked yet. Pick products from the
                            results on the left. Your picks stay here even when
                            you change filters.
                          </p>
                        ) : (
                          <>
                            <div className="mt-3 max-h-[260px] divide-y divide-[#E8E8ED] overflow-y-auto rounded-lg border border-[#E8E8ED] bg-white">
                              {selectedProducts.map(
                                ({ product, quantity }) => {
                                  const parsedQuantity = Number(quantity);
                                  const lineAmount =
                                    parsedQuantity *
                                    Number(product.unit_price);
                                  return (
                                    <div
                                      key={product.id}
                                      className="p-3"
                                    >
                                      <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                          <p className="truncate text-sm font-medium">
                                            {product.name}
                                          </p>
                                          <p className="mt-0.5 text-xs text-[#86868B]">
                                            {product.category.name}
                                            {product.size
                                              ? ` · ${product.size.name}`
                                              : ""}
                                            {product.gender
                                              ? ` · ${product.gender}`
                                              : ""}
                                          </p>
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            removeSelectedProduct(product.id)
                                          }
                                          className="shrink-0 text-xs font-medium text-[#9A3030] hover:underline"
                                        >
                                          Remove
                                        </button>
                                      </div>
                                      <div className="mt-2 flex items-center justify-between gap-2">
                                        <label className="flex items-center gap-2 text-xs text-[#6E6E73]">
                                          Qty
                                          <input
                                            type="number"
                                            min="1"
                                            step="1"
                                            required
                                            value={quantity}
                                            onChange={(event) =>
                                              updateSelectedProductQuantity(
                                                product.id,
                                                event.target.value,
                                              )
                                            }
                                            className="min-h-8 w-20 rounded-lg border border-[#D2D2D7] bg-white px-2 text-right text-sm tabular-nums outline-none transition focus:border-[#1D1D1F] focus:ring-2 focus:ring-[#1D1D1F]/10"
                                          />
                                        </label>
                                        <span className="text-sm font-medium tabular-nums">
                                          {Number.isFinite(parsedQuantity) &&
                                          parsedQuantity > 0
                                            ? formatCurrency(lineAmount)
                                            : "—"}
                                        </span>
                                      </div>
                                    </div>
                                  );
                                },
                              )}
                            </div>
                            <div className="mt-3 flex items-center justify-between border-t border-[#E8E8ED] pt-3">
                              <span className="text-sm text-[#6E6E73]">
                                Total
                              </span>
                              <span className="text-base font-semibold tabular-nums">
                                {formatCurrency(selectedTotal)}
                              </span>
                            </div>
                          </>
                        )}
                      </div>

                      <div className="border-t border-[#E8E8ED] pt-4">
                        <h3 className="text-base font-semibold">
                          Student details
                        </h3>
                        <p className="mt-1 text-xs leading-5 text-[#86868B]">
                          Enter the student ID. If the student does not exist
                          yet, also choose a course and enter the name.
                        </p>
                        <div className="mt-3 grid gap-3 sm:grid-cols-2">
                          <label className="text-sm sm:col-span-2">
                            <span className="text-[#6E6E73]">Student ID</span>
                            <input
                              type="text"
                              inputMode="numeric"
                              required
                              value={studentId}
                              onChange={(event) =>
                                setStudentId(event.target.value)
                              }
                              className={inputClass}
                            />
                          </label>
                          <label className="text-sm sm:col-span-2">
                            <span className="text-[#6E6E73]">Course</span>
                            <select
                              value={studentCourseId}
                              onChange={(event) =>
                                setStudentCourseId(event.target.value)
                              }
                              className={inputClass}
                            >
                              <option value="">Select course</option>
                              {options.courses.map((course) => (
                                <option key={course.id} value={course.id}>
                                  {course.code} — {course.name}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className="text-sm">
                            <span className="text-[#6E6E73]">Last name</span>
                            <input
                              type="text"
                              maxLength={100}
                              value={studentLastName}
                              onChange={(event) =>
                                setStudentLastName(event.target.value)
                              }
                              className={inputClass}
                            />
                          </label>
                          <label className="text-sm">
                            <span className="text-[#6E6E73]">First name</span>
                            <input
                              type="text"
                              maxLength={100}
                              value={studentFirstName}
                              onChange={(event) =>
                                setStudentFirstName(event.target.value)
                              }
                              className={inputClass}
                            />
                          </label>
                          <label className="text-sm">
                            <span className="text-[#6E6E73]">
                              Middle initial
                            </span>
                            <input
                              type="text"
                              maxLength={10}
                              value={studentMiddleInitial}
                              onChange={(event) =>
                                setStudentMiddleInitial(event.target.value)
                              }
                              className={inputClass}
                            />
                          </label>
                        </div>
                      </div>

                      {createOrderError && (
                        <p
                          role="alert"
                          className="rounded-lg bg-[#FCE8E8] px-4 py-3 text-sm text-[#9A3030]"
                        >
                          {createOrderError}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={
                          isCreatingOrder || selectedProducts.length === 0
                        }
                        className="min-h-11 w-full rounded-lg bg-[#1D1D1F] px-4 text-sm font-medium text-white transition hover:bg-[#3A3A3C] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isCreatingOrder ? "Creating sale…" : "Create sale"}
                      </button>
                      {selectedProducts.length === 0 && (
                        <p className="text-center text-xs text-[#86868B]">
                          Pick at least one product to create a sale.
                        </p>
                      )}
                    </form>
                  </aside>
                </div>
              ) : null}
            </section>
          )}

          <section className="mt-6 overflow-hidden rounded-xl border border-[#E8E8ED] bg-white">
            <div className="border-b border-[#E8E8ED] px-5 py-4 sm:px-6">
              <h2 className="text-base font-semibold">Sales orders</h2>
              <p className="mt-1 text-xs text-[#86868B]">
                {isLoadingOrders
                  ? "Loading sales…"
                  : ordersError
                    ? "Unable to load sales."
                    : `${orders.length} ${orders.length === 1 ? "sale" : "sales"} recorded`}
              </p>
            </div>

            {ordersError ? (
              <div className="px-5 py-10 text-center">
                <p role="alert" className="text-sm text-[#9A3030]">
                  {ordersError}
                </p>
                <button
                  type="button"
                  onClick={retryOrders}
                  className="mt-4 rounded-lg border border-[#D2D2D7] px-4 py-2 text-sm font-medium hover:bg-[#F5F5F7]"
                >
                  Try again
                </button>
              </div>
            ) : isLoadingOrders ? (
              <p className="px-5 py-16 text-center text-sm text-[#86868B]">
                Loading sales…
              </p>
            ) : orders.length === 0 ? (
              <div className="px-5 py-16 text-center">
                <p className="text-sm font-medium">No sales yet</p>
                <p className="mt-1 text-sm text-[#86868B]">
                  Click Create Sales to browse products and start a sale.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#E8E8ED]">
                {orders.map((order) => {
                  const itemCount = order.items.reduce(
                    (total, item) => total + item.quantity,
                    0,
                  );
                  return (
                    <details key={order.id} className="group">
                      <summary className="flex cursor-pointer list-none flex-col gap-3 px-5 py-4 hover:bg-[#FAFAFB] sm:flex-row sm:items-center sm:justify-between sm:px-6 [&::-webkit-details-marker]:hidden">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#F5F5F7] text-[11px] font-semibold text-[#6E6E73]">
                            SO
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">
                              Sale {displayReference(order.reference_number)}
                            </p>
                            <p className="mt-1 truncate text-xs text-[#86868B]">
                              {studentName(order.student)} ·{" "}
                              {formatDate(order.created_at)}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 pl-12 sm:pl-0">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${statusStyle(order.payment_status)}`}
                          >
                            {formatStatus(order.payment_status)}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${statusStyle(order.fulfillment_status)}`}
                          >
                            {formatStatus(order.fulfillment_status)}
                          </span>
                          <span className="text-xs text-[#6E6E73]">
                            {itemCount} {itemCount === 1 ? "unit" : "units"}
                          </span>
                          <span className="text-sm font-semibold">
                            {formatCurrency(order.total_amount)}
                          </span>
                          <span
                            aria-hidden="true"
                            className="text-[#86868B] transition-transform group-open:rotate-180"
                          >
                            ↓
                          </span>
                        </div>
                      </summary>
                      <div className="border-t border-[#E8E8ED] bg-[#FAFAFB] px-5 py-4 sm:px-6">
                        <div className="mb-3 grid gap-2 text-xs text-[#6E6E73] sm:grid-cols-2 lg:grid-cols-3">
                          <p>
                            Reference:{" "}
                            <span className="font-mono text-[#1D1D1F]">
                              {order.reference_number}
                            </span>
                          </p>
                          <p>
                            Student:{" "}
                            <span className="font-medium text-[#1D1D1F]">
                              {studentName(order.student)}
                            </span>{" "}
                            (#{order.student.student_id})
                          </p>
                          <p>
                            Created by:{" "}
                            <span className="font-medium text-[#1D1D1F]">
                              {order.creator.display_name}
                            </span>
                          </p>
                          <p>Created: {formatDate(order.created_at)}</p>
                          <p>Updated: {formatDate(order.updated_at)}</p>
                          <p>Paid: {formatDate(order.paid_at)}</p>
                          <p>Released: {formatDate(order.released_at)}</p>
                        </div>
                        <div className="overflow-x-auto rounded-lg border border-[#E8E8ED] bg-white">
                          <table className="w-full min-w-[760px] text-left text-sm">
                            <thead className="bg-[#F5F5F7] text-xs text-[#6E6E73]">
                              <tr>
                                <th className="px-4 py-3 font-medium">
                                  Product
                                </th>
                                <th className="px-4 py-3 font-medium">
                                  Course
                                </th>
                                <th className="px-4 py-3 font-medium">Size</th>
                                <th className="px-4 py-3 font-medium">
                                  Gender
                                </th>
                                <th className="px-4 py-3 text-right font-medium">
                                  Quantity
                                </th>
                                <th className="px-4 py-3 text-right font-medium">
                                  Unit price
                                </th>
                                <th className="px-4 py-3 text-right font-medium">
                                  Amount
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#E8E8ED]">
                              {order.items.map((item) => (
                                <tr key={item.id}>
                                  <td className="px-4 py-3 font-medium">
                                    {item.product_name_snapshot}
                                    {item.sku_snapshot && (
                                      <span className="ml-2 text-xs font-normal text-[#86868B]">
                                        {item.sku_snapshot}
                                      </span>
                                    )}
                                  </td>
                                  <td className="px-4 py-3 text-[#454548]">
                                    {item.course_snapshot ?? "—"}
                                  </td>
                                  <td className="px-4 py-3 text-[#454548]">
                                    {item.size_snapshot ?? "—"}
                                  </td>
                                  <td className="px-4 py-3 text-[#454548]">
                                    {item.gender_snapshot ?? "—"}
                                  </td>
                                  <td className="px-4 py-3 text-right tabular-nums">
                                    {item.quantity}
                                  </td>
                                  <td className="px-4 py-3 text-right tabular-nums">
                                    {formatCurrency(item.unit_price_snapshot)}
                                  </td>
                                  <td className="px-4 py-3 text-right font-medium tabular-nums">
                                    {formatCurrency(item.amount)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </details>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
