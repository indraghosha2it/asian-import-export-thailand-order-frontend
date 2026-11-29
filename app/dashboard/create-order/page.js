"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import DashboardLayout from "@/components/Dashboard/DashboardLayout";
import { useAuth } from "@/context/AuthContext";
import { normalizeRole } from "@/config/dashboardRoutes";
import {
  adminCreateOrder,
  uploadOrderItemImage,
} from "@/services/orderService";
import { fetchProduct, fetchProducts } from "@/services/catalogService";
import { getAllCustomers } from "@/services/customerService";
import {
  ArrowLeft,
  Calculator,
  FileText,
  Image as ImageIcon,
  Loader2,
  PackagePlus,
  Plus,
  Save,
  Search,
  Trash2,
  Upload,
  User,
  Users,
  Wallet,
} from "lucide-react";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";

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
  invoiceIssueDate: new Date().toISOString().slice(0, 10),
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
  categoryName: "",
  ply: "",
  pricingTiers: [],
  quantity: 1,
  unitPrice: 0,
  discount: 0,
  image: "",
};

const BASE_PAYMENT_METHODS = [
  { value: "bank", label: "Bank Transfer" },
  { value: "credit-card", label: "Credit Card" },
  { value: "cash", label: "Cash" },
  { value: "cheque", label: "Cheque" },
  { value: "wire-transfer", label: "Wire Transfer" },
  { value: "mobile-banking", label: "Mobile Banking" },
];

const ORDER_STATUSES = [
  "Pending",
  "Confirmed",
  "Processing",
  "Ready for Shipment",
  "Shipped",
  "In Transit",
  "Out for Delivery",
  "Delivered",
  "On Hold",
  "Cancelled",
];

/* ──────────────────────── Helpers ──────────────────────── */
const toSafeNumber = (value) => {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "string") {
    const cleaned = value.replace(/[^0-9.-]/g, "");
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : 0;
  }
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const normalizeNonNegative = (value) => {
  const raw = String(value ?? "").trim();
  if (!raw) return 0;
  const cleaned = raw.replace(/[^0-9.]/g, "");
  if (!cleaned) return 0;
  const [intPart = "", decPart] = cleaned.split(".");
  const normalizedInt = intPart.replace(/^0+(?=\d)/, "") || "0";
  return toSafeNumber(
    decPart !== undefined ? `${normalizedInt}.${decPart}` : normalizedInt
  );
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

const getProductImage = (product) =>
  product?.image?.url || product?.image || product?.thumbnail || "";

const getProductUnitPrice = (product) => {
  const candidates = [
    product?.offerPrice,
    product?.price,
    product?.unitPrice,
    product?.basePrice,
    product?.mrp,
    product?.pricing?.offerPrice,
    product?.pricing?.price,
    product?.pricingTiers?.[0]?.pricePerTire,
    product?.pricingTiers?.[0]?.pricePerTon,
    product?.pricingTiers?.[0]?.price,
  ];
  for (const c of candidates) {
    const parsed = toSafeNumber(c);
    if (parsed > 0) return parsed;
  }
  return 0;
};

const normalizePricingTiers = (tiers = []) => {
  if (!Array.isArray(tiers)) return [];
  return tiers
    .map((t) => {
      const minQuantity = Math.max(Math.floor(toSafeNumber(t?.minQuantity)), 0);
      const maxQuantity = Math.max(Math.floor(toSafeNumber(t?.maxQuantity)), 0);
      const unitPrice = toSafeNumber(
        t?.pricePerTire ?? t?.pricePerTon ?? t?.price
      );
      const size = String(t?.size || "").trim();
      return { minQuantity, maxQuantity, unitPrice, size };
    })
    .filter((t) => t.unitPrice > 0)
    .sort((a, b) => a.minQuantity - b.minQuantity);
};

const getSizeOptionsFromTiers = (pricingTiers = []) => {
  if (!Array.isArray(pricingTiers)) return [];
  return [
    ...new Set(
      pricingTiers.map((t) => String(t?.size || "").trim()).filter(Boolean)
    ),
  ];
};

const resolveItemUnitPrice = ({
  quantity,
  pricingTiers = [],
  fallbackPrice = 0,
  selectedSize = "",
}) => {
  const qty = Math.max(Math.floor(toSafeNumber(quantity)), 0);
  const fallback = toSafeNumber(fallbackPrice);
  const normSize = String(selectedSize || "").trim().toLowerCase();

  if (Array.isArray(pricingTiers) && pricingTiers.length > 0 && normSize) {
    const s = pricingTiers.find(
      (t) => String(t?.size || "").trim().toLowerCase() === normSize
    );
    if (s?.unitPrice > 0) return toSafeNumber(s.unitPrice);
  }

  if (!Array.isArray(pricingTiers) || pricingTiers.length === 0 || qty <= 0)
    return fallback;

  const tier = pricingTiers.find((t) => {
    const min = Math.max(Math.floor(toSafeNumber(t.minQuantity)), 0);
    const max = Math.max(Math.floor(toSafeNumber(t.maxQuantity)), 0);
    return max > 0 ? qty >= min && qty <= max : qty >= min;
  });

  return tier ? toSafeNumber(tier.unitPrice) : fallback;
};

const useDebouncedValue = (value, delay = 300) => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
};

