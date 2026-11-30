// "use client";

// import { useEffect, useMemo, useState } from "react";
// import { useRouter } from "next/navigation";
// import DashboardLayout from "@/components/Dashboard/DashboardLayout";
// import { useAuth } from "@/context/AuthContext";
// import { normalizeRole } from "@/config/dashboardRoutes";
// import {
//   deleteOrder,
//   getAllOrders,
//   updateOrder,  
//   updateOrderStatus,
//   downloadOrderInvoicePdf
// } from "@/services/orderService";
// import {
//   ALL_ORDER_STATUSES,
//   getAllowedNextStatuses,
// } from "@/lib/orderStatusRules";
// import {
//   ChevronDown,
//   Download,
//   Eye,
//   Filter,
//   Package,
//   Pencil,
//   Search,
//   Trash2,
//   X,
//   RefreshCw,
//   User,
//   Wallet,
//   Truck,
//   ArrowRightLeft,
//   CalendarDays,
//   StickyNote,
//   Loader2,
//    DollarSign, 
//     FileText,  
// } from "lucide-react";
// import toast from "react-hot-toast";

// /* ─── Constants ─── */
// const PAYMENT_STATUSES = ["unpaid", "partial", "paid"];

// const paymentStatusLabel = {
//   unpaid: "Unpaid",
//   partial: "Partial Paid",
//   paid: "Paid",
// };
// const paymentStatusStyles = {
//   unpaid: "bg-rose-100 text-rose-800",
//   partial: "bg-amber-100 text-amber-800",
//   paid: "bg-emerald-100 text-emerald-800",
// };
// const orderStatusStyles = {
//   Pending: "bg-amber-100 text-amber-800",
//   Confirmed: "bg-sky-100 text-sky-800",
//   Processing: "bg-indigo-100 text-indigo-800",
//   "Ready for Shipment": "bg-purple-100 text-purple-800",
//   Shipped: "bg-cyan-100 text-cyan-800",
//   "In Transit": "bg-blue-100 text-blue-800",
//   "Out for Delivery": "bg-teal-100 text-teal-800",
//   Delivered: "bg-emerald-100 text-emerald-800",
//   "On Hold": "bg-slate-200 text-slate-800",
//   Cancelled: "bg-rose-100 text-rose-800",
// };

// /* ─── Helpers ─── */
// const formatCurrency = (v) => `$${Number(v || 0).toFixed(2)}`;
// const formatDateLabel = (v) => {
//   if (!v) return "—";
//   const d = new Date(v);
//   return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleDateString("en-GB", {
//     day: "numeric", month: "short", year: "numeric",
//   });
// };
// const formatDateTimeLabel = (v) => {
//   if (!v) return "—";
//   const d = new Date(v);
//   return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleString("en-GB", {
//     day: "numeric", month: "short", year: "numeric",
//     hour: "2-digit", minute: "2-digit",
//   });
// };
// const getImageUrl = (image) => {
//   if (!image) return "";
//   if (typeof image === "string") return image;
//   if (typeof image === "object") return image.url || image.src || "";
//   return "";
// };
// const getId = (o) => o?._id || o?.id || "";

// /* Convert ISO → value for <input type="datetime-local"> */
// const toDateTimeLocalValue = (date) => {
//   if (!date) return "";
//   const d = date instanceof Date ? date : new Date(date);
//   if (Number.isNaN(d.getTime())) return "";
//   const pad = (n) => String(n).padStart(2, "0");
//   return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
//     d.getHours()
//   )}:${pad(d.getMinutes())}`;
// };

// /* ═══════════════════════════════════════════════════════════
//    Status Change Modal
//    ═══════════════════════════════════════════════════════════ */
// function StatusChangeModal({ order, onClose, onSaved }) {
//   const allowed = getAllowedNextStatuses(
//     order.orderStatus,
//     order.orderStatusHistory || []
//   );

//   const [status, setStatus] = useState(allowed[0] || "");
//   const [changedAt, setChangedAt] = useState(
//     toDateTimeLocalValue(new Date())
//   );
//   const [note, setNote] = useState("");
//   const [saving, setSaving] = useState(false);

//   const canSubmit = Boolean(status) && !saving;

//   // const handleSubmit = async () => {
//   //   if (!canSubmit) return;
//   //   try {
//   //     setSaving(true);
//   //     const isoDate = changedAt ? new Date(changedAt).toISOString() : "";
//   //     await updateOrderStatus(getId(order), status, note, isoDate);
//   //     toast.success(`Status updated to ${status}`);
//   //     onSaved?.();
//   //     onClose?.();
//   //   } catch (err) {
//   //     toast.error(
//   //       err?.response?.data?.error || err.message || "Failed to update status"
//   //     );
//   //   } finally {
//   //     setSaving(false);
//   //   }
//   // };

//   const handleSubmit = async () => {
//   if (!canSubmit) return;
//   try {
//     setSaving(true);
//     const isoDate = changedAt ? new Date(changedAt).toISOString() : "";

//     // ▼ changed: capture the response
//     const res = await updateOrderStatus(getId(order), status, note, isoDate);

//     toast.success(`Status updated to ${status}`);

//     // ▼ NEW: email delivery feedback
//     if (res?.emailDelivery?.sent) {
//       toast.success("Status email sent to customer & sales");
//     } else if (
//       res?.emailDelivery &&
//       !res.emailDelivery.sent &&
//       res.emailDelivery.message
//     ) {
//       toast(`Email skipped: ${res.emailDelivery.message}`, { icon: "ℹ️" });
//     }

//     onSaved?.();
//     onClose?.();
//   } catch (err) {
//     toast.error(
//       err?.response?.data?.error || err.message || "Failed to update status"
//     );
//   } finally {
//     setSaving(false);
//   }
// };

//   return (
//     <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
//       <div className="w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl">
//         {/* Header */}
//         <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-6 py-4">
//           <div className="min-w-0">
//             <p className="text-xs uppercase tracking-[0.25em] text-teal-600">
//               Update order status
//             </p>
//             <h3 className="mt-1 truncate text-lg font-semibold text-slate-900">
//               {order.orderNumber}
//             </h3>
//             <p className="mt-1 text-xs text-slate-500">
//               Current status:{" "}
//               <span className="font-semibold text-slate-800">
//                 {order.orderStatus}
//               </span>
//             </p>
//           </div>
//           <button
//             type="button"
//             onClick={onClose}
//             className="rounded-full bg-slate-100 p-2 text-slate-600 hover:bg-slate-200"
//             aria-label="Close"
//           >
//             <X className="h-4 w-4" />
//           </button>
//         </div>

//         {/* Body */}
//         <div className="space-y-4 px-6 py-5">
//           {allowed.length === 0 ? (
//             <div className="rounded-2xl bg-rose-50 p-4 text-sm text-rose-700 ring-1 ring-rose-200">
//               This order is in a terminal state (<strong>{order.orderStatus}</strong>)
//               and can no longer be changed.
//             </div>
//           ) : (
//             <>
//               {/* Status */}
//               <div>
//                 <label className="mb-1 flex items-center gap-2 text-sm font-medium text-slate-700">
//                   <ArrowRightLeft className="h-4 w-4 text-teal-600" />
//                   New status
//                 </label>
//                 <select
//                   value={status}
//                   onChange={(e) => setStatus(e.target.value)}
//                   className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500"
//                 >
//                   {allowed.map((s) => (
//                     <option key={s} value={s}>
//                       {s}
//                     </option>
//                   ))}
//                 </select>
//                 <p className="mt-1 text-xs text-slate-500">
//                   Only valid next statuses are shown.
//                 </p>
//               </div>

//               {/* Date */}
//               <div>
//                 <label className="mb-1 flex items-center gap-2 text-sm font-medium text-slate-700">
//                   <CalendarDays className="h-4 w-4 text-teal-600" />
//                   Status date &amp; time
//                 </label>
//                 <input
//                   type="datetime-local"
//                   value={changedAt}
//                   onChange={(e) => setChangedAt(e.target.value)}
//                   className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500"
//                 />
//                 <p className="mt-1 text-xs text-slate-500">
//                   You can choose any past or future date.
//                 </p>
//               </div>

//               {/* Note */}
//               <div>
//                 <label className="mb-1 flex items-center gap-2 text-sm font-medium text-slate-700">
//                   <StickyNote className="h-4 w-4 text-teal-600" />
//                   Note <span className="text-xs text-slate-400">(optional)</span>
//                 </label>
//                 <textarea
//                   rows={3}
//                   value={note}
//                   onChange={(e) => setNote(e.target.value)}
//                   placeholder="e.g. Dispatched via DHL, tracking #12345…"
//                   className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500"
//                 />
//               </div>
//             </>
//           )}
//         </div>

//         {/* Footer */}
//         <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-6 py-4">
//           <button
//             type="button"
//             onClick={onClose}
//             className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
//           >
//             Cancel
//           </button>
//           <button
//             type="button"
//             onClick={handleSubmit}
//             disabled={!canSubmit}
//             className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
//           >
//             {saving ? (
//               <Loader2 className="h-4 w-4 animate-spin" />
//             ) : (
//               <ArrowRightLeft className="h-4 w-4" />
//             )}
//             Save status
//           </button>
//         </div>
//       </div>
//     </div>
//   );
// }


// /* ═══════════════════════════════════════════════════════════
//    Payment Change Modal
//    ═══════════════════════════════════════════════════════════ */
// function PaymentChangeModal({ order, onClose, onSaved }) {
//   const [paymentStatus, setPaymentStatus] = useState(
//     order.paymentStatus || "unpaid"
//   );
//   const [paidAmount, setPaidAmount] = useState(
//     Number(order.paidAmount || 0)
//   );
//   const [paymentNotes, setPaymentNotes] = useState(order.paymentNotes || "");
//   const [saving, setSaving] = useState(false);

//   const total = Number(order.total || 0);

//   const handleSubmit = async () => {
//     try {
//       setSaving(true);
//       await updateOrder(getId(order), {
//         paymentStatus,
//         paidAmount: Number(paidAmount) || 0,
//         paymentNotes,
//       });
//       toast.success("Payment status updated");
//       onSaved?.();
//       onClose?.();
//     } catch (err) {
//       toast.error(
//         err?.response?.data?.error || err.message || "Failed to update payment"
//       );
//     } finally {
//       setSaving(false);
//     }
//   };

//   return (
//     <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
//       <div className="w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl">
//         {/* Header */}
//         <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-6 py-4">
//           <div className="min-w-0">
//             <p className="text-xs uppercase tracking-[0.25em] text-teal-600">
//               Update payment status
//             </p>
//             <h3 className="mt-1 truncate text-lg font-semibold text-slate-900">
//               {order.orderNumber}
//             </h3>
//             <p className="mt-1 text-xs text-slate-500">
//               Current:{" "}
//               <span className="font-semibold text-slate-800">
//                 {paymentStatusLabel[order.paymentStatus] || order.paymentStatus}
//               </span>
//             </p>
//           </div>
//           <button
//             type="button"
//             onClick={onClose}
//             className="rounded-full bg-slate-100 p-2 text-slate-600 hover:bg-slate-200"
//             aria-label="Close"
//           >
//             <X className="h-4 w-4" />
//           </button>
//         </div>

//         {/* Body */}
//         <div className="space-y-4 px-6 py-5">
//           {/* Payment status */}
//           <div>
//             <label className="mb-1 flex items-center gap-2 text-sm font-medium text-slate-700">
//               <Wallet className="h-4 w-4 text-teal-600" />
//               Payment status
//             </label>
//             <select
//               value={paymentStatus}
//               onChange={(e) => {
//                 const val = e.target.value;
//                 setPaymentStatus(val);
//                 if (val === "paid") setPaidAmount(total);
//                 if (val === "unpaid") setPaidAmount(0);
//               }}
//               className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500"
//             >
//               <option value="unpaid">Unpaid</option>
//               <option value="partial">Partial Paid</option>
//               <option value="paid">Paid</option>
//             </select>
//           </div>

//           {/* Paid amount */}
//           <div>
//             <label className="mb-1 flex items-center gap-2 text-sm font-medium text-slate-700">
//               <DollarSign className="h-4 w-4 text-teal-600" />
//               Paid amount
//             </label>
//             <input
//               type="number"
//               min={0}
//               max={total}
//               step="0.01"
//               value={paidAmount}
//               onChange={(e) => {
//                 const val = Number(e.target.value) || 0;
//                 setPaidAmount(val);
//                 // auto-derive payment status
//                 if (val <= 0) setPaymentStatus("unpaid");
//                 else if (val >= total) setPaymentStatus("paid");
//                 else setPaymentStatus("partial");
//               }}
//               className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500"
//             />
//             <p className="mt-1 text-xs text-slate-500">
//               Order total: <strong>{formatCurrency(total)}</strong>. Status
//               auto-adjusts unless you override it above.
//             </p>
//           </div>

