"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";

type OrderableProduct = {
  id: number;
  category_id: number;
  course_id: number | null;
  name: string;
  description: string | null;
  gender: string | null;
  size_id: number | null;
  unit_price: string | number;
  category: { id: number; name: string; description: string | null };
};

type StockOrderProduct = {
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

type StockOrderItem = {
  id: number;
  stock_order_id: string;
  product_id: number;
  ordered_quantity: number;
  received_quantity: number;
  remaining_quantity: number;
  unit_cost: string | number;
  created_at: string;
  product: StockOrderProduct;
};

type StockReceiptItem = {
  id: number;
  stock_receipt_id: string;
  stock_order_item_id: number;
  received_quantity: number;
  created_at: string;
};

type StockReceipt = {
  id: string;
  stock_order_id: string;
  reference_number: string | null;
  received_by: string;
  received_at: string;
  notes: string | null;
  created_at: string;
  items: StockReceiptItem[];
};

type StockOrder = {
  id: string;
  reference_number: string;
  created_by: string;
  status: string;
  ordered_at: string;
  updated_at: string;
  items: StockOrderItem[];
  receipts: StockReceipt[];
};

type DraftItem = {
  key: number;
  productId: string;
  quantity: string;
  unitCost: string;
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

function isOrderableProduct(value: unknown): value is OrderableProduct {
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
    isRecord(value.category) &&
    typeof value.category.id === "number" &&
    typeof value.category.name === "string" &&
    (typeof value.category.description === "string" ||
      value.category.description === null)
  );
}

function isStockOrderProduct(value: unknown): value is StockOrderProduct {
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
    typeof value.is_active === "boolean"
  );
}

function isStockOrderItem(value: unknown): value is StockOrderItem {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    Number.isInteger(value.id) &&
    typeof value.stock_order_id === "string" &&
    typeof value.product_id === "number" &&
    Number.isInteger(value.product_id) &&
    typeof value.ordered_quantity === "number" &&
    Number.isInteger(value.ordered_quantity) &&
    typeof value.received_quantity === "number" &&
    Number.isInteger(value.received_quantity) &&
    typeof value.remaining_quantity === "number" &&
    Number.isInteger(value.remaining_quantity) &&
    isDecimal(value.unit_cost) &&
    typeof value.created_at === "string" &&
    isStockOrderProduct(value.product)
  );
}

function isStockReceiptItem(value: unknown): value is StockReceiptItem {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    Number.isInteger(value.id) &&
    typeof value.stock_receipt_id === "string" &&
    typeof value.stock_order_item_id === "number" &&
    Number.isInteger(value.stock_order_item_id) &&
    typeof value.received_quantity === "number" &&
    Number.isInteger(value.received_quantity) &&
    typeof value.created_at === "string"
  );
}

function isStockReceipt(value: unknown): value is StockReceipt {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.stock_order_id === "string" &&
    (typeof value.reference_number === "string" ||
      value.reference_number === null) &&
    typeof value.received_by === "string" &&
    typeof value.received_at === "string" &&
    (typeof value.notes === "string" || value.notes === null) &&
    typeof value.created_at === "string" &&
    Array.isArray(value.items) &&
    value.items.every(isStockReceiptItem)
  );
}

