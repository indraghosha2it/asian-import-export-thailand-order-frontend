"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import DashboardLayout from "@/components/Dashboard/DashboardLayout";
import { useAuth } from "@/context/AuthContext";
import { getOrderById, updateMyOrder } from "@/services/orderService";
import {
  ArrowLeft,
  Loader2,
  Save,
  Minus,
  Plus,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import toast from "react-hot-toast";

const formatCurrency = (v) => `$${Number(v || 0).toFixed(2)}`;

export default function EditMyOrderPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId");
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [order, setOrder] = useState(null);
  const [items, setItems] = useState([]);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!orderId || !user) return;
    (async () => {
      try {
        setLoading(true);
        const data = await getOrderById(orderId);
        const ord = data.order;
        setOrder(ord);
        setItems(ord?.items || []);
        setNotes(ord?.customerSnapshot?.notes || "");
      } catch (err) {
        toast.error(err?.response?.data?.error || "Failed to load order");
      } finally {
        setLoading(false);
      }
    })();
  }, [orderId, user]);

  const recomputeLine = (item) => {
    const qty = Math.max(1, Number(item.quantity) || 1);
    const unit = Math.max(0, Number(item.unitPrice) || 0);
    const discount = Math.max(0, Number(item.discount) || 0);
    const lineTotal = Math.max(qty * unit - discount, 0);
    return { ...item, quantity: qty, unitPrice: unit, discount, lineTotal };
  };

  const updateItemField = (index, field, value) => {
    setItems((prev) => {
      const next = [...prev];
      next[index] = recomputeLine({ ...next[index], [field]: value });
      return next;
    });
  };

  const removeItem = (index) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const subtotal = items.reduce((s, it) => s + Number(it.lineTotal || 0), 0);
  const total = subtotal; // adjust if you have tax/shipping

  const handleSave = async () => {
    if (!items.length) {
      toast.error("Order must have at least one item.");
      return;
    }
    try {
      setSaving(true);
      await updateMyOrder(orderId, {
        items,
        notes,
      });
      toast.success("Order updated");
      router.push("/dashboard/my-orders");
    } catch (err) {
      toast.error(err?.response?.data?.error || "Failed to update order");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center gap-2 rounded-2xl bg-white p-6 text-slate-600 shadow-sm ring-1 ring-slate-200">
          <Loader2 className="h-5 w-5 animate-spin" /> Loading order...
        </div>
      </DashboardLayout>
    );
  }

  if (!order) {
    return (
      <DashboardLayout>
        <div className="rounded-2xl bg-white p-6 text-slate-600 shadow-sm ring-1 ring-slate-200">
          Order not found.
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
            <h2 className="text-lg font-semibold">Order can no longer be edited</h2>
          </div>
          <p className="text-sm text-slate-600">
            Orders can only be edited while their status is <strong>Pending</strong>.
            This order is currently <strong>{order.orderStatus}</strong>.
          </p>
          <button
            type="button"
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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={() => router.push("/dashboard/my-orders")}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </button>
          <button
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

        <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <h1 className="text-xl font-semibold text-slate-900">
            Edit order {order.orderNumber}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            You can adjust quantities, unit prices, discounts and notes while the
            order is Pending.
          </p>

          <div className="mt-5 space-y-4">
            {items.map((item, index) => (
              <div
                key={`${item.productId || "item"}-${index}`}
                className="rounded-2xl border border-slate-200 p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {item.title || item.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.brand ? `${item.brand} · ` : ""}
                      {item.size || ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(index)}
                    className="rounded-lg bg-rose-50 p-2 text-rose-600 hover:bg-rose-100"
                    title="Remove item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="text-xs text-slate-500">Quantity</label>
                    <div className="mt-1 flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          updateItemField(
                            index,
                            "quantity",
                            Math.max(1, Number(item.quantity) - 1)
                          )
                        }
                        className="rounded-lg border border-slate-200 bg-white p-2 hover:bg-slate-50"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <input
                        type="number"
                        min={1}
                        value={item.quantity}
                        onChange={(e) =>
                          updateItemField(index, "quantity", e.target.value)
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-center text-sm text-slate-900 outline-none focus:border-teal-500"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateItemField(
                            index,
                            "quantity",
                            Number(item.quantity) + 1
                          )
                        }
                        className="rounded-lg border border-slate-200 bg-white p-2 hover:bg-slate-50"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-slate-500">Unit price</label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={item.unitPrice}
                      onChange={(e) =>
                        updateItemField(index, "unitPrice", e.target.value)
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-500">Discount</label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={item.discount || 0}
                      onChange={(e) =>
                        updateItemField(index, "discount", e.target.value)
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-500"
                    />
                  </div>
                </div>

                <p className="mt-2 text-right text-sm font-semibold text-slate-900">
                  Line total: {formatCurrency(item.lineTotal)}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-5">
            <label className="text-xs font-medium text-slate-500">Notes</label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500"
            />
          </div>

          <div className="mt-5 space-y-1.5 rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">
            <div className="flex justify-between">
              <span className="text-slate-500">Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-semibold text-slate-900">
              <span>Total</span>
              <span>{formatCurrency(total)}</span>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}