//           {/* Notes */}
//           <div>
//             <label className="mb-1 flex items-center gap-2 text-sm font-medium text-slate-700">
//               <StickyNote className="h-4 w-4 text-teal-600" />
//               Payment note{" "}
//               <span className="text-xs text-slate-400">(optional)</span>
//             </label>
//             <textarea
//               rows={3}
//               value={paymentNotes}
//               onChange={(e) => setPaymentNotes(e.target.value)}
//               placeholder="e.g. Paid via wire transfer #TRX-12345"
//               className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500"
//             />
//           </div>
//         </div>

//         {/* Footer */}
//         <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-6 py-4">
//           <button
//             type="button"
//             onClick={onClose}
//             className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
//           >
//             Cancel
//           </button>
//           <button
//             type="button"
//             onClick={handleSubmit}
//             disabled={saving}
//             className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
//           >
//             {saving ? (
//               <Loader2 className="h-4 w-4 animate-spin" />
//             ) : (
//               <Wallet className="h-4 w-4" />
//             )}
//             Save payment
//           </button>
//         </div>
//       </div>
//     </div>
//   );
// }

// /* ═══════════════════════════════════════════════════════════
//    Main Page
//    ═══════════════════════════════════════════════════════════ */
// export default function AdminOrdersPage() {
//   const router = useRouter();
//   const { userProfile } = useAuth();
//   const role = normalizeRole(userProfile?.role);
//   const isStaff = role === "admin" || role === "moderator";
//   const isAdmin = role === "admin";

//   const [loading, setLoading] = useState(true);
//   const [orders, setOrders] = useState([]);
//   const [refreshing, setRefreshing] = useState(false);

//   const [searchTerm, setSearchTerm] = useState("");
//   const [orderStatusFilter, setOrderStatusFilter] = useState("all");
//   const [paymentStatusFilter, setPaymentStatusFilter] = useState("all");
//   const [placedDate, setPlacedDate] = useState(""); // YYYY-MM-DD
//   const [placedMonth, setPlacedMonth] = useState("");
// const [placedYear, setPlacedYear] = useState("");
//   const [sortBy, setSortBy] = useState("newest");

//   const [activeOrder, setActiveOrder] = useState(null); // view modal
//   const [statusModalOrder, setStatusModalOrder] = useState(null); // status modal
//   const [paymentModalOrder, setPaymentModalOrder] = useState(null);
//   const [expandedOrderId, setExpandedOrderId] = useState(null);
//   const [deletingId, setDeletingId] = useState("");

//   const loadOrders = async (silent = false) => {
//     try {
//       silent ? setRefreshing(true) : setLoading(true);
//       const data = await getAllOrders({ limit: 500 });
//       setOrders(data.orders || []);
//     } catch (error) {
//       toast.error(
//         error?.response?.data?.error || error.message || "Failed to load orders"
//       );
//     } finally {
//       setLoading(false);
//       setRefreshing(false);
//     }
//   };

//   useEffect(() => {
//     if (isStaff) loadOrders();
//     else setLoading(false);
//   }, [isStaff]);

//  const handleDownload = async (order) => {
//   try {
//     const blob = await downloadOrderInvoicePdf(getId(order));
//     const url = URL.createObjectURL(blob);
//     const link = document.createElement("a");
//     link.href = url;
//     link.download = `${order.orderNumber || "order"}-invoice.pdf`;
//     document.body.appendChild(link);
//     link.click();
//     link.remove();
//     URL.revokeObjectURL(url);
//   } catch (err) {
//     toast.error(
//       err?.response?.data?.error || err.message || "Failed to download PDF"
//     );
//   }
// };

//   const handleDelete = async (order) => {
//     if (!isAdmin) return;
//     if (!confirm(`Delete order ${order.orderNumber}? This cannot be undone.`))
//       return;
//     try {
//       setDeletingId(getId(order));
//       await deleteOrder(getId(order));
//       toast.success("Order deleted");
//       setActiveOrder(null);
//       await loadOrders(true);
//     } catch (error) {
//       toast.error(
//         error?.response?.data?.error || error.message || "Failed to delete order"
//       );
//     } finally {
//       setDeletingId("");
//     }
//   };

//   const handleEdit = (order) => {
//     router.push(
//       `/dashboard/orders/edit?orderId=${encodeURIComponent(getId(order))}`
//     );
//   };

//   const toggleOrderExpand = (orderId) => {
//     setExpandedOrderId((prev) => (prev === orderId ? null : orderId));
//   };

// //  const filteredOrders = useMemo(() => {
// //   const term = searchTerm.trim().toLowerCase();

// //   // Single "placed on" day — filters by order.createdAt
// //   const dayStart = placedDate
// //     ? new Date(`${placedDate}T00:00:00`).getTime()
// //     : null;
// //   const dayEnd = placedDate
// //     ? new Date(`${placedDate}T23:59:59.999`).getTime()
// //     : null;

// //   const list = orders.filter((order) => {
// //     if (orderStatusFilter !== "all" && order.orderStatus !== orderStatusFilter)
// //       return false;
// //     if (
// //       paymentStatusFilter !== "all" &&
// //       order.paymentStatus !== paymentStatusFilter
// //     )
// //       return false;

// //     if (term) {
// //       const hay = [
// //         order.orderNumber,
// //         order.customerSnapshot?.name,
// //         order.customerSnapshot?.email,
// //         order.customerSnapshot?.phone,
// //         order.customerSnapshot?.companyName,
// //       ]
// //         .filter(Boolean)
// //         .join(" ")
// //         .toLowerCase();
// //       if (!hay.includes(term)) return false;
// //     }

// //     // Placed-date filter
// //     const t = order.createdAt ? new Date(order.createdAt).getTime() : NaN;
// //     if (!Number.isNaN(t) && dayStart !== null && dayEnd !== null) {
// //       if (t < dayStart || t > dayEnd) return false;
// //     }

// //     return true;
// //   });

// //   return [...list].sort((a, b) => {
// //     if (sortBy === "oldest") return new Date(a.createdAt) - new Date(b.createdAt);
// //     if (sortBy === "total-high") return Number(b.total || 0) - Number(a.total || 0);
// //     if (sortBy === "total-low") return Number(a.total || 0) - Number(b.total || 0);
// //     return new Date(b.createdAt) - new Date(a.createdAt);
// //   });
// // }, [
// //   orders,
// //   searchTerm,
// //   orderStatusFilter,
// //   paymentStatusFilter,
// //   placedDate,
// //   sortBy,
// // ]);

// const filteredOrders = useMemo(() => {
//   const term = searchTerm.trim().toLowerCase();

//   const list = orders.filter((order) => {
//     // Order status filter
//     if (
//       orderStatusFilter !== "all" &&
//       order.orderStatus !== orderStatusFilter
//     ) {
//       return false;
//     }

//     // Payment status filter
//     if (
//       paymentStatusFilter !== "all" &&
//       order.paymentStatus !== paymentStatusFilter
//     ) {
//       return false;
//     }

//     // Search filter
//     if (term) {
//       const hay = [
//         order.orderNumber,
//         order.customerSnapshot?.name,
//         order.customerSnapshot?.email,
//         order.customerSnapshot?.phone,
//         order.customerSnapshot?.companyName,
//       ]
//         .filter(Boolean)
//         .join(" ")
//         .toLowerCase();

//       if (!hay.includes(term)) return false;
//     }

//     // Placed date / month / year filter
//     if (placedDate || placedMonth || placedYear) {
//       if (!order.createdAt) return false;

//       const orderDate = new Date(order.createdAt);

//       if (Number.isNaN(orderDate.getTime())) return false;

//       const year = String(orderDate.getFullYear());
//       const month = String(orderDate.getMonth() + 1).padStart(2, "0");
//       const day = String(orderDate.getDate()).padStart(2, "0");

//       const orderDateString = `${year}-${month}-${day}`;
//       const orderMonthString = `${year}-${month}`;

//       // Exact date
//       if (placedDate && orderDateString !== placedDate) {
//         return false;
//       }

//       // Month
//       if (placedMonth && orderMonthString !== placedMonth) {
//         return false;
//       }

//       // Year
//       if (placedYear && year !== placedYear) {
//         return false;
//       }
//     }

//     return true;
//   });

//   return [...list].sort((a, b) => {
//     if (sortBy === "oldest") {
//       return new Date(a.createdAt) - new Date(b.createdAt);
//     }

//     if (sortBy === "total-high") {
//       return Number(b.total || 0) - Number(a.total || 0);
//     }

//     if (sortBy === "total-low") {
//       return Number(a.total || 0) - Number(b.total || 0);
//     }

//     return new Date(b.createdAt) - new Date(a.createdAt);
//   });
// }, [
//   orders,
//   searchTerm,
//   orderStatusFilter,
//   paymentStatusFilter,
//   placedDate,
//   placedMonth,
//   placedYear,
//   sortBy,
// ]);
//   const totals = useMemo(() => {
//     const count = filteredOrders.length;
//     const revenue = filteredOrders.reduce((s, o) => s + Number(o.total || 0), 0);
//     const unpaid = filteredOrders.filter((o) => o.paymentStatus === "unpaid").length;
//     return { count, revenue, unpaid };
//   }, [filteredOrders]);

// // const clearFilters = () => {
// //   setSearchTerm("");
// //   setOrderStatusFilter("all");
// //   setPaymentStatusFilter("all");
// //   setPlacedDate("");
// //   setSortBy("newest");
// // };

// const clearFilters = () => {
//   setSearchTerm("");
//   setOrderStatusFilter("all");
//   setPaymentStatusFilter("all");

//   setPlacedDate("");
//   setPlacedMonth("");
//   setPlacedYear("");

//   setSortBy("newest");
// };

//   if (!isStaff) {
//     return (
//       <DashboardLayout>
//         <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
//           <h1 className="text-2xl font-bold text-slate-900">Order Management</h1>
//           <p className="mt-2 text-slate-600">
//             Only admin/moderator can access the order management route.
//           </p>
//         </div>
//       </DashboardLayout>
//     );
//   }

//   return (
//     <DashboardLayout>
//       <div className="space-y-6 [color-scheme:light]">
//         {/* Header */}
//         <div className="rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 p-6 text-white shadow-xl">
//           <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
//             <div className="max-w-2xl">
//               <p className="text-sm uppercase tracking-[0.3em] text-teal-200/80">
//                 Admin orders
//               </p>
//               <h1 className="mt-2 text-3xl font-semibold md:text-4xl">
//                 Order Management
//               </h1>
//               <p className="mt-3 text-sm leading-6 text-slate-200 md:text-base">
//                 Review every placed order, search, filter, update status, download,
//                 edit, or delete.
//               </p>
//             </div>
//             <div className="grid grid-cols-3 gap-3 rounded-2xl border border-white/10 bg-white/5 p-3 text-sm">
//               <div>
//                 <div className="text-slate-300">Count</div>
//                 <div className="text-lg font-semibold">{totals.count}</div>
//               </div>
//               <div>
//                 <div className="text-slate-300">Revenue</div>
//                 <div className="text-lg font-semibold">
//                   {formatCurrency(totals.revenue)}
//                 </div>
//               </div>
//               <div>
//                 <div className="text-slate-300">Unpaid</div>
//                 <div className="text-lg font-semibold">{totals.unpaid}</div>
//               </div>
//             </div>
//           </div>
//         </div>

//         {/* Filters */}
//         <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
//           <div className="flex items-center justify-between gap-2">
//             <div className="flex items-center gap-2 text-slate-900">
//               <Filter className="h-5 w-5 text-teal-600" />
//               <div>
//                 <h2 className="text-lg font-semibold">Search, filter and sort</h2>
//                 <p className="text-sm text-slate-600">
//                   Find orders by number, customer, status, or date.
//                 </p>
//               </div>
//             </div>
          
//           </div>