function isStockOrder(value: unknown): value is StockOrder {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.reference_number === "string" &&
    typeof value.created_by === "string" &&
    typeof value.status === "string" &&
    typeof value.ordered_at === "string" &&
    typeof value.updated_at === "string" &&
    Array.isArray(value.items) &&
    value.items.every(isStockOrderItem) &&
    Array.isArray(value.receipts) &&
    value.receipts.every(isStockReceipt)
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

function formatDate(value: string): string {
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

function statusStyle(status: string): string {
  const normalized = status.toLocaleLowerCase();
  if (normalized.includes("cancel") || normalized.includes("reject")) {
    return "bg-[#FCE8E8] text-[#9A3030]";
  }
  if (normalized.includes("complete") || normalized.includes("receive")) {
    return "bg-[#E8F4EA] text-[#28633A]";
  }
  return "bg-[#FFF3D9] text-[#815B13]";
}

function newDraftItem(key: number): DraftItem {
  return { key, productId: "", quantity: "1", unitCost: "" };
}

export default function StockOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<StockOrder[]>([]);
  const [products, setProducts] = useState<OrderableProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [draftItems, setDraftItems] = useState<DraftItem[]>([newDraftItem(1)]);
  const [nextDraftKey, setNextDraftKey] = useState(2);
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [pendingDeactivation, setPendingDeactivation] =
    useState<StockOrder | null>(null);
  const [deactivatingId, setDeactivatingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const [receivingOrder, setReceivingOrder] = useState<StockOrder | null>(null);
  const [receiptQuantities, setReceiptQuantities] = useState<
    Record<number, string>
  >({});
  const [receiptNotes, setReceiptNotes] = useState("");
  const [receiptIdempotencyKey, setReceiptIdempotencyKey] = useState("");
  const [receiptError, setReceiptError] = useState("");
  const [isReceiving, setIsReceiving] = useState(false);

  const loadData = useCallback(async (signal?: AbortSignal) => {
    setLoadError("");
    try {
      const [ordersResponse, productsResponse] = await Promise.all([
        fetch("/api/stock-orders", { signal }),
        fetch("/api/stock-orders/available-products", { signal }),
      ]);
      const [ordersResult, productsResult]: unknown[] = await Promise.all([
        ordersResponse.json(),
        productsResponse.json(),
      ]);

      if (ordersResponse.status === 401 || productsResponse.status === 401) {
        router.replace("/login?error=session");
        router.refresh();
        return;
      }
      if (!ordersResponse.ok) {
        setLoadError(
          getErrorMessage(ordersResult, "Stock orders could not be loaded."),
        );
        return;
      }
      if (!productsResponse.ok) {
        setLoadError(
          getErrorMessage(
            productsResult,
            "Orderable products could not be loaded.",
          ),
        );
        return;
      }
      if (
        !Array.isArray(ordersResult) ||
        !ordersResult.every(isStockOrder) ||
        !Array.isArray(productsResult) ||
        !productsResult.every(isOrderableProduct)
      ) {
        setLoadError("The stock order service returned invalid data.");
        return;
      }

      setOrders(ordersResult);
      setProducts(productsResult);
    } catch {
      if (!signal?.aborted) {
        setLoadError("Unable to reach the stock order service. Please try again.");
      }
    } finally {
      if (!signal?.aborted) setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const controller = new AbortController();
    async function initializeStockOrders() {
      await loadData(controller.signal);
    }
    void initializeStockOrders();
    return () => controller.abort();
  }, [loadData]);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return orders;
    return orders.filter((order) =>
      `${order.reference_number} ${order.status}`
        .toLocaleLowerCase()
        .includes(query),
    );
  }, [orders, search]);

  const openOrders = orders.filter(
    ({ status }) =>
      !status.toLocaleLowerCase().includes("complete") &&
      !status.toLocaleLowerCase().includes("cancel") &&
      !status.toLocaleLowerCase().includes("receive"),
  ).length;
  const totalItems = orders.reduce(
    (total, order) =>
      total +
      order.items.reduce((orderTotal, item) => orderTotal + item.ordered_quantity, 0),
    0,
  );

  function updateDraftItem(
    key: number,
    update: Partial<Omit<DraftItem, "key">>,
  ) {
    setDraftItems((current) =>
      current.map((item) =>
        item.key === key ? { ...item, ...update } : item,
      ),
    );
  }

  function openCreateForm() {
    setDraftItems([newDraftItem(nextDraftKey)]);
    setNextDraftKey((current) => current + 1);
    setFormError("");
    setFormOpen(true);
  }

  function openReceiveForm(order: StockOrder) {
    setReceiptQuantities({});
    setReceiptNotes("");
    setReceiptError("");
    setReceiptIdempotencyKey(crypto.randomUUID());
    setReceivingOrder(order);
  }

  async function receiveOrderItems(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!receivingOrder || isReceiving) return;

    const items = Object.entries(receiptQuantities)
      .filter(([, quantity]) => quantity.trim() !== "")
      .map(([itemId, quantity]) => ({
        stock_order_item_id: Number(itemId),
        received_quantity: Number(quantity),
      }));
    if (
      items.length === 0 ||
      items.some(
        ({ stock_order_item_id, received_quantity }) =>
          !Number.isSafeInteger(stock_order_item_id) ||
          !Number.isSafeInteger(received_quantity) ||
          received_quantity <= 0 ||
          received_quantity >
            (receivingOrder.items.find(({ id }) => id === stock_order_item_id)
              ?.remaining_quantity ?? 0),
      )
    ) {
      setReceiptError(
        "Enter a positive quantity no greater than the remaining quantity for at least one item.",
      );
      return;
    }

    setReceiptError("");
    setIsReceiving(true);
    try {
      const response = await fetch(
        `/api/stock-orders/${encodeURIComponent(receivingOrder.id)}/receipts`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Idempotency-Key": receiptIdempotencyKey,
          },
          body: JSON.stringify({
            items,
            notes: receiptNotes.trim() || null,
          }),
        },
      );

      let result: unknown;
      try {
        result = await response.json();
      } catch {
        setReceiptError("The stock order service returned an invalid response.");
        return;
      }
      if (response.status === 401) {
        router.replace("/login?error=session");
        router.refresh();
        return;
      }
      if (!response.ok) {
        setReceiptError(
          getErrorMessage(result, "The stock order could not be received."),
        );
        return;
      }
      if (!isStockReceipt(result)) {
        setReceiptError("The stock order service returned invalid receipt data.");
        return;
      }

      setReceivingOrder(null);
      setIsLoading(true);
      await loadData();
    } catch {
      setReceiptError("Unable to reach the stock order service. Please try again.");
    } finally {
      setIsReceiving(false);
    }
  }

  async function createOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;

    const items = draftItems.map((item) => ({
      product_id: Number(item.productId),
      ordered_quantity: Number(item.quantity),
      unit_cost: item.unitCost.trim(),
    }));
    if (
      items.some(
        (item) =>
          !Number.isSafeInteger(item.product_id) ||
          item.product_id <= 0 ||
          !Number.isSafeInteger(item.ordered_quantity) ||
          item.ordered_quantity <= 0 ||
          !/^\d{1,8}(\.\d{1,2})?$/.test(item.unit_cost),
      )
    ) {
      setFormError("Choose a product, quantity, and valid unit cost for every item.");
      return;
    }
    if (new Set(items.map(({ product_id }) => product_id)).size !== items.length) {
      setFormError("Each product can only be added once to an order.");
      return;
    }

    setFormError("");
    setIsSaving(true);
    try {
      const response = await fetch("/api/stock-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });

      let result: unknown;
      try {
        result = await response.json();
      } catch {
        setFormError("The stock order service returned an invalid response.");
        return;
      }
      if (response.status === 401) {
        router.replace("/login?error=session");
        router.refresh();
        return;
      }
      if (!response.ok) {
        setFormError(getErrorMessage(result, "The stock order could not be created."));
        return;
      }

      setFormOpen(false);
      setIsLoading(true);
      await loadData();
    } catch {
      setFormError("Unable to reach the stock order service. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  async function deactivateOrder() {
    if (!pendingDeactivation || deactivatingId !== null) return;
    const order = pendingDeactivation;
    setActionError("");
    setDeactivatingId(order.id);
    try {
      const response = await fetch(
        `/api/stock-orders/${encodeURIComponent(order.id)}`,
        { method: "DELETE" },
      );
      let result: unknown;
      try {
        result = await response.json();
      } catch {
        setActionError("The stock order service returned an invalid response.");
        return;
      }
      if (response.status === 401) {
        router.replace("/login?error=session");
        router.refresh();
        return;
      }
      if (!response.ok) {
        setActionError(
          getErrorMessage(result, "The stock order could not be deactivated."),
        );
        return;
      }
      if (!isRecord(result) || typeof result.detail !== "string") {
        setActionError("The stock order service returned an invalid response.");
        return;
      }

      setOrders((current) => current.filter(({ id }) => id !== order.id));
      setPendingDeactivation(null);
    } catch {
      setActionError("Unable to reach the stock order service. Please try again.");
    } finally {
      setDeactivatingId(null);
    }
  }

  return (
    <div className="flex min-h-screen bg-[#F8F8F9] text-[#1D1D1F]">
      <aside className="hidden w-60 shrink-0 border-r border-[#E8E8ED] bg-white px-4 py-6 md:flex md:flex-col">
        <Link href="/dashboard" className="mb-9 px-3 text-sm font-medium">
          Uniform Inventory
        </Link>
        <nav aria-label="Main navigation" className="space-y-1">
          {navigationItems.map((item) => {
            const active = item.href === "/stock-orders";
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
            <span className="font-medium text-[#1D1D1F]">Stock Orders</span>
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
                Purchasing
              </p>
              <h1 className="text-[30px] font-semibold tracking-[-0.045em] sm:text-[34px]">
                Stock orders
              </h1>
              <p className="mt-2 text-sm text-[#6E6E73]">
                Create and track orders for your orderable products.
              </p>
            </div>
            <button
              type="button"
              onClick={formOpen ? () => setFormOpen(false) : openCreateForm}
              disabled={products.length === 0 && !formOpen}
              className="min-h-11 rounded-lg bg-[#1D1D1F] px-4 text-sm font-medium text-white transition hover:bg-[#3A3A3C] disabled:cursor-not-allowed disabled:bg-[#A1A1A6]"
            >
              {formOpen ? "Close form" : "Create stock order"}
            </button>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <section className="rounded-xl border border-[#E8E8ED] bg-white p-5">
              <p className="text-sm text-[#6E6E73]">Total orders</p>
              <p className="mt-2 text-2xl font-semibold">
                {isLoading ? "—" : orders.length}
              </p>
            </section>
            <section className="rounded-xl border border-[#E8E8ED] bg-white p-5">
              <p className="text-sm text-[#6E6E73]">Open orders</p>
              <p className="mt-2 text-2xl font-semibold">
                {isLoading ? "—" : openOrders}
              </p>
            </section>
            <section className="rounded-xl border border-[#E8E8ED] bg-white p-5">
              <p className="text-sm text-[#6E6E73]">Units ordered</p>
              <p className="mt-2 text-2xl font-semibold">
                {isLoading ? "—" : totalItems.toLocaleString()}
              </p>
            </section>
          </div>

          {formOpen && (
            <section className="mt-6 rounded-xl border border-[#E8E8ED] bg-white">
              <div className="border-b border-[#E8E8ED] px-5 py-4 sm:px-6">
                <h2 className="text-base font-semibold">New stock order</h2>
                <p className="mt-1 text-xs text-[#86868B]">
                  Add each product once. Unit cost is the price per item.
                </p>
              </div>
              <form onSubmit={createOrder} className="space-y-4 p-5 sm:p-6">
                {draftItems.map((item, index) => {
                  const selectedIds = new Set(
                    draftItems
                      .filter((draft) => draft.key !== item.key)
                      .map((draft) => Number(draft.productId)),
                  );
                  return (
                    <div
                      key={item.key}
                      className="grid gap-3 rounded-lg border border-[#E8E8ED] p-4 sm:grid-cols-[minmax(0,2fr)_minmax(110px,0.8fr)_minmax(140px,1fr)_auto] sm:items-end"
                    >
                      <label className="text-sm">
                        <span className="text-[#6E6E73]">Product</span>
                        <select
                          required
                          value={item.productId}
                          onChange={(event) => {
                            const product = products.find(
                              ({ id }) => String(id) === event.target.value,
                            );
                            updateDraftItem(item.key, {
                              productId: event.target.value,
                              unitCost: product ? String(product.unit_price) : "",
                            });
                          }}
                          className="mt-1.5 min-h-11 w-full rounded-lg border border-[#D2D2D7] bg-white px-3 text-sm outline-none focus:border-[#1D1D1F] focus:ring-2 focus:ring-[#1D1D1F]/10"
                        >
                          <option value="">Select a product</option>
                          {products.map((product) => (
                            <option
                              key={product.id}
                              value={product.id}
                              disabled={selectedIds.has(product.id)}
                            >
                              {product.name} · {product.category.name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="text-sm">
                        <span className="text-[#6E6E73]">Quantity</span>
                        <input
                          type="number"
                          min="1"
                          step="1"
                          required
                          value={item.quantity}
                          onChange={(event) =>
                            updateDraftItem(item.key, { quantity: event.target.value })
                          }
                          className="mt-1.5 min-h-11 w-full rounded-lg border border-[#D2D2D7] px-3 text-sm outline-none focus:border-[#1D1D1F] focus:ring-2 focus:ring-[#1D1D1F]/10"
                        />
                      </label>
                      <label className="text-sm">
                        <span className="text-[#6E6E73]">Unit cost (PHP)</span>
                        <input
                          type="number"
                          min="0"
                          max="99999999.99"
                          step="0.01"
                          required
                          value={item.unitCost}
                          onChange={(event) =>
                            updateDraftItem(item.key, { unitCost: event.target.value })
                          }
                          className="mt-1.5 min-h-11 w-full rounded-lg border border-[#D2D2D7] px-3 text-sm outline-none focus:border-[#1D1D1F] focus:ring-2 focus:ring-[#1D1D1F]/10"
                        />
                      </label>
                      <button
                        type="button"
                        aria-label={`Remove item ${index + 1}`}
                        disabled={draftItems.length === 1}
                        onClick={() =>
                          setDraftItems((current) =>
                            current.filter(({ key }) => key !== item.key),
                          )
                        }
                        className="min-h-11 rounded-lg px-3 text-sm text-[#9A3030] hover:bg-[#FCE8E8] disabled:cursor-not-allowed disabled:text-[#A1A1A6] disabled:hover:bg-transparent"
                      >
                        Remove
                      </button>
                    </div>
                  );
                })}

                {formError && (
                  <p role="alert" className="rounded-lg bg-[#FCE8E8] px-4 py-3 text-sm text-[#9A3030]">
                    {formError}
                  </p>
                )}

                <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      setDraftItems((current) => [
                        ...current,
                        newDraftItem(nextDraftKey),
                      ]);
                      setNextDraftKey((current) => current + 1);
                    }}
                    disabled={draftItems.length >= products.length}
                    className="min-h-10 rounded-lg border border-[#D2D2D7] px-3 text-sm font-medium hover:bg-[#F5F5F7] disabled:cursor-not-allowed disabled:text-[#A1A1A6]"
                  >
                    Add another product
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="min-h-11 rounded-lg bg-[#1D1D1F] px-5 text-sm font-medium text-white hover:bg-[#3A3A3C] disabled:cursor-wait disabled:opacity-60"
                  >
                    {isSaving ? "Creating order…" : "Create order"}
                  </button>
                </div>
              </form>
            </section>
          )}

          <section className="mt-6 overflow-hidden rounded-xl border border-[#E8E8ED] bg-white">
            <div className="flex flex-col gap-4 border-b border-[#E8E8ED] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold">Order history</h2>
                <p className="mt-1 text-xs text-[#86868B]">
                  Review order status, products, quantities, and costs.
                </p>
              </div>
              <label className="text-sm">
                <span className="sr-only">Search stock orders</span>
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search reference or status"
                  className="min-h-10 w-full rounded-lg border border-[#D2D2D7] px-3 text-sm outline-none placeholder:text-[#86868B] focus:border-[#1D1D1F] focus:ring-2 focus:ring-[#1D1D1F]/10 sm:w-64"
                />
              </label>
            </div>

            {loadError ? (
              <div className="px-5 py-10 text-center">
                <p role="alert" className="text-sm text-[#9A3030]">{loadError}</p>
                <button
                  type="button"
                  onClick={() => {
                    setIsLoading(true);
                    void loadData();
                  }}
                  className="mt-4 rounded-lg border border-[#D2D2D7] px-4 py-2 text-sm font-medium hover:bg-[#F5F5F7]"
                >
                  Try again
                </button>
              </div>
            ) : isLoading ? (
              <div className="px-5 py-12 text-center text-sm text-[#86868B]">
                Loading stock orders…
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="px-5 py-12 text-center">
                <p className="text-sm font-medium">
                  {orders.length === 0 ? "No stock orders yet" : "No matching orders"}
                </p>
                <p className="mt-1 text-sm text-[#86868B]">
                  {orders.length === 0
                    ? products.length > 0
                      ? "Create your first order to get started."
                      : "There are no orderable products available right now."
                    : "Try searching by a different reference or status."}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#E8E8ED]">
                {filteredOrders.map((order) => {
                  const orderTotal = order.items.reduce(
                    (total, item) =>
                      total + Number(item.unit_cost) * item.ordered_quantity,
                    0,
                  );
                  const itemCount = order.items.reduce(
                    (total, item) => total + item.ordered_quantity,
                    0,
                  );
                  return (
                    <details key={order.id} className="group">
                      <summary className="flex cursor-pointer list-none flex-col gap-3 px-5 py-4 hover:bg-[#FAFAFB] sm:flex-row sm:items-center sm:justify-between sm:px-6 [&::-webkit-details-marker]:hidden">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#F5F5F7] text-[11px] font-semibold text-[#6E6E73]">
                            PO
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">
                              Order {displayReference(order.reference_number)}
                            </p>
                            <p className="mt-1 text-xs text-[#86868B]">
                              {formatDate(order.ordered_at)}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 pl-12 sm:pl-0">
                          <span className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${statusStyle(order.status)}`}>
                            {order.status.replaceAll("_", " ")}
                          </span>
                          <span className="text-xs text-[#6E6E73]">
                            {itemCount} {itemCount === 1 ? "unit" : "units"}
                          </span>
                          <span className="text-sm font-semibold">
                            {formatCurrency(orderTotal)}
                          </span>
                          <span aria-hidden="true" className="text-[#86868B] transition-transform group-open:rotate-180">
                            ↓
                          </span>
                        </div>
                      </summary>
                      <div className="border-t border-[#E8E8ED] bg-[#FAFAFB] px-5 py-4 sm:px-6">
                        <div className="mb-3 grid gap-2 text-xs text-[#6E6E73] sm:grid-cols-2">
                          <p>
                            Reference:{" "}
                            <span className="font-mono text-[#1D1D1F]">
                              {order.reference_number}
                            </span>
                          </p>
                          <p>Last updated: {formatDate(order.updated_at)}</p>
                        </div>
                        <div className="overflow-x-auto rounded-lg border border-[#E8E8ED] bg-white">
                          <table className="w-full min-w-[760px] text-left text-sm">
                            <thead className="bg-[#F5F5F7] text-xs text-[#6E6E73]">
                              <tr>
                                <th className="px-4 py-3 font-medium">Product</th>
                                <th className="px-4 py-3 text-right font-medium">Ordered</th>
                                <th className="px-4 py-3 text-right font-medium">Received</th>
                                <th className="px-4 py-3 text-right font-medium">Remaining</th>
                                <th className="px-4 py-3 text-right font-medium">Unit cost</th>
                                <th className="px-4 py-3 text-right font-medium">Line total</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#E8E8ED]">
                              {order.items.map((item) => (
                                <tr key={item.id}>
                                  <td className="px-4 py-3 font-medium">
                                    {item.product.name}
                                    <span className="ml-2 text-xs font-normal text-[#86868B]">
                                      {item.product.gender ?? ""}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3 text-right tabular-nums">
                                    {item.ordered_quantity}
                                  </td>
                                  <td className="px-4 py-3 text-right tabular-nums">
                                    {item.received_quantity}
                                  </td>
                                  <td className="px-4 py-3 text-right tabular-nums">
                                    {item.remaining_quantity}
                                  </td>
                                  <td className="px-4 py-3 text-right tabular-nums">
                                    {formatCurrency(item.unit_cost)}
                                  </td>
                                  <td className="px-4 py-3 text-right font-medium tabular-nums">
                                    {formatCurrency(
                                      Number(item.unit_cost) * item.ordered_quantity,
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        {order.receipts.length > 0 && (
                          <section className="mt-5">
                            <h3 className="text-sm font-semibold">Receipt history</h3>
                            <div className="mt-2 divide-y divide-[#E8E8ED] rounded-lg border border-[#E8E8ED] bg-white">
                              {order.receipts.map((receipt) => (
                                <article key={receipt.id} className="px-4 py-3">
                                  <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                                    <p className="text-sm font-medium">
                                      {receipt.reference_number
                                        ? `Receipt ${receipt.reference_number}`
                                        : "Stock receipt"}
                                    </p>
                                    <p className="text-xs text-[#86868B]">
                                      {formatDate(receipt.received_at)}
                                    </p>
                                  </div>
                                  <ul className="mt-2 space-y-1 text-xs text-[#6E6E73]">
                                    {receipt.items.map((receiptItem) => (
                                      <li key={receiptItem.id}>
                                        {order.items.find(
                                          ({ id }) =>
                                            id === receiptItem.stock_order_item_id,
                                        )?.product.name ?? "Order item"}
                                        {" · "}
                                        {receiptItem.received_quantity} received
                                      </li>
                                    ))}
                                  </ul>
                                  {receipt.notes && (
                                    <p className="mt-2 text-xs text-[#6E6E73]">
                                      Notes: {receipt.notes}
                                    </p>
                                  )}
                                </article>
                              ))}
                            </div>
                          </section>
                        )}
                        <div className="mt-4 flex flex-wrap justify-end gap-3">
                          {order.items.some(({ remaining_quantity }) => remaining_quantity > 0) && (
                            <button
                              type="button"
                              onClick={() => openReceiveForm(order)}
                              className="min-h-10 rounded-lg bg-[#1D1D1F] px-4 text-sm font-medium text-white hover:bg-[#3A3A3C]"
                            >
                              Receive items
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setActionError("");
                              setPendingDeactivation(order);
                            }}
                            className="min-h-10 rounded-lg border border-[#E5B8B8] px-4 text-sm font-medium text-[#9A3030] hover:bg-[#FCE8E8]"
                          >
                            Deactivate order
                          </button>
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
      {receivingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D1D1F]/35 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="receive-order-title"
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-[0_24px_80px_rgba(0,0,0,0.16)]"
          >
            <h2 id="receive-order-title" className="text-lg font-semibold">
              Receive stock order
            </h2>
            <p className="mt-1 text-sm text-[#6E6E73]">
              Enter the quantities received now. Remaining quantities can be received later.
            </p>
            <form onSubmit={receiveOrderItems} className="mt-5 space-y-4">
              <div className="space-y-3">
                {receivingOrder.items
                  .filter(({ remaining_quantity }) => remaining_quantity > 0)
                  .map((item) => (
                    <label
                      key={item.id}
                      className="grid gap-1 text-sm sm:grid-cols-[minmax(0,1fr)_150px] sm:items-center"
                    >
                      <span>
                        <span className="block font-medium">{item.product.name}</span>
                        <span className="text-xs text-[#86868B]">
                          {item.remaining_quantity} remaining
                        </span>
                      </span>
                      <input
                        type="number"
                        min="1"
                        max={item.remaining_quantity}
                        step="1"
                        value={receiptQuantities[item.id] ?? ""}
                        onChange={(event) => {
                          setReceiptQuantities((current) => ({
                            ...current,
                            [item.id]: event.target.value,
                          }));
                          setReceiptIdempotencyKey(crypto.randomUUID());
                        }}
                        aria-label={`Quantity received for ${item.product.name}`}
                        placeholder="Quantity received"
                        className="min-h-10 rounded-lg border border-[#D2D2D7] px-3 text-sm outline-none focus:border-[#1D1D1F] focus:ring-2 focus:ring-[#1D1D1F]/10"
                      />
                    </label>
                  ))}
              </div>
              <label className="block text-sm">
                <span className="text-[#6E6E73]">Notes (optional)</span>
                <textarea
                  value={receiptNotes}
                  onChange={(event) => {
                    setReceiptNotes(event.target.value);
                    setReceiptIdempotencyKey(crypto.randomUUID());
                  }}
                  rows={3}
                  className="mt-1.5 w-full rounded-lg border border-[#D2D2D7] px-3 py-2 text-sm outline-none focus:border-[#1D1D1F] focus:ring-2 focus:ring-[#1D1D1F]/10"
                />
              </label>
              {receiptError && (
                <p
                  role="alert"
                  className="rounded-lg bg-[#FCE8E8] px-4 py-3 text-sm text-[#9A3030]"
                >
                  {receiptError}
                </p>
              )}
              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setReceivingOrder(null)}
                  disabled={isReceiving}
                  className="min-h-10 rounded-lg border border-[#D2D2D7] px-4 text-sm font-medium hover:bg-[#F8F8F9] disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isReceiving}
                  className="min-h-10 rounded-lg bg-[#1D1D1F] px-4 text-sm font-medium text-white hover:bg-[#3A3A3C] disabled:opacity-60"
                >
                  {isReceiving ? "Recording receipt…" : "Record receipt"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
      {pendingDeactivation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D1D1F]/35 p-4">
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="deactivate-order-title"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-[0_24px_80px_rgba(0,0,0,0.16)]"
          >
            <h2 id="deactivate-order-title" className="text-lg font-semibold">
              Deactivate stock order?
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#6E6E73]">
              Order{" "}
              <span className="font-medium text-[#1D1D1F]">
                {displayReference(pendingDeactivation.reference_number)}
              </span>{" "}
              will be deactivated and removed from the active order list.
            </p>
            {actionError && (
              <p
                role="alert"
                className="mt-4 rounded-lg border border-[#F2C6C6] bg-[#FFF6F6] p-3 text-sm text-[#8A2525]"
              >
                {actionError}
              </p>
            )}
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setPendingDeactivation(null)}
                disabled={deactivatingId !== null}
                className="min-h-10 rounded-lg border border-[#D2D2D7] px-4 text-sm font-medium hover:bg-[#F8F8F9] disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void deactivateOrder()}
                disabled={deactivatingId !== null}
                className="min-h-10 rounded-lg bg-[#9A3030] px-4 text-sm font-medium text-white hover:bg-[#7E2525] disabled:opacity-60"
              >
                {deactivatingId === pendingDeactivation.id
                  ? "Deactivating…"
                  : "Deactivate order"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
