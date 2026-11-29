"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import DashboardLayout from "@/components/Dashboard/DashboardLayout";
import { useAuth } from "@/context/AuthContext";
import { getOrderById, updateMyOrder } from "@/services/orderService";
import {
  ArrowLeft,
  AlertTriangle,
  Calculator,
  FileText,
  Loader2,
  Minus,
  Package,
  Plus,
  Save,
  Trash2,
  User,
  Wallet,
  X,
} from "lucide-react";
import toast from "react-hot-toast";

/* ──────────────────────── Constants ──────────────────────── */
const EMPTY_CUSTOMER = {
  name: "",
  email: "",
  phone: "",
  companyName: "",
  address: "",
  state: "",
  city: "",
  zone: "",
  zipCode: "",
  addressOptional: "",
  notes: "",
  whatsappNumber: "",
};

const EMPTY_INVOICE_META = {
  invoiceIssueDate: "",
  invoiceValidityDate: "",
  paymentTerms: "",
  productionTime: "",
  portOfLoading: "",
  deliveryAddress: "",
  incoterms: "",
  bankDetails: "",
};

const EMPTY_MANUAL_ITEM = {
  productId: "",
  name: "",
  title: "",
  brand: "",
  pattern: "",
  size: "",
  ply: "",
  quantity: 1,
  unitPrice: 0,
  discount: 0,
  lineTotal: 0,
  image: "",
};

/* ──────────────────────── Helpers ──────────────────────── */
const toSafeNumber = (value) => {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "string") {
    const cleaned = value.replace(/[^0-9.-]/g, "");
    const numeric = Number(cleaned);
    return Number.isFinite(numeric) ? numeric : 0;
  }
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : 0;
};

const normalizeNonNegative = (value) => {
  const raw = String(value ?? "").trim();
  if (!raw) return 0;
  const cleaned = raw.replace(/[^0-9.]/g, "");
  if (!cleaned) return 0;
  const [intPart = "", decPart] = cleaned.split(".");
  const normalizedInt = intPart.replace(/^0+(?=\d)/, "") || "0";
  const normalized =
    decPart !== undefined ? `${normalizedInt}.${decPart}` : normalizedInt;
  return toSafeNumber(normalized);
};