//           <div className="mt-4 space-y-3">
//             <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 focus-within:border-teal-500">
//               <Search className="h-4 w-4 text-slate-400" />
//               <input
//                 value={searchTerm}
//                 onChange={(e) => setSearchTerm(e.target.value)}
//                 placeholder="Search order no, customer name, email or phone"
//                 className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
//               />
//               {searchTerm ? (
//                 <button
//                   type="button"
//                   onClick={() => setSearchTerm("")}
//                   className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
//                   aria-label="Clear search"
//                 >
//                   <X className="h-3.5 w-3.5" />
//                 </button>
//               ) : null}
//             </label>

// <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
//     {/* Order Status Filter */}
//   <select
//     value={orderStatusFilter}
//     onChange={(e) => setOrderStatusFilter(e.target.value)}
//     className="min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500"
//   >
//     <option value="all">All order statuses</option>
//     {ALL_ORDER_STATUSES.map((s) => (
//       <option key={s} value={s}>
//         {s}
//       </option>
//     ))}
//   </select>

//   {/* Payment Status Filter */}
//   <select
//     value={paymentStatusFilter}
//     onChange={(e) => setPaymentStatusFilter(e.target.value)}
//     className="min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500"
//   >
//     <option value="all">All payment statuses</option>
//     {PAYMENT_STATUSES.map((s) => (
//       <option key={s} value={s}>
//         {paymentStatusLabel[s]}
//       </option>
//     ))}
//   </select>

//   {/* Sort Filter */}
//   <select
//     value={sortBy}
//     onChange={(e) => setSortBy(e.target.value)}
//     className="min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500"
//   >
//     <option value="newest">Sort: Newest</option>
//     <option value="oldest">Sort: Oldest</option>
//     <option value="total-high">Sort: Total (high → low)</option>
//     <option value="total-low">Sort: Total (low → high)</option>
//   </select>
// {/* Placed Date Filter */}
// <label className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
//   <span className="whitespace-nowrap text-xs font-medium text-slate-500">
//     Date
//   </span>

//   <input
//     type="date"
//     value={placedDate}
//     onChange={(e) => setPlacedDate(e.target.value)}
//     className="min-w-0 w-full bg-transparent text-sm text-slate-900 outline-none"
//   />

//   {placedDate && (
//     <button
//       type="button"
//       onClick={() => setPlacedDate("")}
//       className="rounded-full p-1 text-slate-400 hover:bg-slate-100"
//     >
//       <X className="h-3.5 w-3.5" />
//     </button>
//   )}
// </label>

// {/* Placed Month Filter */}
// <label className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
//   <span className="whitespace-nowrap text-xs font-medium text-slate-500">
//     Month
//   </span>

//   <input
//     type="month"
//     value={placedMonth}
//     onChange={(e) => setPlacedMonth(e.target.value)}
//     className="min-w-0 w-full bg-transparent text-sm text-slate-900 outline-none"
//   />

//   {placedMonth && (
//     <button
//       type="button"
//       onClick={() => setPlacedMonth("")}
//       className="rounded-full p-1 text-slate-400 hover:bg-slate-100"
//     >
//       <X className="h-3.5 w-3.5" />
//     </button>
//   )}
// </label>

// {/* Placed Year Filter */}
// <label className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
//   <span className="whitespace-nowrap text-xs font-medium text-slate-500">
//     Year
//   </span>

//   <select
//     value={placedYear}
//     onChange={(e) => setPlacedYear(e.target.value)}
//     className="min-w-0 w-full bg-transparent text-sm text-slate-900 outline-none"
//   >
//     <option value="">All years</option>

//     {[...new Set(
//       orders
//         .filter((order) => order.createdAt)
//         .map((order) => new Date(order.createdAt).getFullYear())
//         .filter((year) => Number.isFinite(year))
//     )]
//       .sort((a, b) => b - a)
//       .map((year) => (
//         <option key={year} value={String(year)}>
//           {year}
//         </option>
//       ))}
//   </select>
// </label>

//   {/* Clear Filters - Reduced Width */}
//   <button
//     type="button"
//     onClick={clearFilters}
//     className="w-fit justify-self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
//   >
//     Clear
//   </button>
// </div>

//           </div>
//         </div>

//         {/* List */}
//         {loading ? (
//           <div className="rounded-2xl bg-white p-6 text-slate-600 shadow-sm ring-1 ring-slate-200">
//             Loading orders...
//           </div>
//         ) : filteredOrders.length === 0 ? (
//           <div className="rounded-2xl bg-white p-6 text-slate-600 shadow-sm ring-1 ring-slate-200">
//             No orders found.
//           </div>
//         ) : (
//           <div className="grid gap-4">
//             {filteredOrders.map((order) => {
//               const orderId = getId(order);
//               const isExpanded = expandedOrderId === orderId;
//               const orderStatusClass =
//                 orderStatusStyles[order.orderStatus] || "bg-slate-100 text-slate-700";
//               const payStatusClass =
//                 paymentStatusStyles[order.paymentStatus] || "bg-slate-100 text-slate-700";
//               const nextAllowed = getAllowedNextStatuses(
//                 order.orderStatus,
//                 order.orderStatusHistory || []
//               );
//               const canChangeStatus = nextAllowed.length > 0;

//               return (
//                 <article
//                   key={orderId}
//                   className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-200"
//                 >
//                   {/* Mobile */}
//                <div className="space-y-4 p-5 lg:hidden">
//   {/* Order # + Status */}
//   <div className="flex items-center justify-between gap-2">
//     <p className="min-w-0 truncate text-sm font-semibold text-slate-900">
//       {order.orderNumber}
//     </p>
//     <span
//       className={`shrink-0 inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${orderStatusClass}`}
//     >
//       {order.orderStatus}
//     </span>
//   </div>

//   {/* Customer */}
//   <div className="min-w-0">
//     <p className="truncate text-sm font-normal text-slate-700">
//       {order.customerSnapshot?.name || "N/A"}
//     </p>
//     <p className="truncate text-xs text-slate-500">
//       {order.customerSnapshot?.email || ""}
//     </p>
//   </div>

//   {/* Placed / Total / Paid / Due — 2×2 grid on tiny phones, 4 across at sm+ */}
//   <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 px-3 py-2 text-[11px] ring-1 ring-slate-200 sm:grid-cols-4">
//     <div className="min-w-0">
//       <p className="text-[9px] uppercase tracking-[0.12em] text-slate-500">
//         Placed
//       </p>
//       <p className="mt-0.5 truncate text-slate-700">
//         {formatDateLabel(order.createdAt)}
//       </p>
//     </div>
//     <div className="min-w-0">
//       <p className="text-[9px] uppercase tracking-[0.12em] text-slate-500">
//         Total
//       </p>
//       <p className="mt-0.5 truncate font-semibold text-slate-900">
//         {formatCurrency(order.total)}
//       </p>
//     </div>
//     <div className="min-w-0">
//       <p className="text-[9px] uppercase tracking-[0.12em] text-slate-500">
//         Paid
//       </p>
//       <p className="mt-0.5 truncate font-medium text-emerald-700">
//         {formatCurrency(order.paidAmount)}
//       </p>
//     </div>
//     <div className="min-w-0">
//       <p className="text-[9px] uppercase tracking-[0.12em] text-slate-500">
//         Due
//       </p>
//       <p
//         className={`mt-0.5 truncate font-semibold ${
//           Number(order.total || 0) - Number(order.paidAmount || 0) > 0
//             ? "text-rose-700"
//             : "text-slate-500"
//         }`}
//       >
//         {formatCurrency(
//           Math.max(
//             Number(order.total || 0) - Number(order.paidAmount || 0),
//             0
//           )
//         )}
//       </p>
//     </div>
//   </div>

//   {/* Payment status pill on its own row (row 1 already has status) */}
//   <button
//     type="button"
//     onClick={() => setPaymentModalOrder(order)}
//     title="Change payment status"
//     className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold hover:ring-2 hover:ring-teal-300 ${payStatusClass}`}
//   >
//     <Wallet className="h-3 w-3 opacity-70" />
//     <span>{paymentStatusLabel[order.paymentStatus] || order.paymentStatus}</span>
//   </button>

//   {/* Actions — wrap on tiny phones, inline at sm+ */}
//   <div className="flex flex-wrap gap-2">
//     <button
//       type="button"
//       onClick={() => setActiveOrder(order)}
//       className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-3 py-2 text-xs font-medium text-white hover:bg-teal-700 sm:flex-none sm:px-4 sm:text-sm"
//     >
//       <Eye className="h-4 w-4" />
//       <span>View</span>
//     </button>
//     <button
//       type="button"
//       onClick={() => setStatusModalOrder(order)}
//       disabled={!canChangeStatus}
//       className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none sm:px-4 sm:text-sm"
//     >
//       <ArrowRightLeft className="h-4 w-4" />
//       <span>Status</span>
//     </button>
//     <button
//       type="button"
//       onClick={() => setPaymentModalOrder(order)}
//       className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-medium text-white hover:bg-emerald-700 sm:flex-none sm:px-4 sm:text-sm"
//     >
//       <Wallet className="h-4 w-4" />
//       <span>Payment</span>
//     </button>
//     <button
//       type="button"
//       onClick={() => handleEdit(order)}
//       className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs font-medium text-white hover:bg-amber-600 sm:flex-none sm:px-4 sm:text-sm"
//     >
//       <Pencil className="h-4 w-4" />
//       <span>Edit</span>
//     </button>
//     <button
//       type="button"
//       onClick={() => handleDownload(order)}
//       className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-950 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800 sm:flex-none sm:px-4 sm:text-sm"
//     >
//       <Download className="h-4 w-4" />
//       <span>Download</span>
//     </button>
//     <button
//       type="button"
//       onClick={() => toggleOrderExpand(orderId)}
//       className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 hover:bg-slate-50 sm:flex-none sm:px-4 sm:text-sm"
//     >
//       <ChevronDown
//         className={`h-4 w-4 transition ${isExpanded ? "rotate-180" : ""}`}
//       />
//       <span>{isExpanded ? "Collapse" : "Expand"}</span>
//     </button>
//   </div>
// </div>

//                   {/* Desktop */}
//                   <div
//                     className={`${
//                       isExpanded ? "block" : "hidden"
//                     } border-t border-slate-200 bg-slate-50 p-5 lg:block`}
//                   >
//                   <div className="grid gap-2 border-t border-slate-200 bg-slate-50 px-3 py-2 text-[11px] sm:grid-cols-2 lg:grid-cols-[0.9fr_0.9fr_1.2fr_0.8fr_0.65fr_0.7fr_0.7fr_auto] lg:items-center">
//   {/* Order # */}
//   <div className="min-w-0">
//     <p className="text-[9px] uppercase tracking-[0.12em] text-slate-500">
//       Order #
//     </p>
//     <p className="mt-0.5 truncate text-[11px] font-semibold text-slate-900">
//       {order.orderNumber}
//     </p>
//   </div>

//   {/* Customer */}
//   <div className="min-w-0">
//     <p className="text-[9px] uppercase tracking-[0.12em] text-slate-500">
//       Customer
//     </p>
//     <p className="mt-0.5 truncate text-[11px] font-medium text-slate-900">
//       {order.customerSnapshot?.name || "N/A"}
//     </p>
//   </div>

//   {/* Email */}
//   <div className="min-w-0">
//     <p className="text-[9px] uppercase tracking-[0.12em] text-slate-500">
//       Email
//     </p>
//     <p className="mt-0.5 truncate text-[11px] text-slate-700">
//       {order.customerSnapshot?.email || "—"}
//     </p>
//   </div>

//   {/* Total / Paid / Due (stacked) */}
//   <div className="min-w-0">
//     <p className="text-[9px] uppercase tracking-[0.12em] text-slate-500">
//       Amounts
//     </p>
//     <p className="mt-0.5 text-[11px] font-semibold leading-tight text-slate-900">
//       {formatCurrency(order.total)}
//     </p>
//     <p className="text-[9px] leading-tight text-emerald-700">
//       Paid {formatCurrency(order.paidAmount)}
//     </p>
//     <p
//       className={`text-[9px] leading-tight ${
//         Number(order.total || 0) - Number(order.paidAmount || 0) > 0
//           ? "font-semibold text-rose-700"
//           : "text-slate-500"
//       }`}
//     >
//       Due{" "}
//       {formatCurrency(
//         Math.max(
//           Number(order.total || 0) - Number(order.paidAmount || 0),
//           0
//         )
//       )}
//     </p>
//   </div>