/* ═══════════════════════════════════════════════════════════
   Create Order Page
   ═══════════════════════════════════════════════════════════ */
export default function AdminCreateOrderPage() {
  const router = useRouter();
  const { userProfile } = useAuth();
  const role = normalizeRole(userProfile?.role);
  const isStaff = role === "admin" || role === "moderator";

  const [saving, setSaving] = useState(false);

  /* Customer */
  const [customerMode, setCustomerMode] = useState("existing"); // "existing" | "manual"
  const [customers, setCustomers] = useState([]);
  const [customerSearch, setCustomerSearch] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [customerDraft, setCustomerDraft] = useState(EMPTY_CUSTOMER);

  /* Invoice meta */
  const [invoiceMeta, setInvoiceMeta] = useState(EMPTY_INVOICE_META);

  /* Items */
  const [editableItems, setEditableItems] = useState([]);

  /* Totals */
  const [vatRate, setVatRate] = useState(0);
  const [discountRate, setDiscountRate] = useState(0);
  const [shippingCost, setShippingCost] = useState(0);

  /* Status / Payment */
  const [orderStatus, setOrderStatus] = useState("Pending");
  const [paymentMethod, setPaymentMethod] = useState("bank");
  const [paymentStatus, setPaymentStatus] = useState("unpaid");
  const [paidAmount, setPaidAmount] = useState(0);
  const [paymentNotes, setPaymentNotes] = useState("");

  /* Notes */
  const [termsAndConditions, setTermsAndConditions] = useState("");
  const [additionalMessages, setAdditionalMessages] = useState("");
  const [internalNotes, setInternalNotes] = useState("");

  /* Products */
  const [productSearch, setProductSearch] = useState("");
  const [productResults, setProductResults] = useState([]);
  const [productLoading, setProductLoading] = useState(false);
  const debouncedSearch = useDebouncedValue(productSearch, 300);

  /* Image upload */
  const [uploadingIndex, setUploadingIndex] = useState(null);
  const fileInputRefs = useRef({});

  /* ─── Load customers ─── */
  useEffect(() => {
    if (!isStaff) return;
    (async () => {
      try {
        const data = await getAllCustomers({ limit: 500 });
        const list = data?.customers || data?.users || [];
        setCustomers(list);
      } catch (err) {
        // Non-fatal — admin can still enter manually
        console.warn("Failed to load customers:", err?.message);
      }
    })();
  }, [isStaff]);

  /* ─── Product search ─── */
  useEffect(() => {
    if (!isStaff) return;
    (async () => {
      try {
        setProductLoading(true);
        const result = await fetchProducts({
          search: debouncedSearch,
          limit: 5,
          page: 1,
          sort: "newest",
        });
        setProductResults(result.products || []);
      } catch (err) {
        toast.error(err.message || "Failed to load products");
      } finally {
        setProductLoading(false);
      }
    })();
  }, [debouncedSearch, isStaff]);

  /* ─── Derived totals ─── */
  const productSubtotal = useMemo(
    () =>
      editableItems.reduce(
        (s, it) =>
          s +
          Math.max(
            Number(it.quantity || 0) * Number(it.unitPrice || 0) -
              Number(it.discount || 0),
            0
          ),
        0
      ),
    [editableItems]
  );
  const vatAmount = useMemo(
    () => roundCurrency((productSubtotal * Number(vatRate || 0)) / 100),
    [productSubtotal, vatRate]
  );
  const discountAmount = useMemo(
    () => roundCurrency((productSubtotal * Number(discountRate || 0)) / 100),
    [productSubtotal, discountRate]
  );
  const grandTotal = useMemo(
    () =>
      roundCurrency(
        Math.max(
          productSubtotal + vatAmount - discountAmount + Number(shippingCost || 0),
          0
        )
      ),
    [productSubtotal, vatAmount, discountAmount, shippingCost]
  );
  const balanceDue = useMemo(
    () => Math.max(grandTotal - Number(paidAmount || 0), 0),
    [grandTotal, paidAmount]
  );

  /* ─── Auto-derive payment status ─── */
  useEffect(() => {
    if (paidAmount <= 0) setPaymentStatus("unpaid");
    else if (paidAmount >= grandTotal && grandTotal > 0) setPaymentStatus("paid");
    else setPaymentStatus("partial");
  }, [paidAmount, grandTotal]);

  /* ─── Customer picker ─── */
  const filteredCustomers = useMemo(() => {
    const term = customerSearch.trim().toLowerCase();
    if (!term) return customers.slice(0, 20);
    return customers
      .filter((c) =>
        [c.fullName || c.name, c.email, c.phone]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(term)
      )
      .slice(0, 20);
  }, [customers, customerSearch]);

  const handleSelectCustomer = (c) => {
    setSelectedCustomerId(c._id || c.id || "");
    setCustomerDraft({
      name: c.fullName || c.name || "",
      email: c.email || "",
      phone: c.phone || "",
      companyName: c.companyName || "",
      address: c.address || "",
      state: c.state || "",
      city: c.city || "",
      zone: c.zone || "",
      zipCode: c.zipCode || "",
      addressOptional: c.addressOptional || "",
      notes: c.notes || "",
      whatsappNumber: c.whatsappNumber || c.phone || "",
    });
    toast.success(`Selected ${c.fullName || c.name || c.email}`);
  };

  const handleSwitchToManual = () => {
    setCustomerMode("manual");
    setSelectedCustomerId("");
    setCustomerDraft(EMPTY_CUSTOMER);
  };

  const handleSwitchToExisting = () => {
    setCustomerMode("existing");
    setSelectedCustomerId("");
  };

  /* ─── Item handlers ─── */
  const updateItem = (index, key, value) => {
    setEditableItems((prev) =>
      prev.map((it, i) => {
        if (i !== index) return it;
        if (key === "quantity") {
          const qty = normalizePositive(value);
          const unitPrice = resolveItemUnitPrice({
            quantity: qty,
            pricingTiers: it.pricingTiers,
            fallbackPrice: it.unitPrice,
            selectedSize: it.size,
          });
          return { ...it, quantity: qty, unitPrice };
        }
        if (key === "size") {
          const size = String(value || "");
          const unitPrice = resolveItemUnitPrice({
            quantity: it.quantity,
            pricingTiers: it.pricingTiers,
            fallbackPrice: it.unitPrice,
            selectedSize: size,
          });
          return { ...it, size, unitPrice };
        }
        if (["unitPrice", "discount"].includes(key)) {
          return { ...it, [key]: normalizeNonNegative(value) };
        }
        return { ...it, [key]: value };
      })
    );
  };

  const removeItem = (index) => {
    setEditableItems((prev) => prev.filter((_, i) => i !== index));
  };

  const addManualItem = () => {
    setEditableItems((prev) => [
      ...prev,
      { ...EMPTY_MANUAL_ITEM, _tempId: `manual-${Date.now()}` },
    ]);
  };

  const addProduct = (product) => {
    if (!product) return;
    const tiers = normalizePricingTiers(product.pricingTiers || []);
    const sizeOptions = getSizeOptionsFromTiers(tiers);
    const defaultSize =
      sizeOptions[0] ||
      String(
        product?.keyAttributes?.Size || product?.keyAttributes?.size || ""
      ).trim();
    const unitPrice = resolveItemUnitPrice({
      quantity: 1,
      pricingTiers: tiers,
      fallbackPrice: getProductUnitPrice(product),
      selectedSize: defaultSize,
    });
    const image = getProductImage(product);

    setEditableItems((prev) => {
      const existingIndex = prev.findIndex(
        (it) => String(it.productId) === String(product.id)
      );
      if (existingIndex >= 0) {
        return prev.map((it, i) => {
          if (i !== existingIndex) return it;
          const nextQty = Number(it.quantity || 0) + 1;
          const nextUnitPrice = resolveItemUnitPrice({
            quantity: nextQty,
            pricingTiers: it.pricingTiers,
            fallbackPrice: it.unitPrice,
            selectedSize: it.size,
          });
          return { ...it, quantity: nextQty, unitPrice: nextUnitPrice };
        });
      }
      return [
        ...prev,
        {
          productId: String(product.id),
          name: product.name || "Product",
          title: product.name || product.title || "",
          brand: product.brand || "",
          pattern: product.pattern || "",
          size: defaultSize,
          categoryName: product.categoryName || product.mainCategory || "",
          ply: String(product?.keyAttributes?.ply || ""),
          pricingTiers: tiers,
          quantity: 1,
          unitPrice,
          discount: 0,
          image,
        },
      ];
    });
    toast.success(`Added ${product.name}`);
  };

  /* ─── Image upload ─── */
  const handleImageUpload = async (index, file) => {
    if (!file) return;
    try {
      setUploadingIndex(index);
      const res = await uploadOrderItemImage(file);
      const url = res?.url || "";
      if (!url) throw new Error("No URL returned");
      setEditableItems((prev) =>
        prev.map((it, i) => (i === index ? { ...it, image: url } : it))
      );
      toast.success("Image uploaded");
    } catch (err) {
      toast.error(err?.response?.data?.error || err.message || "Upload failed");
    } finally {
      setUploadingIndex(null);
    }
  };

  /* ─── Save ─── */
  const handleCreate = async () => {
    if (!customerDraft.name.trim() || !customerDraft.email.trim()) {
      toast.error("Customer name and email are required");
      return;
    }
    if (editableItems.length === 0) {
      toast.error("At least one product is required");
      return;
    }
    const invalidRow = editableItems.find(
      (it) => !String(it.title || it.name || "").trim()
    );
    if (invalidRow) {
      toast.error("Every product needs a title");
      return;
    }

    try {
      setSaving(true);
      const payload = {
        customerId: customerMode === "existing" ? selectedCustomerId || null : null,
        customer: customerDraft,
        items: editableItems.map((it) => ({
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
        vatRate: Number(vatRate || 0),
        discountRate: Number(discountRate || 0),
        shippingCost: Number(shippingCost || 0),
        paymentMethod,
        orderStatus,
        paymentStatus,
        paidAmount: Number(paidAmount || 0),
        paymentNotes,
        termsAndConditions,
        additionalMessages,
        internalNotes,
        invoiceIssueDate: invoiceMeta.invoiceIssueDate || null,
        invoiceValidityDate: invoiceMeta.invoiceValidityDate || null,
        paymentTerms: invoiceMeta.paymentTerms || "",
        productionTime: invoiceMeta.productionTime || "",
        portOfLoading: invoiceMeta.portOfLoading || "",
        deliveryAddress: invoiceMeta.deliveryAddress || "",
        incoterms: invoiceMeta.incoterms || "",
        bankDetails: invoiceMeta.bankDetails || "",
      };

      await adminCreateOrder(payload);
      toast.success("Order created");
      router.push("/dashboard/orders");
    } catch (err) {
      toast.error(
        err?.response?.data?.error || err.message || "Failed to create order"
      );
    } finally {
      setSaving(false);
    }
  };

  /* ─── Access guard ─── */
  if (!isStaff) {
    return (
      <DashboardLayout>
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <h1 className="text-2xl font-bold text-slate-900">Create Order</h1>
          <p className="mt-2 text-slate-600">
            Only admin/moderator can create manual orders.
          </p>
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
              onClick={() => router.push("/dashboard/orders")}
              className="rounded-full bg-white/10 p-2 hover:bg-white/20"
              aria-label="Back"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-teal-200/80">
                Manual order
              </p>
              <h1 className="text-xl font-semibold">Create Order</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold">
              Status: {orderStatus}
            </span>
            <button
              type="button"
              onClick={handleCreate}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Create order
            </button>
          </div>
        </div>

        {/* ─── ROW 1: Customer Picker + Details | Invoice Meta ─── */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Customer */}
          <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                <User className="h-4 w-4 text-teal-600" /> Customer
              </h2>
              <div className="flex gap-1 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={handleSwitchToExisting}
                  className={`rounded-lg px-3 py-1.5 ${
                    customerMode === "existing"
                      ? "bg-white text-slate-900 shadow"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  Existing
                </button>
                <button
                  type="button"
                  onClick={handleSwitchToManual}
                  className={`rounded-lg px-3 py-1.5 ${
                    customerMode === "manual"
                      ? "bg-white text-slate-900 shadow"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  Manual
                </button>
              </div>
            </div>

            {customerMode === "existing" ? (
              <div className="mt-3 space-y-3">
                <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 focus-within:border-teal-500">
                  <Search className="h-4 w-4 text-slate-400" />
                  <input
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    placeholder="Search customer by name, email, phone…"
                    className="w-full bg-transparent text-sm text-slate-900 outline-none"
                  />
                  <Users className="h-4 w-4 text-slate-400" />
                </div>
                <div className="max-h-64 space-y-2 overflow-y-auto">
                  {filteredCustomers.length === 0 ? (
                    <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
                      No customers found. Switch to <strong>Manual</strong> to
                      enter a new customer.
                    </p>
                  ) : (
                    filteredCustomers.map((c) => {
                      const id = c._id || c.id || "";
                      const isSelected = selectedCustomerId === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => handleSelectCustomer(c)}
                          className={`flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition ${
                            isSelected
                              ? "border-teal-500 bg-teal-50"
                              : "border-slate-200 bg-white hover:border-teal-300"
                          }`}
                        >
                          <div className="h-9 w-9 flex-shrink-0 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-bold">
                            {(c.fullName || c.name || c.email || "?")
                              .slice(0, 2)
                              .toUpperCase()}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {c.fullName || c.name || "Unnamed"}
                            </p>
                            <p className="truncate text-xs text-slate-500">
                              {c.email || "No email"} ·{" "}
                              {c.phone || "No phone"}
                            </p>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>

                {selectedCustomerId ? (
                  <div className="rounded-xl bg-teal-50 p-3 text-xs text-teal-800 ring-1 ring-teal-200">
                    Selected customer loaded. All details are editable below.
                  </div>
                ) : null}
              </div>
            ) : (
              <p className="mt-3 text-xs text-slate-500">
                Enter the customer's details below. This will create a{" "}
                <strong>guest order</strong> (not linked to a registered
                account).
              </p>
            )}

            {/* Customer fields (shared) */}
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field
                label="Full name *"
                value={customerDraft.name}
                onChange={(v) => setCustomerDraft((p) => ({ ...p, name: v }))}
              />
              <Field
                label="Email *"
                type="email"
                value={customerDraft.email}
                onChange={(v) => setCustomerDraft((p) => ({ ...p, email: v }))}
              />
              <Field
                label="Phone *"
                value={customerDraft.phone}
                onChange={(v) => setCustomerDraft((p) => ({ ...p, phone: v }))}
              />
              <Field
                label="Company"
                value={customerDraft.companyName}
                onChange={(v) =>
                  setCustomerDraft((p) => ({ ...p, companyName: v }))
                }
              />
              <Field
                label="Address *"
                value={customerDraft.address}
                onChange={(v) => setCustomerDraft((p) => ({ ...p, address: v }))}
                className="sm:col-span-2"
              />
              <Field
                label="City *"
                value={customerDraft.city}
                onChange={(v) => setCustomerDraft((p) => ({ ...p, city: v }))}
              />
              <Field
                label="State"
                value={customerDraft.state}
                onChange={(v) => setCustomerDraft((p) => ({ ...p, state: v }))}
              />
              <Field
                label="Zone *"
                value={customerDraft.zone}
                onChange={(v) => setCustomerDraft((p) => ({ ...p, zone: v }))}
              />
              <Field
                label="Zip code"
                value={customerDraft.zipCode}
                onChange={(v) => setCustomerDraft((p) => ({ ...p, zipCode: v }))}
              />
              <Field
                label="WhatsApp"
                value={customerDraft.whatsappNumber}
                onChange={(v) =>
                  setCustomerDraft((p) => ({ ...p, whatsappNumber: v }))
                }
              />
              
            </div>
          </section>

          {/* Invoice Meta */}
          <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <FileText className="h-4 w-4 text-teal-600" /> Invoice / Quote
              Meta
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field
                label="Issue date"
                type="date"
                value={invoiceMeta.invoiceIssueDate}
                onChange={(v) =>
                  setInvoiceMeta((p) => ({ ...p, invoiceIssueDate: v }))
                }
              />
              <Field
                label="Validity date"
                type="date"
                value={invoiceMeta.invoiceValidityDate}
                onChange={(v) =>
                  setInvoiceMeta((p) => ({ ...p, invoiceValidityDate: v }))
                }
              />
              <Field
                label="Payment terms"
                value={invoiceMeta.paymentTerms}
                onChange={(v) =>
                  setInvoiceMeta((p) => ({ ...p, paymentTerms: v }))
                }
              />
              <Field
                label="Production time"
                value={invoiceMeta.productionTime}
                onChange={(v) =>
                  setInvoiceMeta((p) => ({ ...p, productionTime: v }))
                }
              />
              <Field
                label="Port of loading"
                value={invoiceMeta.portOfLoading}
                onChange={(v) =>
                  setInvoiceMeta((p) => ({ ...p, portOfLoading: v }))
                }
              />
              <Field
                label="Incoterms (e.g. DDP)"
                value={invoiceMeta.incoterms}
                onChange={(v) =>
                  setInvoiceMeta((p) => ({ ...p, incoterms: v }))
                }
              />
              <Field
                label="Delivery address"
                value={invoiceMeta.deliveryAddress}
                onChange={(v) =>
                  setInvoiceMeta((p) => ({ ...p, deliveryAddress: v }))
                }
                className="sm:col-span-2"
              />
              <TextArea
                label="Bank details"
                value={invoiceMeta.bankDetails}
                onChange={(v) =>
                  setInvoiceMeta((p) => ({ ...p, bankDetails: v }))
                }
                rows={4}
                className="sm:col-span-2"
              />
              <TextArea
                label="Customer note"
                value={customerDraft.notes}
                onChange={(v) => setCustomerDraft((p) => ({ ...p, notes: v }))}
                rows={3}
                className="sm:col-span-2"
              />
            </div>
          </section>
        </div>

        {/* ─── ROW 2: Products | Add products ─── */}
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                <PackagePlus className="h-4 w-4 text-teal-600" /> Products (
                {editableItems.length})
              </h2>
              <button
                type="button"
                onClick={addManualItem}
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <Plus className="h-3 w-3" /> Add manual product
              </button>
            </div>

            {editableItems.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                No products yet. Use the search on the right or add a manual
                product.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {editableItems.map((it, idx) => {
                  const lineTotal = roundCurrency(
                    Math.max(
                      Number(it.quantity || 0) * Number(it.unitPrice || 0) -
                        Number(it.discount || 0),
                      0
                    )
                  );
                  const sizeOptions = getSizeOptionsFromTiers(
                    it.pricingTiers || []
                  );
                  const isUploading = uploadingIndex === idx;
                  return (
                    <div
                      key={it._tempId || `${it.productId || "item"}-${idx}`}
                      className="rounded-2xl border border-slate-200 p-3"
                    >
                      <div className="flex gap-3">
                        <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-xl bg-slate-100">
                          {it.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={it.image}
                              alt={it.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-slate-400">
                              <ImageIcon className="h-5 w-5" />
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={() => fileInputRefs.current[idx]?.click()}
                            className="absolute inset-0 flex items-center justify-center bg-slate-900/0 text-white opacity-0 transition hover:bg-slate-900/50 hover:opacity-100"
                            title="Upload image"
                          >
                            {isUploading ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Upload className="h-4 w-4" />
                            )}
                          </button>
                          <input
                            ref={(el) => {
                              if (el) fileInputRefs.current[idx] = el;
                            }}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) handleImageUpload(idx, f);
                              e.target.value = "";
                            }}
                          />
                        </div>

                        <div className="min-w-0 flex-1 space-y-2">
                          <input
                            value={it.title || it.name}
                            onChange={(e) =>
                              updateItem(idx, "title", e.target.value)
                            }
                            placeholder="Product title"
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
                                updateItem(idx, "brand", e.target.value)
                              }
                              placeholder="Brand"
                              className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-900 outline-none focus:border-teal-500"
                            />
                            <input
                              value={it.pattern || ""}
                              onChange={(e) =>
                                updateItem(idx, "pattern", e.target.value)
                              }
                              placeholder="Pattern"
                              className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-900 outline-none focus:border-teal-500"
                            />
                            {sizeOptions.length > 0 ? (
                              <select
                                value={it.size || ""}
                                onChange={(e) =>
                                  updateItem(idx, "size", e.target.value)
                                }
                                className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-900 outline-none focus:border-teal-500"
                              >
                                <option value="">Size</option>
                                {sizeOptions.map((s) => (
                                  <option key={s} value={s}>
                                    {s}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <input
                                value={it.size || ""}
                                onChange={(e) =>
                                  updateItem(idx, "size", e.target.value)
                                }
                                placeholder="Size"
                                className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-900 outline-none focus:border-teal-500"
                              />
                            )}
                            <input
                              value={it.ply || ""}
                              onChange={(e) =>
                                updateItem(idx, "ply", e.target.value)
                              }
                              placeholder="Ply"
                              className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-900 outline-none focus:border-teal-500"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                            <NumberInput
                              label="Qty"
                              value={it.quantity}
                              onChange={(v) => updateItem(idx, "quantity", v)}
                            />
                            <NumberInput
                              label="Unit price"
                              value={it.unitPrice}
                              onChange={(v) => updateItem(idx, "unitPrice", v)}
                            />
                            <NumberInput
                              label="Discount"
                              value={it.discount}
                              onChange={(v) => updateItem(idx, "discount", v)}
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

                          <label className="mt-3 block">
                            <span className="mb-1 block text-xs font-medium text-slate-600">
                              Item image{" "}
                              {uploadingIndex === idx ? "(uploading…)" : ""}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              disabled={uploadingIndex === idx}
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) handleImageUpload(idx, f);
                                e.target.value = "";
                              }}
                              className="w-full rounded-xl border border-slate-200 px-2 py-2 text-xs text-slate-900 file:mr-2 file:rounded-lg file:border-0 file:bg-slate-900 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white disabled:opacity-50"
                            />
                          </label>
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

          <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <Search className="h-4 w-4 text-teal-600" /> Add products
            </h2>
            <div className="mt-3 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 focus-within:border-teal-500">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search products by name, SKU…"
                className="w-full bg-transparent text-sm text-slate-900 outline-none"
              />
              {productLoading ? (
                <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
              ) : null}
            </div>
            {productResults.length > 0 ? (
              <div className="mt-3 max-h-[420px] space-y-2 overflow-y-auto">
                {productResults.map((p) => {
                  const img = getProductImage(p);
                  const price = getProductUnitPrice(p);
                  return (
                    <div
                      key={p.id}
                      className="flex items-center gap-3 rounded-xl border border-slate-200 p-2"
                    >
                      <div className="h-12 w-12 flex-shrink-0 overflow-hidden rounded-lg bg-slate-100">
                        {img ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={img}
                            alt={p.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-slate-400">
                            <ImageIcon className="h-5 w-5" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {p.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatCurrency(price)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => addProduct(p)}
                        className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                      >
                        <Plus className="h-3 w-3" /> Add
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="mt-3 text-xs text-slate-500">No products found.</p>
            )}
          </section>
        </div>

        {/* ─── ROW 3: Calculation | Payment & Status ─── */}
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
              <div className="grid grid-cols-2 gap-3">
                <NumberInput
                  label="VAT %"
                  value={vatRate}
                  onChange={setVatRate}
                />
                <NumberInput
                  label="Discount %"
                  value={discountRate}
                  onChange={setDiscountRate}
                />
              </div>
              <div className="flex justify-between">
                <span>VAT amount</span>
                <span>{formatCurrency(vatAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span>Discount amount</span>
                <span>- {formatCurrency(discountAmount)}</span>
              </div>
              <NumberInput
                label="Shipping cost"
                value={shippingCost}
                onChange={setShippingCost}
              />
              <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 text-base font-semibold text-slate-900">
                <span>Total</span>
                <span>{formatCurrency(grandTotal)}</span>
              </div>
            </div>
          </section>

          <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <Wallet className="h-4 w-4 text-teal-600" /> Payment &amp; Status
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Order status
                </label>
                <select
                  value={orderStatus}
                  onChange={(e) => setOrderStatus(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500"
                >
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Payment method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500"
                >
                  {BASE_PAYMENT_METHODS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Payment status
                </label>
                <select
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500"
                >
                  <option value="unpaid">Unpaid</option>
                  <option value="partial">Partial</option>
                  <option value="paid">Paid</option>
                </select>
              </div>
              <NumberInput
                label="Paid amount"
                value={paidAmount}
                onChange={setPaidAmount}
              />
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Balance due
                </p>
                <p className="text-sm font-semibold text-slate-900">
                  {formatCurrency(balanceDue)}
                </p>
              </div>
              <TextArea
                label="Payment note"
                value={paymentNotes}
                onChange={setPaymentNotes}
                rows={2}
                className="sm:col-span-2"
              />
            </div>
          </section>
        </div>

        {/* ─── ROW 4: Terms & Notes ─── */}
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <FileText className="h-4 w-4 text-teal-600" /> Terms &amp; Notes
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <TextArea
              label="Terms & conditions"
              value={termsAndConditions}
              onChange={setTermsAndConditions}
              rows={4}
              className="sm:col-span-2"
            />
            <TextArea
              label="Additional message"
              value={additionalMessages}
              onChange={setAdditionalMessages}
              rows={3}
              className="sm:col-span-2"
            />
            <TextArea
              label="Internal notes (staff only)"
              value={internalNotes}
              onChange={setInternalNotes}
              rows={2}
              className="sm:col-span-2"
            />
          </div>
        </section>

        {/* Sticky save */}
        <div className="sticky bottom-4 flex justify-end">
          <button
            type="button"
            onClick={handleCreate}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white shadow-lg hover:bg-teal-700 disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Create order
          </button>
        </div>
      </div>
    </DashboardLayout>
  );
}

/* ──────────────────────── Reusable Inputs ──────────────────────── */
function Field({ label, value, onChange, type = "text", className = "" }) {
  return (
    <div className={className}>
      <label className="mb-1 block text-xs font-medium text-slate-600">
        {label}
      </label>
      <input
        type={type}
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500"
      />
    </div>
  );
}

function TextArea({ label, value, onChange, rows = 3, className = "" }) {
  return (
    <div className={className}>
      <label className="mb-1 block text-xs font-medium text-slate-600">
        {label}
      </label>
      <textarea
        rows={rows}
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500"
      />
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