const normalizePositive = (value) => {
  const raw = String(value ?? "").trim();
  if (!raw) return 0;
  const cleaned = raw.replace(/[^0-9]/g, "").replace(/^0+(?=\d)/, "");
  const n = Number(cleaned || 0);
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

const roundCurrency = (v) =>
  Math.round((Number(v || 0) + Number.EPSILON) * 100) / 100;

const formatCurrency = (value) => `$${toSafeNumber(value).toFixed(2)}`;

const getImageUrl = (image) => {
  if (!image) return "";
  if (typeof image === "string") return image;
  if (typeof image === "object") return image.url || image.src || "";
  return "";
};

const toDateInputValue = (date) => {
  if (!date) return "";
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const paymentStatusLabel = {
  unpaid: "Unpaid",
  partial: "Partial Paid",
  paid: "Paid",
};

const paymentStatusStyles = {
  unpaid: "bg-rose-100 text-rose-800",
  partial: "bg-amber-100 text-amber-800",
  paid: "bg-emerald-100 text-emerald-800",
};

const orderStatusStyles = {
  Pending: "bg-amber-100 text-amber-800",
  Confirmed: "bg-sky-100 text-sky-800",
  Processing: "bg-indigo-100 text-indigo-800",
  "Ready for Shipment": "bg-purple-100 text-purple-800",
  Shipped: "bg-cyan-100 text-cyan-800",
  "In Transit": "bg-blue-100 text-blue-800",
  "Out for Delivery": "bg-teal-100 text-teal-800",
  Delivered: "bg-emerald-100 text-emerald-800",
  "On Hold": "bg-slate-200 text-slate-800",
  Cancelled: "bg-rose-100 text-rose-800",
};

/* ═══════════════════════════════════════════════════════════
   Main Customer Edit Page
   ═══════════════════════════════════════════════════════════ */
export default function EditMyOrderPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId");
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [order, setOrder] = useState(null);

  const [customerDraft, setCustomerDraft] = useState(EMPTY_CUSTOMER);
  const [invoiceMeta] = useState(EMPTY_INVOICE_META); // display only
  const [items, setItems] = useState([]);

  /* ─── Load ─── */
  useEffect(() => {
    if (!orderId || !user) return;
    (async () => {
      try {
        setLoading(true);
        const data = await getOrderById(orderId);
        const ord = data?.order;
        if (!ord) throw new Error("Order not found");
        setOrder(ord);

        setCustomerDraft({
          name: ord.customerSnapshot?.name || "",
          email: ord.customerSnapshot?.email || "",
          phone: ord.customerSnapshot?.phone || "",
          companyName: ord.customerSnapshot?.companyName || "",
          address: ord.customerSnapshot?.address || "",
          state: ord.customerSnapshot?.state || "",
          city: ord.customerSnapshot?.city || "",
          zone: ord.customerSnapshot?.zone || "",
          zipCode: ord.customerSnapshot?.zipCode || "",
          addressOptional: ord.customerSnapshot?.addressOptional || "",
          notes: ord.customerSnapshot?.notes || "",
          whatsappNumber: ord.customerSnapshot?.whatsappNumber || "",
        });

        setItems(
          (ord.items || []).map((it) => ({
            productId: it.productId || "",
            name: it.name || "",
            title: it.title || it.name || "",
            brand: it.brand || "",
            pattern: it.pattern || "",
            size: it.size || "",
            ply: it.ply || "",
            quantity: Number(it.quantity || 1),
            unitPrice: Number(it.unitPrice || 0),
            discount: Number(it.discount || 0),
            lineTotal: Number(it.lineTotal || 0),
            image: it.image || "",
          }))
        );
      } catch (err) {
        toast.error(
          err?.response?.data?.error || err.message || "Failed to load order"
        );
      } finally {
        setLoading(false);
      }
    })();
  }, [orderId, user]);

  /* ─── Derived totals ─── */
  const productSubtotal = useMemo(
    () =>
      items.reduce(
        (s, it) =>
          s +
          Math.max(
            Number(it.quantity || 0) * Number(it.unitPrice || 0) -
              Number(it.discount || 0),
            0
          ),
        0
      ),
    [items]
  );
  const vatRate = Number(order?.vatRate || 0);
  const vatAmount = useMemo(
    () => roundCurrency((productSubtotal * vatRate) / 100),
    [productSubtotal, vatRate]
  );
  const discountRate = Number(order?.discountRate || 0);
  const discountAmount = useMemo(
    () => roundCurrency((productSubtotal * discountRate) / 100),
    [productSubtotal, discountRate]
  );
  const shippingCost = Number(order?.shippingCost || 0);
  const grandTotal = useMemo(
    () =>
      roundCurrency(
        Math.max(
          productSubtotal + vatAmount - discountAmount + shippingCost,
          0
        )
      ),
    [productSubtotal, vatAmount, discountAmount, shippingCost]
  );
  const paidAmount = Number(order?.paidAmount || 0);
  const balanceDue = Math.max(grandTotal - paidAmount, 0);

  /* ─── Item handlers ─── */
  const recomputeLine = (item) => {
    const qty = Math.max(1, Number(item.quantity) || 1);
    const unit = Math.max(0, Number(item.unitPrice) || 0);
    const disc = Math.max(0, Number(item.discount) || 0);
    const lineTotal = Math.max(qty * unit - disc, 0);
    return { ...item, quantity: qty, unitPrice: unit, discount: disc, lineTotal };
  };

  const updateItemField = (index, field, value) => {
    setItems((prev) => {
      const next = [...prev];
      let normalized = value;
      if (field === "quantity") normalized = normalizePositive(value);
      if (field === "unitPrice" || field === "discount")
        normalized = normalizeNonNegative(value);
      next[index] = recomputeLine({ ...next[index], [field]: normalized });
      return next;
    });
  };

  const removeItem = (index) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const addManualItem = () => {
    setItems((prev) => [
      ...prev,
      { ...EMPTY_MANUAL_ITEM, _tempId: `manual-${Date.now()}` },
    ]);
  };

  /* ─── Save ─── */
  const handleSave = async () => {
    if (!order) return;
    if (items.length === 0) {
      toast.error("Order must have at least one item");
      return;
    }
    const invalidRow = items.find(
      (it) => !String(it.title || it.name || "").trim()
    );
    if (invalidRow) {
      toast.error("Every item needs a title");
      return;
    }

    try {
      setSaving(true);
      const payload = {
        items: items.map((it) => ({
          productId: it.productId || "",
          name: it.title || it.name || "",
          title: it.title || it.name || "",
          brand: it.brand || "",
          pattern: it.pattern || "",
          size: it.size || "",
          ply: it.ply || "",
          image: it.image || "",
          quantity: Number(it.quantity || 0),
          unitPrice: Number(it.unitPrice || 0),
          discount: Number(it.discount || 0),
          lineTotal: roundCurrency(
            Math.max(
              Number(it.quantity || 0) * Number(it.unitPrice || 0) -
                Number(it.discount || 0),
              0
            )
          ),
        })),
        // backend `updateMyOrder` only saves whitelisted fields
        customerSnapshot: {
          name: customerDraft.name || "",
          phone: customerDraft.phone || "",
          address: customerDraft.address || "",
          city: customerDraft.city || "",
          state: customerDraft.state || "",
          zone: customerDraft.zone || "",
          zipCode: customerDraft.zipCode || "",
          notes: customerDraft.notes || "",
        },
        notes: customerDraft.notes || "",
      };
      await updateMyOrder(orderId, payload);
      toast.success("Order updated");
      router.push("/dashboard/my-orders");
    } catch (err) {
      toast.error(
        err?.response?.data?.error || err.message || "Failed to update order"
      );
    } finally {
      setSaving(false);
    }
  };

  /* ─── Guards ─── */
  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex min-h-[40vh] items-center justify-center">
          <div className="flex items-center gap-2 text-slate-600">
            <Loader2 className="h-5 w-5 animate-spin" /> Loading order…
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!order) {
    return (
      <DashboardLayout>
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <h1 className="text-xl font-bold text-slate-900">Order not found</h1>
          <button
            onClick={() => router.push("/dashboard/my-orders")}
            className="mt-3 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </button>
        </div>
      </DashboardLayout>
    );
  }

  if (order.orderStatus !== "Pending") {
    return (
      <DashboardLayout>
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <div className="mb-3 flex items-center gap-2 text-amber-600">
            <AlertTriangle className="h-5 w-5" />
            <h2 className="text-lg font-semibold">
              Order can no longer be edited
            </h2>
          </div>
          <p className="text-sm text-slate-600">
            Orders can only be edited while their status is{" "}
            <strong>Pending</strong>. This order is currently{" "}
            <strong>{order.orderStatus}</strong>.
          </p>
          <button
            onClick={() => router.push("/dashboard/my-orders")}
            className="mt-4 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" /> Back to my orders
          </button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6 [color-scheme:light]">
        {/* ─── Header ─── */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 p-5 text-white shadow-xl">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => router.push("/dashboard/my-orders")}
              className="rounded-full bg-white/10 p-2 hover:bg-white/20"
              aria-label="Back"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-teal-200/80">
                Edit my order
              </p>
              <h1 className="text-xl font-semibold">{order.orderNumber}</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold">
              Status: {order.orderStatus}
            </span>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save changes
            </button>
          </div>
        </div>

        {/* ─── ROW 1: Customer | Invoice / Quote Meta (read only) ─── */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Customer Details (editable) */}
          <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <User className="h-4 w-4 text-teal-600" /> Customer Details
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field
                label="Full name"
                value={customerDraft.name}
                onChange={(v) => setCustomerDraft((p) => ({ ...p, name: v }))}
              />
              <Field label="Email" value={customerDraft.email} disabled />
              <Field
                label="Phone"
                value={customerDraft.phone}
                onChange={(v) => setCustomerDraft((p) => ({ ...p, phone: v }))}
              />
              <Field label="Company" value={customerDraft.companyName} disabled />
              <Field
                label="Address"
                value={customerDraft.address}
                onChange={(v) => setCustomerDraft((p) => ({ ...p, address: v }))}
                className="sm:col-span-2"
              />
              <Field
                label="City"
                value={customerDraft.city}
                onChange={(v) => setCustomerDraft((p) => ({ ...p, city: v }))}
              />
              <Field
                label="State"
                value={customerDraft.state}
                onChange={(v) => setCustomerDraft((p) => ({ ...p, state: v }))}
              />
              <Field
                label="Zone"
                value={customerDraft.zone}
                onChange={(v) => setCustomerDraft((p) => ({ ...p, zone: v }))}
              />
              <Field
                label="Zip code"
                value={customerDraft.zipCode}
                onChange={(v) => setCustomerDraft((p) => ({ ...p, zipCode: v }))}
              />
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Email, company and invoice/bank details are managed by our team.
              Contact support if they need updating.
            </p>
          </section>

          {/* Invoice / Quote Meta (read only) */}
          <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <FileText className="h-4 w-4 text-teal-600" /> Invoice / Quote
              Meta
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field
                label="Issue date"
                type="date"
                value={toDateInputValue(order.invoiceIssueDate)}
                disabled
              />
              <Field
                label="Validity date"
                type="date"
                value={toDateInputValue(order.invoiceValidityDate)}
                disabled
              />
              <Field label="Payment terms" value={order.paymentTerms || ""} disabled />
              <Field
                label="Production time"
                value={order.productionTime || ""}
                disabled
              />
              <Field
                label="Port of loading"
                value={order.portOfLoading || ""}
                disabled
              />
              <Field label="Incoterms" value={order.incoterms || ""} disabled />
              <Field
                label="Delivery address"
                value={order.deliveryAddress || ""}
                disabled
                className="sm:col-span-2"
              />
              <ReadOnlyTextArea
                label="Bank details"
                value={order.bankDetails || ""}
                className="sm:col-span-2"
              />
              <TextArea
                label="Customer note"
                value={customerDraft.notes}
                onChange={(v) =>
                  setCustomerDraft((p) => ({ ...p, notes: v }))
                }
                rows={3}
                className="sm:col-span-2"
              />
            </div>
          </section>
        </div>

        {/* ─── ROW 2: Products ─── */}
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <Package className="h-4 w-4 text-teal-600" /> Products (
              {items.length})
            </h2>
            <button
              type="button"
              onClick={addManualItem}
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-3 w-3" /> Add item
            </button>
          </div>

          {items.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              No items in this order. Add one to continue.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {items.map((it, idx) => {
                const lineTotal = roundCurrency(
                  Math.max(
                    Number(it.quantity || 0) * Number(it.unitPrice || 0) -
                      Number(it.discount || 0),
                    0
                  )
                );
                const imageUrl = getImageUrl(it.image);
                return (
                  <div
                    key={it._tempId || `${it.productId || "item"}-${idx}`}
                    className="rounded-2xl border border-slate-200 p-3"
                  >
                    <div className="flex gap-3">
                      <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-xl bg-slate-100">
                        {imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={imageUrl}
                            alt={it.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-slate-400">
                            <Package className="h-5 w-5" />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-2">
                        <input
                          value={it.title || it.name}
                          onChange={(e) =>
                            updateItemField(idx, "title", e.target.value)
                          }
                          placeholder="Item title"
                          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm font-semibold text-slate-900 outline-none focus:border-teal-500"
                        />
                        {!it.productId ? (
                          <p className="text-[10px] font-medium uppercase tracking-wider text-indigo-600">
                            Manual entry
                          </p>
                        ) : null}

                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                          <input
                            value={it.brand || ""}
                            onChange={(e) =>
                              updateItemField(idx, "brand", e.target.value)
                            }
                            placeholder="Brand"
                            className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-900 outline-none focus:border-teal-500"
                          />
                          <input
                            value={it.pattern || ""}
                            onChange={(e) =>
                              updateItemField(idx, "pattern", e.target.value)
                            }
                            placeholder="Pattern"
                            className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-900 outline-none focus:border-teal-500"
                          />
                          <input
                            value={it.size || ""}
                            onChange={(e) =>
                              updateItemField(idx, "size", e.target.value)
                            }
                            placeholder="Size"
                            className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-900 outline-none focus:border-teal-500"
                          />
                          <input
                            value={it.ply || ""}
                            onChange={(e) =>
                              updateItemField(idx, "ply", e.target.value)
                            }
                            placeholder="Ply"
                            className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-900 outline-none focus:border-teal-500"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                          <div>
                            <label className="mb-1 block text-xs font-medium text-slate-600">
                              Qty
                            </label>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  updateItemField(
                                    idx,
                                    "quantity",
                                    Math.max(1, Number(it.quantity) - 1)
                                  )
                                }
                                className="rounded-lg border border-slate-200 bg-white p-1.5 hover:bg-slate-50"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <input
                                type="number"
                                min={1}
                                value={it.quantity}
                                onChange={(e) =>
                                  updateItemField(
                                    idx,
                                    "quantity",
                                    e.target.value
                                  )
                                }
                                className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-center text-sm text-slate-900 outline-none focus:border-teal-500"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateItemField(
                                    idx,
                                    "quantity",
                                    Number(it.quantity) + 1
                                  )
                                }
                                className="rounded-lg border border-slate-200 bg-white p-1.5 hover:bg-slate-50"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                          <NumberInput
                            label="Unit price"
                            value={it.unitPrice}
                            onChange={(v) =>
                              updateItemField(idx, "unitPrice", v)
                            }
                          />
                          <NumberInput
                            label="Discount"
                            value={it.discount}
                            onChange={(v) =>
                              updateItemField(idx, "discount", v)
                            }
                          />
                          <div>
                            <p className="text-xs font-medium text-slate-500">
                              Line total
                            </p>
                            <p className="text-sm font-semibold text-slate-900">
                              {formatCurrency(lineTotal)}
                            </p>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(idx)}
                        className="self-start rounded-lg bg-rose-600 p-2 text-white hover:bg-rose-700"
                        title="Remove"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* ─── ROW 3: Calculation | Payment Details (read only) ─── */}
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <Calculator className="h-4 w-4 text-teal-600" /> Calculation
            </h2>
            <div className="mt-4 space-y-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
              <div className="flex justify-between">
                <span>Product subtotal</span>
                <span>{formatCurrency(productSubtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>VAT ({vatRate}%)</span>
                <span>{formatCurrency(vatAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span>Discount ({discountRate}%)</span>
                <span>- {formatCurrency(discountAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping</span>
                <span>{formatCurrency(shippingCost)}</span>
              </div>
              <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 text-base font-semibold text-slate-900">
                <span>Total</span>
                <span>{formatCurrency(grandTotal)}</span>
              </div>
            </div>
          </section>

          <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <Wallet className="h-4 w-4 text-teal-600" /> Payment Details
            </h2>
            <div className="mt-4 space-y-3 text-sm text-slate-700">
              <div className="flex justify-between rounded-xl bg-slate-50 px-4 py-3">
                <span>Total</span>
                <span className="font-semibold text-slate-900">
                  {formatCurrency(grandTotal)}
                </span>
              </div>
              <div className="flex justify-between rounded-xl bg-slate-50 px-4 py-3">
                <span>Paid</span>
                <span className="font-semibold text-slate-900">
                  {formatCurrency(paidAmount)}
                </span>
              </div>
              <div className="flex justify-between rounded-xl bg-slate-50 px-4 py-3">
                <span>Balance due</span>
                <span className="font-semibold text-slate-900">
                  {formatCurrency(balanceDue)}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                <span>Status</span>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider ${
                    paymentStatusStyles[order.paymentStatus] ||
                    "bg-slate-100 text-slate-700"
                  }`}
                >
                  {paymentStatusLabel[order.paymentStatus] ||
                    order.paymentStatus}
                </span>
              </div>
              <p className="rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-500">
                Payment method and paid amount are managed by our team. You
                cannot edit them here.
              </p>
            </div>
          </section>
        </div>

        {/* ─── ROW 4: Terms & Notes (read only + customer note) ─── */}
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <FileText className="h-4 w-4 text-teal-600" /> Terms & Notes
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <ReadOnlyTextArea
              label="Terms & conditions"
              value={order.termsAndConditions || ""}
              rows={4}
              className="sm:col-span-2"
            />
            <ReadOnlyTextArea
              label="Additional message"
              value={order.additionalMessages || ""}
              rows={3}
              className="sm:col-span-2"
            />
            <TextArea
              label="Your note to us"
              value={customerDraft.notes}
              onChange={(v) =>
                setCustomerDraft((p) => ({ ...p, notes: v }))
              }
              rows={3}
              className="sm:col-span-2"
            />
          </div>
        </section>

        {/* Sticky save */}
        <div className="sticky bottom-4 flex justify-end">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white shadow-lg hover:bg-teal-700 disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Save changes
          </button>
        </div>
      </div>
    </DashboardLayout>
  );
}

/* ──────────────────────── Reusable Inputs ──────────────────────── */
function Field({
  label,
  value,
  onChange,
  type = "text",
  className = "",
  disabled = false,
}) {
  return (
    <div className={className}>
      <label className="mb-1 block text-xs font-medium text-slate-600">
        {label}
      </label>
      <input
        type={type}
        value={value || ""}
        onChange={onChange ? (e) => onChange(e.target.value) : undefined}
        disabled={disabled}
        readOnly={disabled && !onChange}
        className={`w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500 ${
          disabled ? "bg-slate-100 text-slate-500 cursor-not-allowed" : "bg-white"
        }`}
      />
    </div>
  );
}

function TextArea({
  label,
  value,
  onChange,
  rows = 3,
  className = "",
  disabled = false,
}) {
  return (
    <div className={className}>
      <label className="mb-1 block text-xs font-medium text-slate-600">
        {label}
      </label>
      <textarea
        rows={rows}
        value={value || ""}
        onChange={onChange ? (e) => onChange(e.target.value) : undefined}
        disabled={disabled}
        readOnly={disabled && !onChange}
        className={`w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500 ${
          disabled ? "bg-slate-100 text-slate-500 cursor-not-allowed" : "bg-white"
        }`}
      />
    </div>
  );
}

function ReadOnlyTextArea({ label, value, rows = 3, className = "" }) {
  return (
    <div className={className}>
      <label className="mb-1 block text-xs font-medium text-slate-600">
        {label}
      </label>
      <div className="w-full whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-100 px-3 py-2.5 text-sm text-slate-600">
        {value || "—"}
      </div>
    </div>
  );
}

function NumberInput({ label, value, onChange }) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-slate-600">
        {label}
      </label>
      <input
        type="number"
        min={0}
        step="0.01"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-900 outline-none focus:border-teal-500"
      />
    </div>
  );
}