//   {/* Placed */}
//   <div className="min-w-0">
//     <p className="text-[9px] uppercase tracking-[0.12em] text-slate-500">
//       Placed
//     </p>
//     <p className="mt-0.5 text-[11px] text-slate-700">
//       {formatDateLabel(order.createdAt)}
//     </p>
//   </div>

//   {/* Order status */}
//   <div className="min-w-0">
//     <p className="text-[9px] uppercase tracking-[0.12em] text-slate-500">
//       Status
//     </p>
//     <button
//       type="button"
//       onClick={() => setStatusModalOrder(order)}
//       disabled={!canChangeStatus}
//       title={
//         canChangeStatus ? "Change status" : "No further transitions allowed"
//       }
//       className={`mt-0.5 inline-flex w-full items-center justify-between gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${orderStatusClass} disabled:cursor-not-allowed disabled:opacity-70`}
//     >
//       <span className="truncate">{order.orderStatus}</span>
//       <ArrowRightLeft className="h-2.5 w-2.5 shrink-0 opacity-80" />
//     </button>
//   </div>

//   {/* Payment */}
//   <div className="min-w-0">
//     <p className="text-[9px] uppercase tracking-[0.12em] text-slate-500">
//       Payment
//     </p>
//     <button
//       type="button"
//       onClick={() => setPaymentModalOrder(order)}
//       title="Change payment status"
//       className={`mt-0.5 inline-flex w-full items-center justify-between gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold hover:ring-2 hover:ring-teal-300 ${payStatusClass}`}
//     >
//       <span className="truncate">
//         {paymentStatusLabel[order.paymentStatus] || order.paymentStatus}
//       </span>
//       <Wallet className="h-2.5 w-2.5 shrink-0 opacity-70" />
//     </button>
//   </div>

//   {/* Actions */}
//   <div className="flex flex-wrap justify-start gap-1 lg:justify-end">
//     <button
//       type="button"
//       onClick={() => setActiveOrder(order)}
//       className="inline-flex items-center justify-center rounded-md bg-teal-600 p-1.5 text-white hover:bg-teal-700"
//       title="View"
//     >
//       <Eye className="h-3 w-3" />
//     </button>
//     <button
//       type="button"
//       onClick={() => handleEdit(order)}
//       className="inline-flex items-center justify-center rounded-md bg-amber-500 p-1.5 text-white hover:bg-amber-600"
//       title="Edit"
//     >
//       <Pencil className="h-3 w-3" />
//     </button>
//     <button
//       type="button"
//       onClick={() => handleDownload(order)}
//       className="inline-flex items-center justify-center rounded-md bg-slate-950 p-1.5 text-white hover:bg-slate-800"
//       title="Download"
//     >
//       <Download className="h-3 w-3" />
//     </button>
//     {isAdmin ? (
//       <button
//         type="button"
//         onClick={() => handleDelete(order)}
//         disabled={deletingId === orderId}
//         className="inline-flex items-center justify-center rounded-md bg-rose-600 p-1.5 text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
//         title="Delete"
//       >
//         <Trash2 className="h-3 w-3" />
//       </button>
//     ) : null}
//   </div>
// </div>
//                   </div>
//                 </article>
//               );
//             })}
//           </div>
//         )}

//         {/* Status change modal */}
//         {statusModalOrder ? (
//           <StatusChangeModal
//             order={statusModalOrder}
//             onClose={() => setStatusModalOrder(null)}
//             onSaved={() => loadOrders(true)}
//           />
//         ) : null}

//         {paymentModalOrder ? (
//   <PaymentChangeModal
//     order={paymentModalOrder}
//     onClose={() => setPaymentModalOrder(null)}
//     onSaved={() => loadOrders(true)}
//   />
// ) : null}

//         {/* View modal (same as before — kept intact) */}
//         {/* View modal */}
// {activeOrder ? (
//   <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
//     <div className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-[28px] bg-white shadow-2xl">
//       {/* ───────────── Modal Header ───────────── */}
//       <div className="border-b border-slate-200 bg-white px-6 py-4">
//         <div className="flex flex-wrap items-start justify-between gap-3">
//           <div className="min-w-0">
//             <p className="text-xs uppercase tracking-[0.25em] text-teal-600">
//               Order detail
//             </p>
//             <h2 className="mt-1 truncate text-2xl font-semibold text-slate-900">
//               {activeOrder.orderNumber}
//             </h2>
//           </div>
//           <div className="flex shrink-0 items-center gap-2">
//             <button
//               type="button"
//               onClick={() => setStatusModalOrder(activeOrder)}
//               disabled={
//                 getAllowedNextStatuses(
//                   activeOrder.orderStatus,
//                   activeOrder.orderStatusHistory || []
//                 ).length === 0
//               }
//               className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60 sm:px-4"
//             >
//               <ArrowRightLeft className="h-4 w-4" />
//               <span className="hidden sm:inline">Change status</span>
//             </button>
//             <button
//               type="button"
//               onClick={() => setPaymentModalOrder(activeOrder)}
//               className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700 sm:px-4"
//             >
//               <Wallet className="h-4 w-4" />
//               <span className="hidden sm:inline">Payment</span>
//             </button>
//             <button
//               type="button"
//               onClick={() => handleEdit(activeOrder)}
//               className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-3 py-2 text-sm font-medium text-white hover:bg-amber-600 sm:px-4"
//             >
//               <Pencil className="h-4 w-4" />
//               <span className="hidden sm:inline">Edit</span>
//             </button>
//             <button
//               type="button"
//               onClick={() => handleDownload(activeOrder)}
//               className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 sm:px-4"
//             >
//               <Download className="h-4 w-4" />
//               <span className="hidden sm:inline">Download</span>
//             </button>
//             {isAdmin ? (
//               <button
//                 type="button"
//                 onClick={() => handleDelete(activeOrder)}
//                 disabled={deletingId === getId(activeOrder)}
//                 className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-3 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-60 sm:px-4"
//               >
//                 <Trash2 className="h-4 w-4" />
//                 <span className="hidden sm:inline">Delete</span>
//               </button>
//             ) : null}
//             <button
//               type="button"
//               onClick={() => setActiveOrder(null)}
//               className="rounded-full bg-slate-100 p-2 text-slate-600 hover:bg-slate-200"
//               aria-label="Close"
//             >
//               <X className="h-5 w-5" />
//             </button>
//           </div>
//         </div>

//         <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
//           <span
//             className={`rounded-full px-3 py-1 font-semibold ${
//               orderStatusStyles[activeOrder.orderStatus] ||
//               "bg-slate-100 text-slate-700"
//             }`}
//           >
//             {activeOrder.orderStatus}
//           </span>
//           <span
//             className={`rounded-full px-3 py-1 font-semibold ${
//               paymentStatusStyles[activeOrder.paymentStatus] ||
//               "bg-slate-100 text-slate-700"
//             }`}
//           >
//             {paymentStatusLabel[activeOrder.paymentStatus] ||
//               activeOrder.paymentStatus}
//           </span>
//           <span className="rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-700">
//             Placed: {formatDateTimeLabel(activeOrder.createdAt)}
//           </span>
//           <span className="rounded-full bg-slate-900 px-3 py-1 font-semibold text-white">
//             Total: {formatCurrency(activeOrder.total)}
//           </span>
//         </div>
//       </div>

//       {/* ───────────── Modal Body ───────────── */}
//       <div className="min-h-0 flex-1 overflow-y-auto bg-slate-50 px-6 py-6">
//         <div className="grid gap-6 lg:grid-cols-[1.05fr_1fr]">
//           {/* ═════════════ LEFT COLUMN ═════════════ */}
//           <section className="space-y-5">
//             {/* Customer Details */}
//             <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
//               <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
//                 <User className="h-4 w-4 text-teal-600" /> Customer Details
//               </h3>
//               <div className="mt-3 grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
//                 <p>
//                   <span className="text-slate-400">Name:</span>{" "}
//                   {activeOrder.customerSnapshot?.name || "—"}
//                 </p>
//                 <p>
//                   <span className="text-slate-400">Email:</span>{" "}
//                   {activeOrder.customerSnapshot?.email || "—"}
//                 </p>
//                 <p>
//                   <span className="text-slate-400">Phone:</span>{" "}
//                   {activeOrder.customerSnapshot?.phone || "—"}
//                 </p>
//                 <p>
//                   <span className="text-slate-400">Company:</span>{" "}
//                   {activeOrder.customerSnapshot?.companyName || "—"}
//                 </p>
//                 <p className="sm:col-span-2">
//                   <span className="text-slate-400">Address:</span>{" "}
//                   {activeOrder.customerSnapshot?.address || "—"}
//                 </p>
//                 <p>
//                   <span className="text-slate-400">City:</span>{" "}
//                   {activeOrder.customerSnapshot?.city || "—"}
//                 </p>
//                 <p>
//                   <span className="text-slate-400">State/Zone:</span>{" "}
//                   {activeOrder.customerSnapshot?.state ||
//                     activeOrder.customerSnapshot?.zone ||
//                     "—"}
//                 </p>
//                 <p>
//                   <span className="text-slate-400">Zip:</span>{" "}
//                   {activeOrder.customerSnapshot?.zipCode || "—"}
//                 </p>
//                 <p>
//                   <span className="text-slate-400">WhatsApp:</span>{" "}
//                   {activeOrder.customerSnapshot?.whatsappNumber || "—"}
//                 </p>
//                 {/* <p className="sm:col-span-2">
//                   <span className="text-slate-400">Address (optional):</span>{" "}
//                   {activeOrder.customerSnapshot?.addressOptional || "—"}
//                 </p> */}
//               </div>
//             </div>

//             {/* Invoice / Quote Meta (NEW) */}
//             <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
//               <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
//                 <FileText className="h-4 w-4 text-teal-600" /> Invoice / Quote
//                 Meta
//               </h3>
//               <div className="mt-3 grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
//                 <p>
//                   <span className="text-slate-400">Issue date:</span>{" "}
//                   {formatDateLabel(activeOrder.invoiceIssueDate)}
//                 </p>
//                 <p>
//                   <span className="text-slate-400">Validity date:</span>{" "}
//                   {formatDateLabel(activeOrder.invoiceValidityDate)}
//                 </p>
//                 <p>
//                   <span className="text-slate-400">Payment terms:</span>{" "}
//                   {activeOrder.paymentTerms || "—"}
//                 </p>
//                 <p>
//                   <span className="text-slate-400">Production time:</span>{" "}
//                   {activeOrder.productionTime || "—"}
//                 </p>
//                 <p>
//                   <span className="text-slate-400">Port of loading:</span>{" "}
//                   {activeOrder.portOfLoading || "—"}
//                 </p>
//                 <p>
//                   <span className="text-slate-400">Incoterms:</span>{" "}
//                   {activeOrder.incoterms || "—"}
//                 </p>
//                 <p className="sm:col-span-2">
//                   <span className="text-slate-400">Delivery address:</span>{" "}
//                   {activeOrder.deliveryAddress || "—"}
//                 </p>
//                 <div className="sm:col-span-2">
//                   <span className="text-slate-400">Bank details:</span>
//                   <p className="mt-1 whitespace-pre-wrap text-slate-700">
//                     {activeOrder.bankDetails || "—"}
//                   </p>
//                 </div>
//               </div>
//             </div>

//             {/* Payment Summary */}
//             <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
//               <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
//                 <Wallet className="h-4 w-4 text-teal-600" /> Payment Summary
//               </h3>
//               <div className="mt-3 space-y-1.5 text-sm text-slate-700">
//                 <div className="flex justify-between">
//                   <span className="text-slate-400">Product subtotal</span>
//                   <span>
//                     {formatCurrency(
//                       activeOrder.productSubtotal || activeOrder.subtotal
//                     )}
//                   </span>
//                 </div>
//                 <div className="flex justify-between">
//                   <span className="text-slate-400">
//                     VAT ({Number(activeOrder.vatRate || 0)}%)
//                   </span>
//                   <span>{formatCurrency(activeOrder.vatAmount)}</span>
//                 </div>
//                 <div className="flex justify-between">
//                   <span className="text-slate-400">
//                     Discount ({Number(activeOrder.discountRate || 0)}%)
//                   </span>
//                   <span>- {formatCurrency(activeOrder.discountAmount)}</span>
//                 </div>
//                 <div className="flex justify-between">
//                   <span className="text-slate-400">Shipping</span>
//                   <span>{formatCurrency(activeOrder.shippingCost)}</span>
//                 </div>
//                 <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 text-base font-semibold text-slate-900">
//                   <span>Total</span>
//                   <span>{formatCurrency(activeOrder.total)}</span>
//                 </div>
//                 <div className="flex justify-between">
//                   <span className="text-slate-400">Paid Amount</span>
//                   <span>{formatCurrency(activeOrder.paidAmount)}</span>
//                 </div>
//                   <div className="flex justify-between">
//                           <span className="text-slate-400">Balance due</span>
//                           <span className="font-semibold text-slate-900">
//                             {formatCurrency(
//                               Math.max(
//                                 Number(activeOrder.total || 0) -
//                                   Number(activeOrder.paidAmount || 0),
//                                 0
//                               )
//                             )}
//                           </span>
//                         </div>
//                 {activeOrder.paymentNotes ? (
//                   <div className="mt-2 border-t border-slate-200 pt-2">
//                     <span className="text-slate-400">Payment note:</span>
//                     <p className="mt-1 whitespace-pre-wrap">
//                       {activeOrder.paymentNotes}
//                     </p>
//                   </div>
//                 ) : null}
//               </div>
//             </div>

//             {/* Products */}
//             {Array.isArray(activeOrder.items) &&
//             activeOrder.items.length > 0 ? (
//               <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
//                 <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
//                   <Package className="h-4 w-4 text-teal-600" /> Products (
//                   {activeOrder.items.length})
//                 </h3>
//                 <div className="mt-3 space-y-3">
//                   {activeOrder.items.map((item, index) => {
//                     const imageUrl = getImageUrl(item.image);
//                     return (
//                       <div
//                         key={`${item.productId || "item"}-${index}`}
//                         className="flex gap-3 rounded-2xl border border-slate-200 p-3"
//                       >
//                         <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-xl bg-slate-100">
//                           {imageUrl ? (
//                             // eslint-disable-next-line @next/next/no-img-element
//                             <img
//                               src={imageUrl}
//                               alt={item.title || item.name}
//                               className="h-full w-full object-cover"
//                             />
//                           ) : (
//                             <div className="flex h-full w-full items-center justify-center text-slate-400">
//                               <Package className="h-5 w-5" />
//                             </div>
//                           )}
//                         </div>
//                         <div className="min-w-0 flex-1">
//                           <div className="flex items-start justify-between gap-2">
//                             <p className="truncate text-sm font-semibold text-slate-900">
//                               {item.title || item.name}
//                             </p>
//                             <p className="shrink-0 text-sm font-semibold text-slate-900">
//                               {formatCurrency(item.lineTotal)}
//                             </p>
//                           </div>
//                           <div className="mt-1 grid gap-1 text-xs text-slate-600 sm:grid-cols-2">
//                             {item.brand ? <p>Brand: {item.brand}</p> : null}
//                             {item.size ? <p>Size: {item.size}</p> : null}
//                           </div>
//                           <div className="mt-2 grid grid-cols-2 gap-1 text-xs text-slate-600 sm:grid-cols-4">
//                             <p>Qty: {Number(item.quantity || 0)}</p>
//                             <p>Unit: {formatCurrency(item.unitPrice)}</p>
//                             <p>Disc: {formatCurrency(item.discount)}</p>
//                             <p className="sm:text-right">
//                               Line: {formatCurrency(item.lineTotal)}
//                             </p>
//                           </div>
//                         </div>
//                       </div>
//                     );
//                   })}
//                 </div>
//               </div>
//             ) : null}
//           </section>

//           {/* ═════════════ RIGHT COLUMN ═════════════ */}
//           <aside className="space-y-5">
//             {/* Status History */}
//             <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
//               <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
//                 <Truck className="h-4 w-4 text-teal-600" /> Status History
//               </h3>
//               <ol className="mt-3 space-y-3">
//                 {(activeOrder.orderStatusHistory || []).map((entry, i) => (
//                   <li key={i} className="flex gap-3">
//                     <div className="mt-1 flex flex-col items-center">
//                       <span className="h-2.5 w-2.5 rounded-full bg-teal-500" />
//                       {i <
//                       (activeOrder.orderStatusHistory?.length || 0) - 1 ? (
//                         <span className="mt-1 h-full w-px bg-slate-200" />
//                       ) : null}
//                     </div>
//                     <div className="min-w-0">
//                       <p className="text-sm font-semibold text-slate-900">
//                         {entry.status}
//                       </p>
//                       <p className="text-xs text-slate-500">
//                         {formatDateTimeLabel(entry.changedAt)}
//                       </p>
//                       {entry.note ? (
//                         <p className="mt-1 whitespace-pre-wrap text-xs text-slate-600">
//                           {entry.note}
//                         </p>
//                       ) : null}
//                     </div>
//                   </li>
//                 ))}
//               </ol>
//             </div>

//             {/* Customer note */}
//             {activeOrder.customerSnapshot?.notes ? (
//               <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
//                 <h3 className="text-sm font-semibold text-slate-900">
//                   Customer note
//                 </h3>
//                 <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
//                   {activeOrder.customerSnapshot.notes}
//                 </p>
//               </div>
//             ) : null}

//             {/* Terms & Notes (NEW) */}
//             {activeOrder.termsAndConditions ||
//             activeOrder.additionalMessages ||
//             activeOrder.internalNotes ? (
//               <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
//                 <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
//                   <StickyNote className="h-4 w-4 text-teal-600" /> Terms & Notes
//                 </h3>
//                 <div className="mt-3 space-y-3 text-sm text-slate-700">
//                   {activeOrder.termsAndConditions ? (
//                     <div>
//                       <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
//                         Terms & conditions
//                       </p>
//                       <p className="mt-1 whitespace-pre-wrap">
//                         {activeOrder.termsAndConditions}
//                       </p>
//                     </div>
//                   ) : null}
//                   {activeOrder.additionalMessages ? (
//                     <div>
//                       <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
//                         Additional message
//                       </p>
//                       <p className="mt-1 whitespace-pre-wrap">
//                         {activeOrder.additionalMessages}
//                       </p>
//                     </div>
//                   ) : null}
//                   {activeOrder.internalNotes ? (
//                     <div>
//                       <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
//                         Internal notes (staff only)
//                       </p>
//                       <p className="mt-1 whitespace-pre-wrap">
//                         {activeOrder.internalNotes}
//                       </p>
//                     </div>
//                   ) : null}
//                 </div>
//               </div>
//             ) : null}

//             {/* Reference */}
//            <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
//   <h3 className="text-sm font-semibold text-slate-900">Reference</h3>
//   <div className="mt-2 space-y-1 text-sm text-slate-600">
//     <p>
//       <span className="text-slate-400">Order #:</span>{" "}
//       {activeOrder.orderNumber}
//     </p>
//     <p>
//       <span className="text-slate-400">Order Created at:</span>{" "}
//       {formatDateTimeLabel(activeOrder.createdAt)}
//     </p>
   
//    <p>
//   <span className="text-slate-400">Status Updated by:</span>{" "}
//   {(() => {
//     const history = activeOrder.orderStatusHistory || [];
//     const lastEntry = history[history.length - 1];
//     return lastEntry?.changedByEmail || "—";
//   })()}
// </p>

// <p>
//   <span className="text-slate-400">Last edited by:</span>{" "}
//   {activeOrder.orderEditedByEmail ||
//     activeOrder.orderEditedByName ||
//     "—"}
// </p>
// {activeOrder.orderEditedAt ? (
//   <p>
//     <span className="text-slate-400">Last edited at:</span>{" "}
//     {formatDateTimeLabel(activeOrder.orderEditedAt)}
//   </p>
// ) : null}
//   </div>
// </div>
//           </aside>
//         </div>
//       </div>
//     </div>
//   </div>
// ) : null}
//       </div>
//     </DashboardLayout>
//   );
// }


"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/Dashboard/DashboardLayout";
import { useAuth } from "@/context/AuthContext";
import { normalizeRole } from "@/config/dashboardRoutes";
import {
  deleteOrder,
  getAllOrders,
  updateOrder,
  updateOrderStatus,
  downloadOrderInvoicePdf
} from "@/services/orderService";
import {
  ALL_ORDER_STATUSES,
  getAllowedNextStatuses,
} from "@/lib/orderStatusRules";
import {
  ChevronDown,
  Download,
  Eye,
  Filter,
  Package,
  Pencil,
  Search,
  Trash2,
  X,
  RefreshCw,
  User,
  Wallet,
  Truck,
  ArrowRightLeft,
  CalendarDays,
  StickyNote,
  Loader2,
  DollarSign,
  FileText,
} from "lucide-react";
import toast from "react-hot-toast";

/* ─── Constants ─── */
const PAYMENT_STATUSES = ["unpaid", "partial", "paid"];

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

/* ─── Helpers ─── */
const formatCurrency = (v) => `$${Number(v || 0).toFixed(2)}`;
const formatDateLabel = (v) => {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleDateString("en-GB", {
    day: "numeric", month: "short", year: "numeric",
  });
};
const formatDateTimeLabel = (v) => {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleString("en-GB", {
    day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
};
const getImageUrl = (image) => {
  if (!image) return "";
  if (typeof image === "string") return image;
  if (typeof image === "object") return image.url || image.src || "";
  return "";
};
const getId = (o) => o?._id || o?.id || "";

/* Convert ISO → value for <input type="datetime-local"> */
const toDateTimeLocalValue = (date) => {
  if (!date) return "";
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
};

/* ═══════════════════════════════════════════════════════════
   Status Change Modal
   ═══════════════════════════════════════════════════════════ */
function StatusChangeModal({ order, onClose, onSaved }) {
  const allowed = getAllowedNextStatuses(
    order.orderStatus,
    order.orderStatusHistory || []
  );

  const [status, setStatus] = useState(allowed[0] || "");
  const [changedAt, setChangedAt] = useState(
    toDateTimeLocalValue(new Date())
  );
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const canSubmit = Boolean(status) && !saving;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    try {
      setSaving(true);
      const isoDate = changedAt ? new Date(changedAt).toISOString() : "";

      const res = await updateOrderStatus(getId(order), status, note, isoDate);

      toast.success(`Status updated to ${status}`);

      if (res?.emailDelivery?.sent) {
        toast.success("Status email sent to customer & sales");
      } else if (
        res?.emailDelivery &&
        !res.emailDelivery.sent &&
        res.emailDelivery.message
      ) {
        toast(`Email skipped: ${res.emailDelivery.message}`, { icon: "ℹ️" });
      }

      onSaved?.();
      onClose?.();
    } catch (err) {
      toast.error(
        err?.response?.data?.error || err.message || "Failed to update status"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-6 py-4">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-[0.25em] text-teal-600">
              Update order status
            </p>
            <h3 className="mt-1 truncate text-lg font-semibold text-slate-900">
              {order.orderNumber}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Current status:{" "}
              <span className="font-semibold text-slate-800">
                {order.orderStatus}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-slate-100 p-2 text-slate-600 hover:bg-slate-200"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 px-6 py-5">
          {allowed.length === 0 ? (
            <div className="rounded-2xl bg-rose-50 p-4 text-sm text-rose-700 ring-1 ring-rose-200">
              This order is in a terminal state (<strong>{order.orderStatus}</strong>)
              and can no longer be changed.
            </div>
          ) : (
            <>
              {/* Status */}
              <div>
                <label className="mb-1 flex items-center gap-2 text-sm font-medium text-slate-700">
                  <ArrowRightLeft className="h-4 w-4 text-teal-600" />
                  New status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500"
                >
                  {allowed.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-slate-500">
                  Only valid next statuses are shown.
                </p>
              </div>

              {/* Date */}
              <div>
                <label className="mb-1 flex items-center gap-2 text-sm font-medium text-slate-700">
                  <CalendarDays className="h-4 w-4 text-teal-600" />
                  Status date &amp; time
                </label>
                <input
                  type="datetime-local"
                  value={changedAt}
                  onChange={(e) => setChangedAt(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500"
                />
                <p className="mt-1 text-xs text-slate-500">
                  You can choose any past or future date.
                </p>
              </div>

              {/* Note */}
              <div>
                <label className="mb-1 flex items-center gap-2 text-sm font-medium text-slate-700">
                  <StickyNote className="h-4 w-4 text-teal-600" />
                  Note <span className="text-xs text-slate-400">(optional)</span>
                </label>
                <textarea
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. Dispatched via DHL, tracking #12345…"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500"
                />
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowRightLeft className="h-4 w-4" />
            )}
            Save status
          </button>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   Payment Change Modal
   ═══════════════════════════════════════════════════════════ */
function PaymentChangeModal({ order, onClose, onSaved }) {
  const [paymentStatus, setPaymentStatus] = useState(
    order.paymentStatus || "unpaid"
  );
  const [paidAmount, setPaidAmount] = useState(
    Number(order.paidAmount || 0)
  );
  const [paymentNotes, setPaymentNotes] = useState(order.paymentNotes || "");
  const [saving, setSaving] = useState(false);

  const total = Number(order.total || 0);

  const handleSubmit = async () => {
    try {
      setSaving(true);
      await updateOrder(getId(order), {
        paymentStatus,
        paidAmount: Number(paidAmount) || 0,
        paymentNotes,
      });
      toast.success("Payment status updated");
      onSaved?.();
      onClose?.();
    } catch (err) {
      toast.error(
        err?.response?.data?.error || err.message || "Failed to update payment"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-6 py-4">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-[0.25em] text-teal-600">
              Update payment status
            </p>
            <h3 className="mt-1 truncate text-lg font-semibold text-slate-900">
              {order.orderNumber}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Current:{" "}
              <span className="font-semibold text-slate-800">
                {paymentStatusLabel[order.paymentStatus] || order.paymentStatus}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-slate-100 p-2 text-slate-600 hover:bg-slate-200"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 px-6 py-5">
          {/* Payment status */}
          <div>
            <label className="mb-1 flex items-center gap-2 text-sm font-medium text-slate-700">
              <Wallet className="h-4 w-4 text-teal-600" />
              Payment status
            </label>
            <select
              value={paymentStatus}
              onChange={(e) => {
                const val = e.target.value;
                setPaymentStatus(val);
                if (val === "paid") setPaidAmount(total);
                if (val === "unpaid") setPaidAmount(0);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500"
            >
              <option value="unpaid">Unpaid</option>
              <option value="partial">Partial Paid</option>
              <option value="paid">Paid</option>
            </select>
          </div>

          {/* Paid amount */}
          <div>
            <label className="mb-1 flex items-center gap-2 text-sm font-medium text-slate-700">
              <DollarSign className="h-4 w-4 text-teal-600" />
              Paid amount
            </label>
            <input
              type="number"
              min={0}
              max={total}
              step="0.01"
              value={paidAmount}
              onChange={(e) => {
                const val = Number(e.target.value) || 0;
                setPaidAmount(val);
                if (val <= 0) setPaymentStatus("unpaid");
                else if (val >= total) setPaymentStatus("paid");
                else setPaymentStatus("partial");
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500"
            />
            <p className="mt-1 text-xs text-slate-500">
              Order total: <strong>{formatCurrency(total)}</strong>. Status
              auto-adjusts unless you override it above.
            </p>
          </div>

          {/* Notes */}
          <div>
            <label className="mb-1 flex items-center gap-2 text-sm font-medium text-slate-700">
              <StickyNote className="h-4 w-4 text-teal-600" />
              Payment note{" "}
              <span className="text-xs text-slate-400">(optional)</span>
            </label>
            <textarea
              rows={3}
              value={paymentNotes}
              onChange={(e) => setPaymentNotes(e.target.value)}
              placeholder="e.g. Paid via wire transfer #TRX-12345"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Wallet className="h-4 w-4" />
            )}
            Save payment
          </button>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   Main Page
   ═══════════════════════════════════════════════════════════ */
export default function AdminOrdersPage() {
  const router = useRouter();
  const { userProfile } = useAuth();
  const role = normalizeRole(userProfile?.role);
  const isStaff = role === "admin" || role === "moderator";
  const isAdmin = role === "admin";

  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("all");
  const [placedDate, setPlacedDate] = useState(""); // YYYY-MM-DD
  const [placedMonth, setPlacedMonth] = useState("");
  const [placedYear, setPlacedYear] = useState("");
  const [sortBy, setSortBy] = useState("newest");

  const [activeOrder, setActiveOrder] = useState(null); // view modal
  const [statusModalOrder, setStatusModalOrder] = useState(null); // status modal
  const [paymentModalOrder, setPaymentModalOrder] = useState(null);
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [deletingId, setDeletingId] = useState("");

  const loadOrders = async (silent = false) => {
    try {
      silent ? setRefreshing(true) : setLoading(true);
      const data = await getAllOrders({ limit: 500 });
      setOrders(data.orders || []);
    } catch (error) {
      toast.error(
        error?.response?.data?.error || error.message || "Failed to load orders"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (isStaff) loadOrders();
    else setLoading(false);
  }, [isStaff]);

  const handleDownload = async (order) => {
    try {
      const blob = await downloadOrderInvoicePdf(getId(order));
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${order.orderNumber || "order"}-invoice.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(
        err?.response?.data?.error || err.message || "Failed to download PDF"
      );
    }
  };

  const handleDelete = async (order) => {
    if (!isAdmin) return;
    if (!confirm(`Delete order ${order.orderNumber}? This cannot be undone.`))
      return;
    try {
      setDeletingId(getId(order));
      await deleteOrder(getId(order));
      toast.success("Order deleted");
      setActiveOrder(null);
      await loadOrders(true);
    } catch (error) {
      toast.error(
        error?.response?.data?.error || error.message || "Failed to delete order"
      );
    } finally {
      setDeletingId("");
    }
  };

  const handleEdit = (order) => {
    router.push(
      `/dashboard/orders/edit?orderId=${encodeURIComponent(getId(order))}`
    );
  };

  const toggleOrderExpand = (orderId) => {
    setExpandedOrderId((prev) => (prev === orderId ? null : orderId));
  };

  const filteredOrders = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    const list = orders.filter((order) => {
      if (
        orderStatusFilter !== "all" &&
        order.orderStatus !== orderStatusFilter
      ) {
        return false;
      }

      if (
        paymentStatusFilter !== "all" &&
        order.paymentStatus !== paymentStatusFilter
      ) {
        return false;
      }

      if (term) {
        const hay = [
          order.orderNumber,
          order.customerSnapshot?.name,
          order.customerSnapshot?.email,
          order.customerSnapshot?.phone,
          order.customerSnapshot?.companyName,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        if (!hay.includes(term)) return false;
      }

      if (placedDate || placedMonth || placedYear) {
        if (!order.createdAt) return false;

        const orderDate = new Date(order.createdAt);

        if (Number.isNaN(orderDate.getTime())) return false;

        const year = String(orderDate.getFullYear());
        const month = String(orderDate.getMonth() + 1).padStart(2, "0");
        const day = String(orderDate.getDate()).padStart(2, "0");

        const orderDateString = `${year}-${month}-${day}`;
        const orderMonthString = `${year}-${month}`;

        if (placedDate && orderDateString !== placedDate) {
          return false;
        }

        if (placedMonth && orderMonthString !== placedMonth) {
          return false;
        }

        if (placedYear && year !== placedYear) {
          return false;
        }
      }

      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "oldest") {
        return new Date(a.createdAt) - new Date(b.createdAt);
      }

      if (sortBy === "total-high") {
        return Number(b.total || 0) - Number(a.total || 0);
      }

      if (sortBy === "total-low") {
        return Number(a.total || 0) - Number(b.total || 0);
      }

      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }, [
    orders,
    searchTerm,
    orderStatusFilter,
    paymentStatusFilter,
    placedDate,
    placedMonth,
    placedYear,
    sortBy,
  ]);

  const totals = useMemo(() => {
    const count = filteredOrders.length;
    const revenue = filteredOrders.reduce((s, o) => s + Number(o.total || 0), 0);
    const unpaid = filteredOrders.filter((o) => o.paymentStatus === "unpaid").length;
    return { count, revenue, unpaid };
  }, [filteredOrders]);

  const clearFilters = () => {
    setSearchTerm("");
    setOrderStatusFilter("all");
    setPaymentStatusFilter("all");
    setPlacedDate("");
    setPlacedMonth("");
    setPlacedYear("");
    setSortBy("newest");
  };

  if (!isStaff) {
    return (
      <DashboardLayout>
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <h1 className="text-2xl font-bold text-slate-900">Order Management</h1>
          <p className="mt-2 text-slate-600">
            Only admin/moderator can access the order management route.
          </p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6 [color-scheme:light]">
        {/* Header */}
        <div className="rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 p-6 text-white shadow-xl">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm uppercase tracking-[0.3em] text-teal-200/80">
                Admin orders
              </p>
              <h1 className="mt-2 text-3xl font-semibold md:text-4xl">
                Order Management
              </h1>
              <p className="mt-3 text-sm leading-6 text-slate-200 md:text-base">
                Review every placed order, search, filter, update status, download,
                edit, or delete.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3 rounded-2xl border border-white/10 bg-white/5 p-3 text-sm">
              <div>
                <div className="text-slate-300">Count</div>
                <div className="text-lg font-semibold">{totals.count}</div>
              </div>
              <div>
                <div className="text-slate-300">Revenue</div>
                <div className="text-lg font-semibold">
                  {formatCurrency(totals.revenue)}
                </div>
              </div>
              <div>
                <div className="text-slate-300">Unpaid</div>
                <div className="text-lg font-semibold">{totals.unpaid}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-slate-900">
              <Filter className="h-5 w-5 text-teal-600" />
              <div>
                <h2 className="text-lg font-semibold">Search, filter and sort</h2>
                <p className="text-sm text-slate-600">
                  Find orders by number, customer, status, or date.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {/* Search — full width */}
            <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 focus-within:border-teal-500">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search order no, customer name, email or phone"
                className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
              />
              {searchTerm ? (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </label>

            {/* Filters grid — 2 columns on mobile, up to 4 on desktop */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {/* Order Status Filter */}
              <select
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value)}
                className="min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500"
              >
                <option value="all">All order statuses</option>
                {ALL_ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              {/* Payment Status Filter */}
              <select
                value={paymentStatusFilter}
                onChange={(e) => setPaymentStatusFilter(e.target.value)}
                className="min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500"
              >
                <option value="all">All payment statuses</option>
                {PAYMENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {paymentStatusLabel[s]}
                  </option>
                ))}
              </select>

              {/* Sort Filter */}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500"
              >
                <option value="newest">Sort: Newest</option>
                <option value="oldest">Sort: Oldest</option>
                <option value="total-high">Sort: Total (high → low)</option>
                <option value="total-low">Sort: Total (low → high)</option>
              </select>

              {/* Placed Date Filter */}
              <label className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
                <span className="whitespace-nowrap text-xs font-medium text-slate-500">
                  Date
                </span>
                <input
                  type="date"
                  value={placedDate}
                  onChange={(e) => setPlacedDate(e.target.value)}
                  className="min-w-0 w-full bg-transparent text-sm text-slate-900 outline-none"
                />
                {placedDate && (
                  <button
                    type="button"
                    onClick={() => setPlacedDate("")}
                    className="rounded-full p-1 text-slate-400 hover:bg-slate-100"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </label>

              {/* Placed Month Filter */}
              <label className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
                <span className="whitespace-nowrap text-xs font-medium text-slate-500">
                  Month
                </span>
                <input
                  type="month"
                  value={placedMonth}
                  onChange={(e) => setPlacedMonth(e.target.value)}
                  className="min-w-0 w-full bg-transparent text-sm text-slate-900 outline-none"
                />
                {placedMonth && (
                  <button
                    type="button"
                    onClick={() => setPlacedMonth("")}
                    className="rounded-full p-1 text-slate-400 hover:bg-slate-100"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </label>

              {/* Placed Year Filter */}
              <label className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
                <span className="whitespace-nowrap text-xs font-medium text-slate-500">
                  Year
                </span>
                <select
                  value={placedYear}
                  onChange={(e) => setPlacedYear(e.target.value)}
                  className="min-w-0 w-full bg-transparent text-sm text-slate-900 outline-none"
                >
                  <option value="">All years</option>
                  {[...new Set(
                    orders
                      .filter((order) => order.createdAt)
                      .map((order) => new Date(order.createdAt).getFullYear())
                      .filter((year) => Number.isFinite(year))
                  )]
                    .sort((a, b) => b - a)
                    .map((year) => (
                      <option key={year} value={String(year)}>
                        {year}
                      </option>
                    ))}
                </select>
              </label>

              {/* Clear Filters */}
              <button
                type="button"
                onClick={clearFilters}
                className="w-fit justify-self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Clear
              </button>
            </div>
          </div>
        </div>

        {/* List */}
        {loading ? (
          <div className="rounded-2xl bg-white p-6 text-slate-600 shadow-sm ring-1 ring-slate-200">
            Loading orders...
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="rounded-2xl bg-white p-6 text-slate-600 shadow-sm ring-1 ring-slate-200">
            No orders found.
          </div>
        ) : (
          <div className="grid gap-4">
            {filteredOrders.map((order) => {
              const orderId = getId(order);
              const isExpanded = expandedOrderId === orderId;
              const orderStatusClass =
                orderStatusStyles[order.orderStatus] || "bg-slate-100 text-slate-700";
              const payStatusClass =
                paymentStatusStyles[order.paymentStatus] || "bg-slate-100 text-slate-700";
              const nextAllowed = getAllowedNextStatuses(
                order.orderStatus,
                order.orderStatusHistory || []
              );
              const canChangeStatus = nextAllowed.length > 0;

              return (
                <article
                  key={orderId}
                  className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-200"
                >
                  {/* Mobile — always expanded, no duplicate info */}
                 {/* Mobile — always expanded, no duplicate info */}
<div className="block lg:hidden">
  <div className="space-y-3 p-4">
    {/* Top: Order # + Customer name + Email, and Placed date on the right */}
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-blue-600">
          {order.orderNumber}
        </p>
        <p className="truncate text-sm text-slate-700">
          {order.customerSnapshot?.name || "N/A"}
        </p>
        <p className="truncate text-xs text-slate-500">
          {order.customerSnapshot?.email || "—"}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-[9px] uppercase tracking-[0.12em] text-slate-500">
          Placed
        </p>
        <p className="mt-0.5 text-[11px] text-slate-700">
          {formatDateLabel(order.createdAt)}
        </p>
      </div>
    </div>

    {/* Status + Payment on same row — both clickable */}
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => setStatusModalOrder(order)}
        disabled={!canChangeStatus}
        title={
          canChangeStatus ? "Change status" : "No further transitions allowed"
        }
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold hover:ring-2 hover:ring-teal-300 disabled:cursor-not-allowed disabled:opacity-70 ${orderStatusClass}`}
      >
        <ArrowRightLeft className="h-3 w-3 opacity-70" />
        <span>{order.orderStatus}</span>
      </button>
      <button
        type="button"
        onClick={() => setPaymentModalOrder(order)}
        title="Change payment status"
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold hover:ring-2 hover:ring-teal-300 ${payStatusClass}`}
      >
        <Wallet className="h-3 w-3 opacity-70" />
        <span>
          {paymentStatusLabel[order.paymentStatus] || order.paymentStatus}
        </span>
      </button>
    </div>

    {/* Amounts grid */}
    <div className="grid grid-cols-3 gap-3 rounded-xl bg-slate-50 px-3 py-2 text-[11px] ring-1 ring-slate-200">
      <div className="min-w-0">
        <p className="text-[9px] uppercase tracking-[0.12em] text-slate-500">
          Total
        </p>
        <p className="mt-0.5 truncate font-semibold text-slate-900">
          {formatCurrency(order.total)}
        </p>
      </div>
      <div className="min-w-0">
        <p className="text-[9px] uppercase tracking-[0.12em] text-slate-500">
          Paid
        </p>
        <p className="mt-0.5 truncate font-medium text-emerald-700">
          {formatCurrency(order.paidAmount)}
        </p>
      </div>
      <div className="min-w-0">
        <p className="text-[9px] uppercase tracking-[0.12em] text-slate-500">
          Due
        </p>
        <p
          className={`mt-0.5 truncate font-semibold ${
            Number(order.total || 0) - Number(order.paidAmount || 0) > 0
              ? "text-rose-700"
              : "text-slate-500"
          }`}
        >
          {formatCurrency(
            Math.max(
              Number(order.total || 0) - Number(order.paidAmount || 0),
              0
            )
          )}
        </p>
      </div>
    </div>

    {/* Actions — icon only, single row */}
    <div className="flex items-center justify-between gap-2">
      <button
        type="button"
        onClick={() => setActiveOrder(order)}
        className="inline-flex flex-1 items-center justify-center rounded-xl bg-teal-600 py-2 text-white hover:bg-teal-700"
        title="View"
        aria-label="View"
      >
        <Eye className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => handleEdit(order)}
        className="inline-flex flex-1 items-center justify-center rounded-xl bg-amber-500 py-2 text-white hover:bg-amber-600"
        title="Edit"
        aria-label="Edit"
      >
        <Pencil className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => handleDownload(order)}
        className="inline-flex flex-1 items-center justify-center rounded-xl bg-slate-950 py-2 text-white hover:bg-slate-800"
        title="Download"
        aria-label="Download"
      >
        <Download className="h-4 w-4" />
      </button>
      {isAdmin ? (
        <button
          type="button"
          onClick={() => handleDelete(order)}
          disabled={deletingId === orderId}
          className="inline-flex flex-1 items-center justify-center rounded-xl bg-rose-600 py-2 text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
          title="Delete"
          aria-label="Delete"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      ) : null}
    </div>
  </div>
</div>

                  {/* Desktop — unchanged */}
                  <div className="hidden lg:block">
                    <div className="grid gap-2 border-t border-slate-200 bg-slate-50 px-3 py-2 text-[11px] sm:grid-cols-2 lg:grid-cols-[0.9fr_0.9fr_1.2fr_0.8fr_0.65fr_0.7fr_0.7fr_auto] lg:items-center">
                      {/* Order # */}
                      <div className="min-w-0">
                        <p className="text-[9px] uppercase tracking-[0.12em] text-slate-500">
                          Order #
                        </p>
                        <p className="mt-0.5 truncate text-[11px] font-semibold text-slate-900">
                          {order.orderNumber}
                        </p>
                      </div>

                      {/* Customer */}
                      <div className="min-w-0">
                        <p className="text-[9px] uppercase tracking-[0.12em] text-slate-500">
                          Customer
                        </p>
                        <p className="mt-0.5 truncate text-[11px] font-medium text-slate-900">
                          {order.customerSnapshot?.name || "N/A"}
                        </p>
                      </div>

                      {/* Email */}
                      <div className="min-w-0">
                        <p className="text-[9px] uppercase tracking-[0.12em] text-slate-500">
                          Email
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-slate-700">
                          {order.customerSnapshot?.email || "—"}
                        </p>
                      </div>

                      {/* Total / Paid / Due (stacked) */}
                      <div className="min-w-0">
                        <p className="text-[9px] uppercase tracking-[0.12em] text-slate-500">
                          Amounts
                        </p>
                        <p className="mt-0.5 text-[11px] font-semibold leading-tight text-slate-900">
                          {formatCurrency(order.total)}
                        </p>
                        <p className="text-[9px] leading-tight text-emerald-700">
                          Paid {formatCurrency(order.paidAmount)}
                        </p>
                        <p
                          className={`text-[9px] leading-tight ${
                            Number(order.total || 0) -
                              Number(order.paidAmount || 0) >
                            0
                              ? "font-semibold text-rose-700"
                              : "text-slate-500"
                          }`}
                        >
                          Due{" "}
                          {formatCurrency(
                            Math.max(
                              Number(order.total || 0) -
                                Number(order.paidAmount || 0),
                              0
                            )
                          )}
                        </p>
                      </div>

                      {/* Placed */}
                      <div className="min-w-0">
                        <p className="text-[9px] uppercase tracking-[0.12em] text-slate-500">
                          Placed
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-700">
                          {formatDateLabel(order.createdAt)}
                        </p>
                      </div>

                      {/* Order status */}
                      <div className="min-w-0">
                        <p className="text-[9px] uppercase tracking-[0.12em] text-slate-500">
                          Status
                        </p>
                        <button
                          type="button"
                          onClick={() => setStatusModalOrder(order)}
                          disabled={!canChangeStatus}
                          title={
                            canChangeStatus
                              ? "Change status"
                              : "No further transitions allowed"
                          }
                          className={`mt-0.5 inline-flex w-full items-center justify-between gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${orderStatusClass} disabled:cursor-not-allowed disabled:opacity-70`}
                        >
                          <span className="truncate">{order.orderStatus}</span>
                          <ArrowRightLeft className="h-2.5 w-2.5 shrink-0 opacity-80" />
                        </button>
                      </div>

                      {/* Payment */}
                      <div className="min-w-0">
                        <p className="text-[9px] uppercase tracking-[0.12em] text-slate-500">
                          Payment
                        </p>
                        <button
                          type="button"
                          onClick={() => setPaymentModalOrder(order)}
                          title="Change payment status"
                          className={`mt-0.5 inline-flex w-full items-center justify-between gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold hover:ring-2 hover:ring-teal-300 ${payStatusClass}`}
                        >
                          <span className="truncate">
                            {paymentStatusLabel[order.paymentStatus] ||
                              order.paymentStatus}
                          </span>
                          <Wallet className="h-2.5 w-2.5 shrink-0 opacity-70" />
                        </button>
                      </div>

                      {/* Actions */}
                      <div className="flex flex-wrap justify-start gap-1 lg:justify-end">
                        <button
                          type="button"
                          onClick={() => setActiveOrder(order)}
                          className="inline-flex items-center justify-center rounded-md bg-teal-600 p-1.5 text-white hover:bg-teal-700"
                          title="View"
                        >
                          <Eye className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEdit(order)}
                          className="inline-flex items-center justify-center rounded-md bg-amber-500 p-1.5 text-white hover:bg-amber-600"
                          title="Edit"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownload(order)}
                          className="inline-flex items-center justify-center rounded-md bg-slate-950 p-1.5 text-white hover:bg-slate-800"
                          title="Download"
                        >
                          <Download className="h-3 w-3" />
                        </button>
                        {isAdmin ? (
                          <button
                            type="button"
                            onClick={() => handleDelete(order)}
                            disabled={deletingId === orderId}
                            className="inline-flex items-center justify-center rounded-md bg-rose-600 p-1.5 text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
                            title="Delete"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Status change modal */}
        {statusModalOrder ? (
          <StatusChangeModal
            order={statusModalOrder}
            onClose={() => setStatusModalOrder(null)}
            onSaved={() => loadOrders(true)}
          />
        ) : null}

        {paymentModalOrder ? (
          <PaymentChangeModal
            order={paymentModalOrder}
            onClose={() => setPaymentModalOrder(null)}
            onSaved={() => loadOrders(true)}
          />
        ) : null}

        {/* View modal — responsive for mobile */}
        {activeOrder ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-2 backdrop-blur-sm sm:p-4">
            <div className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-[28px] bg-white shadow-2xl">
              {/* Header */}
              <div className="border-b border-slate-200 bg-white px-4 py-3 sm:px-6 sm:py-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-[0.25em] text-teal-600 sm:text-xs">
                      Order detail
                    </p>
                    <h2 className="mt-1 truncate text-lg font-semibold text-slate-900 sm:text-2xl">
                      {activeOrder.orderNumber}
                    </h2>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-1.5 sm:gap-2">
                    <button
                      type="button"
                      onClick={() => setStatusModalOrder(activeOrder)}
                      disabled={
                        getAllowedNextStatuses(
                          activeOrder.orderStatus,
                          activeOrder.orderStatusHistory || []
                        ).length === 0
                      }
                      className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-2 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-60 sm:gap-2 sm:px-4 sm:py-2 sm:text-sm"
                    >
                      <ArrowRightLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      <span className="hidden sm:inline">Change status</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentModalOrder(activeOrder)}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-2 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 sm:gap-2 sm:px-4 sm:py-2 sm:text-sm"
                    >
                      <Wallet className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      <span className="hidden sm:inline">Payment</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEdit(activeOrder)}
                      className="inline-flex items-center gap-1 rounded-xl bg-amber-500 px-2 py-1.5 text-xs font-medium text-white hover:bg-amber-600 sm:gap-2 sm:px-4 sm:py-2 sm:text-sm"
                    >
                      <Pencil className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      <span className="hidden sm:inline">Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownload(activeOrder)}
                      className="inline-flex items-center gap-1 rounded-xl bg-slate-950 px-2 py-1.5 text-xs font-medium text-white hover:bg-slate-800 sm:gap-2 sm:px-4 sm:py-2 sm:text-sm"
                    >
                      <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      <span className="hidden sm:inline">Download</span>
                    </button>
                    {isAdmin ? (
                      <button
                        type="button"
                        onClick={() => handleDelete(activeOrder)}
                        disabled={deletingId === getId(activeOrder)}
                        className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-2 py-1.5 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-60 sm:gap-2 sm:px-4 sm:py-2 sm:text-sm"
                      >
                        <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        <span className="hidden sm:inline">Delete</span>
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setActiveOrder(null)}
                      className="rounded-full bg-slate-100 p-1.5 text-slate-600 hover:bg-slate-200 sm:p-2"
                      aria-label="Close"
                    >
                      <X className="h-4 w-4 sm:h-5 sm:w-5" />
                    </button>
                  </div>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px] sm:mt-3 sm:gap-2 sm:text-xs">
                  <span
                    className={`rounded-full px-2 py-0.5 font-semibold sm:px-3 sm:py-1 ${
                      orderStatusStyles[activeOrder.orderStatus] ||
                      "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {activeOrder.orderStatus}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-semibold sm:px-3 sm:py-1 ${
                      paymentStatusStyles[activeOrder.paymentStatus] ||
                      "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {paymentStatusLabel[activeOrder.paymentStatus] ||
                      activeOrder.paymentStatus}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-700 sm:px-3 sm:py-1">
                    Placed: {formatDateTimeLabel(activeOrder.createdAt)}
                  </span>
                  <span className="rounded-full bg-slate-900 px-2 py-0.5 font-semibold text-white sm:px-3 sm:py-1">
                    Total: {formatCurrency(activeOrder.total)}
                  </span>
                </div>
              </div>

              {/* Body */}
              <div className="min-h-0 flex-1 overflow-y-auto bg-slate-50 px-3 py-4 sm:px-6 sm:py-6">
                <div className="grid gap-4 sm:gap-6 lg:grid-cols-[1.05fr_1fr]">
                  {/* LEFT COLUMN */}
                  <section className="space-y-4 sm:space-y-5">
                    {/* Customer Details */}
                    <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5">
                      <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <User className="h-4 w-4 text-teal-600" /> Customer Details
                      </h3>
                      <div className="mt-3 grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
                        <p>
                          <span className="text-slate-400">Name:</span>{" "}
                          {activeOrder.customerSnapshot?.name || "—"}
                        </p>
                        <p>
                          <span className="text-slate-400">Email:</span>{" "}
                          {activeOrder.customerSnapshot?.email || "—"}
                        </p>
                        <p>
                          <span className="text-slate-400">Phone:</span>{" "}
                          {activeOrder.customerSnapshot?.phone || "—"}
                        </p>
                        <p>
                          <span className="text-slate-400">Company:</span>{" "}
                          {activeOrder.customerSnapshot?.companyName || "—"}
                        </p>
                        <p className="sm:col-span-2">
                          <span className="text-slate-400">Address:</span>{" "}
                          {activeOrder.customerSnapshot?.address || "—"}
                        </p>
                        <p>
                          <span className="text-slate-400">City:</span>{" "}
                          {activeOrder.customerSnapshot?.city || "—"}
                        </p>
                        <p>
                          <span className="text-slate-400">State/Zone:</span>{" "}
                          {activeOrder.customerSnapshot?.state ||
                            activeOrder.customerSnapshot?.zone ||
                            "—"}
                        </p>
                        <p>
                          <span className="text-slate-400">Zip:</span>{" "}
                          {activeOrder.customerSnapshot?.zipCode || "—"}
                        </p>
                        <p>
                          <span className="text-slate-400">WhatsApp:</span>{" "}
                          {activeOrder.customerSnapshot?.whatsappNumber || "—"}
                        </p>
                      </div>
                    </div>

                    {/* Invoice / Quote Meta */}
                    <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5">
                      <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <FileText className="h-4 w-4 text-teal-600" /> Invoice / Quote
                        Meta
                      </h3>
                      <div className="mt-3 grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
                        <p>
                          <span className="text-slate-400">Issue date:</span>{" "}
                          {formatDateLabel(activeOrder.invoiceIssueDate)}
                        </p>
                        <p>
                          <span className="text-slate-400">Validity date:</span>{" "}
                          {formatDateLabel(activeOrder.invoiceValidityDate)}
                        </p>
                        <p>
                          <span className="text-slate-400">Payment terms:</span>{" "}
                          {activeOrder.paymentTerms || "—"}
                        </p>
                        <p>
                          <span className="text-slate-400">Production time:</span>{" "}
                          {activeOrder.productionTime || "—"}
                        </p>
                        <p>
                          <span className="text-slate-400">Port of loading:</span>{" "}
                          {activeOrder.portOfLoading || "—"}
                        </p>
                        <p>
                          <span className="text-slate-400">Incoterms:</span>{" "}
                          {activeOrder.incoterms || "—"}
                        </p>
                        <p className="sm:col-span-2">
                          <span className="text-slate-400">Delivery address:</span>{" "}
                          {activeOrder.deliveryAddress || "—"}
                        </p>
                        <div className="sm:col-span-2">
                          <span className="text-slate-400">Bank details:</span>
                          <p className="mt-1 whitespace-pre-wrap text-slate-700">
                            {activeOrder.bankDetails || "—"}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Payment Summary */}
                    <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5">
                      <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <Wallet className="h-4 w-4 text-teal-600" /> Payment Summary
                      </h3>
                      <div className="mt-3 space-y-1.5 text-sm text-slate-700">
                        <div className="flex justify-between">
                          <span className="text-slate-400">Product subtotal</span>
                          <span>
                            {formatCurrency(
                              activeOrder.productSubtotal || activeOrder.subtotal
                            )}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">
                            VAT ({Number(activeOrder.vatRate || 0)}%)
                          </span>
                          <span>{formatCurrency(activeOrder.vatAmount)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">
                            Discount ({Number(activeOrder.discountRate || 0)}%)
                          </span>
                          <span>- {formatCurrency(activeOrder.discountAmount)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Shipping</span>
                          <span>{formatCurrency(activeOrder.shippingCost)}</span>
                        </div>
                        <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 text-base font-semibold text-slate-900">
                          <span>Total</span>
                          <span>{formatCurrency(activeOrder.total)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Paid Amount</span>
                          <span>{formatCurrency(activeOrder.paidAmount)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Balance due</span>
                          <span className="font-semibold text-slate-900">
                            {formatCurrency(
                              Math.max(
                                Number(activeOrder.total || 0) -
                                  Number(activeOrder.paidAmount || 0),
                                0
                              )
                            )}
                          </span>
                        </div>
                        {activeOrder.paymentNotes ? (
                          <div className="mt-2 border-t border-slate-200 pt-2">
                            <span className="text-slate-400">Payment note:</span>
                            <p className="mt-1 whitespace-pre-wrap">
                              {activeOrder.paymentNotes}
                            </p>
                          </div>
                        ) : null}
                      </div>
                    </div>

                    {/* Products */}
                    {Array.isArray(activeOrder.items) &&
                    activeOrder.items.length > 0 ? (
                      <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5">
                        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                          <Package className="h-4 w-4 text-teal-600" /> Products (
                          {activeOrder.items.length})
                        </h3>
                        <div className="mt-3 space-y-3">
                          {activeOrder.items.map((item, index) => {
                            const imageUrl = getImageUrl(item.image);
                            return (
                              <div
                                key={`${item.productId || "item"}-${index}`}
                                className="flex gap-2 rounded-2xl border border-slate-200 p-2 sm:gap-3 sm:p-3"
                              >
                                <div className="h-12 w-12 flex-shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:h-16 sm:w-16">
                                  {imageUrl ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      src={imageUrl}
                                      alt={item.title || item.name}
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    <div className="flex h-full w-full items-center justify-center text-slate-400">
                                      <Package className="h-4 w-4 sm:h-5 sm:w-5" />
                                    </div>
                                  )}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-start justify-between gap-2">
                                    <p className="truncate text-xs font-semibold text-slate-900 sm:text-sm">
                                      {item.title || item.name}
                                    </p>
                                    <p className="shrink-0 text-xs font-semibold text-slate-900 sm:text-sm">
                                      {formatCurrency(item.lineTotal)}
                                    </p>
                                  </div>
                                  <div className="mt-1 grid gap-1 text-[10px] text-slate-600 sm:grid-cols-2 sm:text-xs">
                                    {item.brand ? <p>Brand: {item.brand}</p> : null}
                                    {item.size ? <p>Size: {item.size}</p> : null}
                                  </div>
                                  <div className="mt-1 grid grid-cols-2 gap-1 text-[10px] text-slate-600 sm:mt-2 sm:grid-cols-4 sm:text-xs">
                                    <p>Qty: {Number(item.quantity || 0)}</p>
                                    <p>Unit: {formatCurrency(item.unitPrice)}</p>
                                    <p>Disc: {formatCurrency(item.discount)}</p>
                                    <p className="sm:text-right">
                                      Line: {formatCurrency(item.lineTotal)}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : null}
                  </section>

                  {/* RIGHT COLUMN */}
                  <aside className="space-y-4 sm:space-y-5">
                    {/* Status History */}
                    <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5">
                      <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <Truck className="h-4 w-4 text-teal-600" /> Status History
                      </h3>
                      <ol className="mt-3 space-y-3">
                        {(activeOrder.orderStatusHistory || []).map((entry, i) => (
                          <li key={i} className="flex gap-3">
                            <div className="mt-1 flex flex-col items-center">
                              <span className="h-2.5 w-2.5 rounded-full bg-teal-500" />
                              {i <
                              (activeOrder.orderStatusHistory?.length || 0) - 1 ? (
                                <span className="mt-1 h-full w-px bg-slate-200" />
                              ) : null}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-900">
                                {entry.status}
                              </p>
                              <p className="text-xs text-slate-500">
                                {formatDateTimeLabel(entry.changedAt)}
                              </p>
                              {entry.note ? (
                                <p className="mt-1 whitespace-pre-wrap text-xs text-slate-600">
                                  {entry.note}
                                </p>
                              ) : null}
                            </div>
                          </li>
                        ))}
                      </ol>
                    </div>

                    {/* Customer note */}
                    {activeOrder.customerSnapshot?.notes ? (
                      <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5">
                        <h3 className="text-sm font-semibold text-slate-900">
                          Customer note
                        </h3>
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                          {activeOrder.customerSnapshot.notes}
                        </p>
                      </div>
                    ) : null}

                    {/* Terms & Notes */}
                    {activeOrder.termsAndConditions ||
                    activeOrder.additionalMessages ||
                    activeOrder.internalNotes ? (
                      <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5">
                        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                          <StickyNote className="h-4 w-4 text-teal-600" /> Terms & Notes
                        </h3>
                        <div className="mt-3 space-y-3 text-sm text-slate-700">
                          {activeOrder.termsAndConditions ? (
                            <div>
                              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                Terms & conditions
                              </p>
                              <p className="mt-1 whitespace-pre-wrap">
                                {activeOrder.termsAndConditions}
                              </p>
                            </div>
                          ) : null}
                          {activeOrder.additionalMessages ? (
                            <div>
                              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                Additional message
                              </p>
                              <p className="mt-1 whitespace-pre-wrap">
                                {activeOrder.additionalMessages}
                              </p>
                            </div>
                          ) : null}
                          {activeOrder.internalNotes ? (
                            <div>
                              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                Internal notes (staff only)
                              </p>
                              <p className="mt-1 whitespace-pre-wrap">
                                {activeOrder.internalNotes}
                              </p>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    ) : null}

                    {/* Reference */}
                    <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5">
                      <h3 className="text-sm font-semibold text-slate-900">Reference</h3>
                      <div className="mt-2 space-y-1 text-sm text-slate-600">
                        <p>
                          <span className="text-slate-400">Order #:</span>{" "}
                          {activeOrder.orderNumber}
                        </p>
                        <p>
                          <span className="text-slate-400">Order Created at:</span>{" "}
                          {formatDateTimeLabel(activeOrder.createdAt)}
                        </p>
                        <p>
                          <span className="text-slate-400">Status Updated by:</span>{" "}
                          {(() => {
                            const history = activeOrder.orderStatusHistory || [];
                            const lastEntry = history[history.length - 1];
                            return lastEntry?.changedByEmail || "—";
                          })()}
                        </p>
                        <p>
                          <span className="text-slate-400">Last edited by:</span>{" "}
                          {activeOrder.orderEditedByEmail ||
                            activeOrder.orderEditedByName ||
                            "—"}
                        </p>
                        {activeOrder.orderEditedAt ? (
                          <p>
                            <span className="text-slate-400">Last edited at:</span>{" "}
                            {formatDateTimeLabel(activeOrder.orderEditedAt)}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </aside>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </DashboardLayout>
  );
}