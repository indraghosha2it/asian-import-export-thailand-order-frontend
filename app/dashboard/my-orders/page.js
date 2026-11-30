// "use client";

// import { useEffect, useMemo, useState } from "react";
// import { useRouter } from "next/navigation";
// import DashboardLayout from "@/components/Dashboard/DashboardLayout";
// import { useAuth } from "@/context/AuthContext";
// import {
//    downloadOrderInvoicePdf,
//   getMyOrders,
// } from "@/services/orderService";
// import {
//   ShoppingCart,
//   Package,
//   Eye,
//   Download,
//   Search,
//   X,
//   RefreshCw,
//   ChevronDown,
//   User,
//   Wallet,
//   Truck,
//   StickyNote,
//   FileText,
//   Loader2,
// } from "lucide-react";
// import toast from "react-hot-toast";

// /* ─── Constants ─── */
// const ORDER_STATUSES = [
//   "Pending",
//   "Confirmed",
//   "Processing",
//   "Ready for Shipment",
//   "Shipped",
//   "In Transit",
//   "Out for Delivery",
//   "Delivered",
//   "On Hold",
//   "Cancelled",
// ];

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

// /* Statuses where invoice download is DISABLED */
// const INVOICE_HIDDEN_STATUSES = ["Pending", "Cancelled"];

// /* ─── Helpers ─── */
// const formatCurrency = (v) => `$${Number(v || 0).toFixed(2)}`;

// const formatDateLabel = (v) => {
//   if (!v) return "—";
//   const d = new Date(v);
//   return Number.isNaN(d.getTime())
//     ? String(v)
//     : d.toLocaleDateString("en-GB", {
//         day: "numeric",
//         month: "short",
//         year: "numeric",
//       });
// };

// const formatDateTimeLabel = (v) => {
//   if (!v) return "—";
//   const d = new Date(v);
//   return Number.isNaN(d.getTime())
//     ? String(v)
//     : d.toLocaleString("en-GB", {
//         day: "numeric",
//         month: "short",
//         year: "numeric",
//         hour: "2-digit",
//         minute: "2-digit",
//       });
// };

// const getImageUrl = (image) => {
//   if (!image) return "";
//   if (typeof image === "string") return image;
//   if (typeof image === "object") return image.url || image.src || "";
//   return "";
// };

// const getId = (o) => o?._id || o?.id || "";

// /* ═══════════════════════════════════════════════════════════
//    My Orders Page
//    ═══════════════════════════════════════════════════════════ */
// export default function MyOrdersPage() {
//   const router = useRouter();
//   const { user } = useAuth();

//   const [loading, setLoading] = useState(true);
//   const [refreshing, setRefreshing] = useState(false);
//   const [orders, setOrders] = useState([]);

//   const [searchTerm, setSearchTerm] = useState("");
//   const [statusFilter, setStatusFilter] = useState("all");
//   const [placedDate, setPlacedDate] = useState("");   // YYYY-MM-DD
//   const [placedMonth, setPlacedMonth] = useState(""); // YYYY-MM
//   const [placedYear, setPlacedYear] = useState("");   // YYYY

//   const [activeOrder, setActiveOrder] = useState(null);
//   const [expandedOrderId, setExpandedOrderId] = useState(null);
//   const [downloadingId, setDownloadingId] = useState("");

//   /* ─── Load ─── */
//   const loadOrders = async (silent = false) => {
//     try {
//       silent ? setRefreshing(true) : setLoading(true);
//       const data = await getMyOrders();
//       setOrders(data.orders || []);
//     } catch (err) {
//       toast.error(
//         err?.response?.data?.error || err.message || "Failed to load orders"
//       );
//     } finally {
//       setLoading(false);
//       setRefreshing(false);
//     }
//   };

//   useEffect(() => {
//     if (user) loadOrders();
//     else setLoading(false);
//   }, [user]);

//  const handleDownload = async (order) => {
//   try {
//     setDownloadingId(getId(order));
//     const blob = await downloadOrderInvoicePdf(getId(order));   // ← PDF endpoint
//     const url = URL.createObjectURL(blob);
//     const link = document.createElement("a");
//     link.href = url;
//     link.download = `${order.orderNumber || "order"}-invoice.pdf`;   // ← .pdf
//     document.body.appendChild(link);
//     link.click();
//     link.remove();
//     URL.revokeObjectURL(url);
//   } catch (err) {
//     toast.error(
//       err?.response?.data?.error || err.message || "Failed to download invoice"
//     );
//   } finally {
//     setDownloadingId("");
//   }
// };

//   const toggleExpand = (orderId) =>
//     setExpandedOrderId((prev) => (prev === orderId ? null : orderId));

// const filteredOrders = useMemo(() => {
//   const term = searchTerm.trim().toLowerCase();

//   return orders.filter((o) => {
//     // Status
//     if (statusFilter !== "all" && o.orderStatus !== statusFilter) return false;

//     // Search
//     if (term) {
//       const hay = [o.orderNumber, o.customerSnapshot?.name]
//         .filter(Boolean)
//         .join(" ")
//         .toLowerCase();
//       if (!hay.includes(term)) return false;
//     }

//     // Date / Month / Year (AND logic)
//     if (placedDate || placedMonth || placedYear) {
//       if (!o.createdAt) return false;
//       const d = new Date(o.createdAt);
//       if (Number.isNaN(d.getTime())) return false;

//       const year = String(d.getFullYear());
//       const month = String(d.getMonth() + 1).padStart(2, "0");
//       const day = String(d.getDate()).padStart(2, "0");

//       const orderDateString = `${year}-${month}-${day}`;
//       const orderMonthString = `${year}-${month}`;

//       if (placedDate && orderDateString !== placedDate) return false;
//       if (placedMonth && orderMonthString !== placedMonth) return false;
//       if (placedYear && year !== placedYear) return false;
//     }

//     return true;
//   });
// }, [
//   orders,
//   searchTerm,
//   statusFilter,
//   placedDate,
//   placedMonth,
//   placedYear,
// ]);

//   const stats = useMemo(() => {
//     return {
//       total: orders.length,
//       pending: orders.filter((o) => o.orderStatus === "Pending").length,
//       delivered: orders.filter((o) => o.orderStatus === "Delivered").length,
//     };
//   }, [orders]);

//   const clearFilters = () => {
//     setSearchTerm("");
//     setStatusFilter("all");
//     setPlacedDate("");
//   setPlacedMonth("");
//   setPlacedYear("");
//   };

//   /* ─── Auth guard ─── */
//   if (!user) {
//     return (
//       <DashboardLayout>
//         <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
//           <h1 className="text-2xl font-bold text-slate-900">My Orders</h1>
//           <p className="mt-2 text-slate-600">
//             Please log in to view your orders.
//           </p>
//         </div>
//       </DashboardLayout>
//     );
//   }

//   /* ─── Render ─── */
//   return (
//     <DashboardLayout>
//       <div className="space-y-6 [color-scheme:light]">
//         {/* Header */}
//         <div className="rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 p-6 text-white shadow-xl">
//           <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
//             <div className="max-w-2xl">
//               <p className="text-sm uppercase tracking-[0.3em] text-teal-200/80">
//                 My account
//               </p>
//               <h1 className="mt-2 text-3xl font-semibold md:text-4xl">
//                 My Orders
//               </h1>
//               <p className="mt-3 text-sm leading-6 text-slate-200 md:text-base">
//                 Track every order you have placed. Download the invoice once
//                 your order is confirmed.
//               </p>
//             </div>
//             <div className="grid grid-cols-3 gap-3 rounded-2xl border border-white/10 bg-white/5 p-3 text-sm">
//               <div>
//                 <div className="text-slate-300">Total</div>
//                 <div className="text-lg font-semibold">{stats.total}</div>
//               </div>
//               <div>
//                 <div className="text-slate-300">Pending</div>
//                 <div className="text-lg font-semibold">{stats.pending}</div>
//               </div>
//               <div>
//                 <div className="text-slate-300">Delivered</div>
//                 <div className="text-lg font-semibold">{stats.delivered}</div>
//               </div>
//             </div>
//           </div>
//         </div>

//         {/* Filters */}
//         <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
//           <div className="flex items-center justify-between gap-2">
//             <h2 className="text-lg font-semibold text-slate-900">
//               Search &amp; filter
//             </h2>
//             <button
//               type="button"
//               onClick={() => loadOrders(true)}
//               disabled={refreshing}
//               className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
//             >
//               <RefreshCw
//                 className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
//               />
//               Refresh
//             </button>
//           </div>

//           <div className="mt-4 space-y-3">
//             <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 focus-within:border-teal-500">
//               <Search className="h-4 w-4 text-slate-400" />
//               <input
//                 value={searchTerm}
//                 onChange={(e) => setSearchTerm(e.target.value)}
//                 placeholder="Search by order number"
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
// <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
//   {/* Status */}
//   <select
//     value={statusFilter}
//     onChange={(e) => setStatusFilter(e.target.value)}
//     className="min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500"
//   >
//     <option value="all">All statuses</option>
//     {ORDER_STATUSES.map((s) => (
//       <option key={s} value={s}>
//         {s}
//       </option>
//     ))}
//   </select>

//   {/* Date */}
//   <label className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
//     <span className="whitespace-nowrap text-xs font-medium text-slate-500">
//       Date
//     </span>
//     <input
//       type="date"
//       value={placedDate}
//       onChange={(e) => setPlacedDate(e.target.value)}
//       className="w-full min-w-0 bg-transparent text-sm text-slate-900 outline-none"
//     />
//     {placedDate ? (
//       <button
//         type="button"
//         onClick={() => setPlacedDate("")}
//         className="shrink-0 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
//         aria-label="Clear date"
//       >
//         <X className="h-3.5 w-3.5" />
//       </button>
//     ) : null}
//   </label>

//   {/* Month */}
//   <label className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
//     <span className="whitespace-nowrap text-xs font-medium text-slate-500">
//       Month
//     </span>
//     <input
//       type="month"
//       value={placedMonth}
//       onChange={(e) => setPlacedMonth(e.target.value)}
//       className="w-full min-w-0 bg-transparent text-sm text-slate-900 outline-none"
//     />
//     {placedMonth ? (
//       <button
//         type="button"
//         onClick={() => setPlacedMonth("")}
//         className="shrink-0 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
//         aria-label="Clear month"
//       >
//         <X className="h-3.5 w-3.5" />
//       </button>
//     ) : null}
//   </label>

//   {/* Year */}
//   <label className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
//     <span className="whitespace-nowrap text-xs font-medium text-slate-500">
//       Year
//     </span>
//     <select
//       value={placedYear}
//       onChange={(e) => setPlacedYear(e.target.value)}
//       className="w-full min-w-0 bg-transparent text-sm text-slate-900 outline-none"
//     >
//       <option value="">All years</option>
//       {[
//         ...new Set(
//           orders
//             .filter((o) => o.createdAt)
//             .map((o) => new Date(o.createdAt).getFullYear())
//             .filter((y) => Number.isFinite(y))
//         ),
//       ]
//         .sort((a, b) => b - a)
//         .map((y) => (
//           <option key={y} value={String(y)}>
//             {y}
//           </option>
//         ))}
//     </select>
//   </label>

//   {/* Clear */}
//   <button
//     type="button"
//     onClick={clearFilters}
//     className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
//   >
//     Clear
//   </button>
// </div>
//           </div>
//         </div>

//         {/* List */}
//         {loading ? (
//           <div className="flex items-center gap-2 rounded-2xl bg-white p-6 text-slate-600 shadow-sm ring-1 ring-slate-200">
//             <Loader2 className="h-5 w-5 animate-spin" /> Loading your orders...
//           </div>
//         ) : filteredOrders.length === 0 ? (
//           <div className="rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200">
//             <ShoppingCart className="mx-auto mb-3 h-12 w-12 text-slate-300" />
//             <p className="text-lg font-semibold text-slate-900">
//               {orders.length === 0
//                 ? "You haven't placed any orders yet"
//                 : "No orders match your filters"}
//             </p>
//             <p className="mt-1 text-sm text-slate-600">
//               {orders.length === 0
//                 ? "When you place an order, it will appear here."
//                 : "Try clearing your filters or search term."}
//             </p>
//             {orders.length === 0 ? (
//               <button
//                 type="button"
//                 onClick={() => router.push("/products")}
//                 className="mt-4 inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
//               >
//                 <ShoppingCart className="h-4 w-4" />
//                 Continue shopping
//               </button>
//             ) : null}
//           </div>
//         ) : (
//           <div className="grid gap-4">
//             {filteredOrders.map((order) => {
//               const orderId = getId(order);
//               const isExpanded = expandedOrderId === orderId;
//               const orderStatusClass =
//                 orderStatusStyles[order.orderStatus] ||
//                 "bg-slate-100 text-slate-700";
//               const payStatusClass =
//                 paymentStatusStyles[order.paymentStatus] ||
//                 "bg-slate-100 text-slate-700";
//               const canDownload = !INVOICE_HIDDEN_STATUSES.includes(
//                 order.orderStatus
//               );

//               return (
//                 <article
//                   key={orderId}
//                   className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-200"
//                 >
//                   {/* Mobile */}
//                   <div className="space-y-4 p-5 lg:hidden">
//                     <div className="flex items-center justify-between gap-1">
//                       <p className="truncate text-sm font-semibold text-slate-900">
//                         {order.orderNumber}
//                       </p>
//                       <span
//                         className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${orderStatusClass}`}
//                       >
//                         {order.orderStatus}
//                       </span>
//                     </div>
//                    <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 px-3 py-2 text-[11px] ring-1 ring-slate-200">
//   <div className="min-w-0">
//     <p className="text-[9px] uppercase tracking-[0.12em] text-slate-500">
//       Placed
//     </p>
//     <p className="mt-0.5 truncate text-slate-700">
//       {formatDateLabel(order.createdAt)}
//     </p>
//   </div>
//   <div className="min-w-0">
//     <p className="text-[9px] uppercase tracking-[0.12em] text-slate-500">
//       Amounts
//     </p>
//     <p className="mt-0.5 truncate font-semibold text-slate-900">
//       {formatCurrency(order.total)}
//     </p>
//     <p className="text-[10px] leading-tight text-emerald-700">
//       Paid {formatCurrency(order.paidAmount)}
//     </p>
//     <p
//       className={`text-[10px] leading-tight ${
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
// </div>
//                     <div className="flex shrink-0 gap-2 flex-nowrap overflow-x-auto">
//                       <button
//                         type="button"
//                         onClick={() => setActiveOrder(order)}
//                         className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-3 py-2.5 text-sm font-medium text-white hover:bg-teal-700 sm:px-4"
//                       >
//                         <Eye className="h-4 w-4" />
//                         <span className="hidden sm:inline">View</span>
//                       </button>
//                       {canDownload ? (
//                         <button
//                           type="button"
//                           onClick={() => handleDownload(order)}
//                           disabled={downloadingId === orderId}
//                           className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-3 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60 sm:px-4"
//                         >
//                           {downloadingId === orderId ? (
//                             <Loader2 className="h-4 w-4 animate-spin" />
//                           ) : (
//                             <Download className="h-4 w-4" />
//                           )}
//                           <span className="hidden sm:inline">Invoice</span>
//                         </button>
//                       ) : null}
//                       <button
//                         type="button"
//                         onClick={() => toggleExpand(orderId)}
//                         className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 hover:bg-slate-50 sm:px-4"
//                       >
//                         <ChevronDown
//                           className={`h-4 w-4 transition ${
//                             isExpanded ? "rotate-180" : ""
//                           }`}
//                         />
//                         <span className="hidden sm:inline">
//                           {isExpanded ? "Collapse" : "Expand"}
//                         </span>
//                       </button>
//                     </div>
//                   </div>

//                   {/* Desktop row */}
//                   <div
//                     className={`${
//                       isExpanded ? "block" : "hidden"
//                     } border-t border-slate-200 bg-slate-50 p-5 lg:block`}
//                   >
//                     <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.2fr_0.9fr_0.9fr_0.9fr_0.9fr_0.9fr_auto] lg:items-center">
//                       <div>
//                         <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
//                           Order #
//                         </p>
//                         <p className="mt-1 text-sm font-semibold text-slate-900 break-all">
//                           {order.orderNumber}
//                         </p>
//                       </div>
//                       <div>
//                         <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
//                           Placed
//                         </p>
//                         <p className="mt-1 text-sm text-slate-700">
//                           {formatDateLabel(order.createdAt)}
//                         </p>
//                       </div>
//                       <div>
//                       <div className="min-w-0">
//   <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
//     Amounts
//   </p>
//   <p className="mt-1 truncate text-sm font-semibold leading-tight text-slate-900">
//     {formatCurrency(order.total)}
//   </p>
//   <p className="text-[11px] leading-tight text-emerald-700">
//     Paid {formatCurrency(order.paidAmount)}
//   </p>
//   <p
//     className={`text-[11px] leading-tight ${
//       Number(order.total || 0) - Number(order.paidAmount || 0) > 0
//         ? "font-semibold text-rose-700"
//         : "text-slate-500"
//     }`}
//   >
//     Due{" "}
//     {formatCurrency(
//       Math.max(
//         Number(order.total || 0) - Number(order.paidAmount || 0),
//         0
//       )
//     )}
//   </p>
// </div>
//                       </div>
//                       <div>
//                         <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
//                           Status
//                         </p>
//                         <span
//                           className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${orderStatusClass}`}
//                         >
//                           {order.orderStatus}
//                         </span>
//                       </div>
//                       <div>
//                         <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
//                           Payment
//                         </p>
//                         <span
//                           className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${payStatusClass}`}
//                         >
//                           {paymentStatusLabel[order.paymentStatus] ||
//                             order.paymentStatus}
//                         </span>
//                       </div>
//                       <div>
//                         <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
//                           Items
//                         </p>
//                         <p className="mt-1 text-sm text-slate-700">
//                           {order.items?.length || 0}
//                         </p>
//                       </div>
//                       <div className="flex flex-wrap justify-start gap-2 lg:justify-end">
//                         <button
//                           type="button"
//                           onClick={() => setActiveOrder(order)}
//                           className="inline-flex items-center justify-center rounded-lg bg-teal-600 p-2 text-white hover:bg-teal-700"
//                           title="View"
//                         >
//                           <Eye className="h-4 w-4" />
//                         </button>
//                         {canDownload ? (
//                           <button
//                             type="button"
//                             onClick={() => handleDownload(order)}
//                             disabled={downloadingId === orderId}
//                             className="inline-flex items-center justify-center rounded-lg bg-slate-950 p-2 text-white hover:bg-slate-800 disabled:opacity-60"
//                             title="Download invoice"
//                           >
//                             {downloadingId === orderId ? (
//                               <Loader2 className="h-4 w-4 animate-spin" />
//                             ) : (
//                               <Download className="h-4 w-4" />
//                             )}
//                           </button>
//                         ) : null}
//                       </div>
//                     </div>
//                   </div>
//                 </article>
//               );
//             })}
//           </div>
//         )}

//         {/* ───────────── VIEW MODAL (full details) ───────────── */}
//         {activeOrder ? (
//           <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
//             <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-[28px] bg-white shadow-2xl">
//               {/* Header */}
//               <div className="border-b border-slate-200 bg-white px-6 py-4">
//                 <div className="flex flex-wrap items-start justify-between gap-3">
//                   <div className="min-w-0">
//                     <p className="text-xs uppercase tracking-[0.25em] text-teal-600">
//                       Order detail
//                     </p>
//                     <h2 className="mt-1 truncate text-2xl font-semibold text-slate-900">
//                       {activeOrder.orderNumber}
//                     </h2>
//                   </div>
//                   <div className="flex shrink-0 items-center gap-2">
//                     {!INVOICE_HIDDEN_STATUSES.includes(
//                       activeOrder.orderStatus
//                     ) ? (
//                       <button
//                         type="button"
//                         onClick={() => handleDownload(activeOrder)}
//                         className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 sm:px-4"
//                       >
//                         <Download className="h-4 w-4" />
//                         <span className="hidden sm:inline">Invoice</span>
//                       </button>
//                     ) : null}
//                     <button
//                       type="button"
//                       onClick={() => setActiveOrder(null)}
//                       className="rounded-full bg-slate-100 p-2 text-slate-600 hover:bg-slate-200"
//                       aria-label="Close"
//                     >
//                       <X className="h-5 w-5" />
//                     </button>
//                   </div>
//                 </div>

//                 {/* Meta strip */}
//                 <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
//                   <span
//                     className={`rounded-full px-3 py-1 font-semibold ${
//                       orderStatusStyles[activeOrder.orderStatus] ||
//                       "bg-slate-100 text-slate-700"
//                     }`}
//                   >
//                     {activeOrder.orderStatus}
//                   </span>
//                   <span
//                     className={`rounded-full px-3 py-1 font-semibold ${
//                       paymentStatusStyles[activeOrder.paymentStatus] ||
//                       "bg-slate-100 text-slate-700"
//                     }`}
//                   >
//                     {paymentStatusLabel[activeOrder.paymentStatus] ||
//                       activeOrder.paymentStatus}
//                   </span>
//                   <span className="rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-700">
//                     Placed: {formatDateTimeLabel(activeOrder.createdAt)}
//                   </span>
//                   <span className="rounded-full bg-slate-900 px-3 py-1 font-semibold text-white">
//                     Total: {formatCurrency(activeOrder.total)}
//                   </span>
//                 </div>
//               </div>

//               {/* Body */}
//               <div className="min-h-0 flex-1 overflow-y-auto bg-slate-50 px-6 py-6">
//                 <div className="grid gap-6 lg:grid-cols-[1.05fr_1fr]">
//                   {/* ═════════ LEFT COLUMN ═════════ */}
//                   <section className="space-y-5">
//                     {/* Shipping Details */}
//                     <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
//                       <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
//                         <User className="h-4 w-4 text-teal-600" /> Shipping
//                         Details
//                       </h3>
//                       <div className="mt-3 grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
//                         <p>
//                           <span className="text-slate-400">Name:</span>{" "}
//                           {activeOrder.customerSnapshot?.name || "—"}
//                         </p>
//                         <p>
//                           <span className="text-slate-400">Email:</span>{" "}
//                           {activeOrder.customerSnapshot?.email || "—"}
//                         </p>
//                         <p>
//                           <span className="text-slate-400">Phone:</span>{" "}
//                           {activeOrder.customerSnapshot?.phone || "—"}
//                         </p>
//                         <p>
//                           <span className="text-slate-400">Company:</span>{" "}
//                           {activeOrder.customerSnapshot?.companyName || "—"}
//                         </p>
//                         <p className="sm:col-span-2">
//                           <span className="text-slate-400">Address:</span>{" "}
//                           {activeOrder.customerSnapshot?.address || "—"}
//                         </p>
//                         <p>
//                           <span className="text-slate-400">City:</span>{" "}
//                           {activeOrder.customerSnapshot?.city || "—"}
//                         </p>
//                         <p>
//                           <span className="text-slate-400">State/Zone:</span>{" "}
//                           {activeOrder.customerSnapshot?.state ||
//                             activeOrder.customerSnapshot?.zone ||
//                             "—"}
//                         </p>
//                         <p>
//                           <span className="text-slate-400">Zip:</span>{" "}
//                           {activeOrder.customerSnapshot?.zipCode || "—"}
//                         </p>
//                         <p>
//                           <span className="text-slate-400">WhatsApp:</span>{" "}
//                           {activeOrder.customerSnapshot?.whatsappNumber || "—"}
//                         </p>
                        
//                       </div>
//                     </div>

//                     {/* Invoice / Quote Meta */}
//                     <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
//                       <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
//                         <FileText className="h-4 w-4 text-teal-600" /> Invoice /
//                         Quote Meta
//                       </h3>
//                       <div className="mt-3 grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
//                         <p>
//                           <span className="text-slate-400">Issue date:</span>{" "}
//                           {formatDateLabel(activeOrder.invoiceIssueDate)}
//                         </p>
//                         <p>
//                           <span className="text-slate-400">Validity date:</span>{" "}
//                           {formatDateLabel(activeOrder.invoiceValidityDate)}
//                         </p>
//                         <p>
//                           <span className="text-slate-400">Payment terms:</span>{" "}
//                           {activeOrder.paymentTerms || "—"}
//                         </p>
//                         <p>
//                           <span className="text-slate-400">
//                             Production time:
//                           </span>{" "}
//                           {activeOrder.productionTime || "—"}
//                         </p>
//                         <p>
//                           <span className="text-slate-400">
//                             Port of loading:
//                           </span>{" "}
//                           {activeOrder.portOfLoading || "—"}
//                         </p>
//                         <p>
//                           <span className="text-slate-400">Incoterms:</span>{" "}
//                           {activeOrder.incoterms || "—"}
//                         </p>
//                         <p className="sm:col-span-2">
//                           <span className="text-slate-400">
//                             Delivery address:
//                           </span>{" "}
//                           {activeOrder.deliveryAddress || "—"}
//                         </p>
//                         <div className="sm:col-span-2">
//                           <span className="text-slate-400">Bank details:</span>
//                           <p className="mt-1 whitespace-pre-wrap text-slate-700">
//                             {activeOrder.bankDetails || "—"}
//                           </p>
//                         </div>
//                       </div>
//                     </div>

//                     {/* Payment Summary */}
//                     <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
//                       <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
//                         <Wallet className="h-4 w-4 text-teal-600" /> Payment
//                         Summary
//                       </h3>
//                       <div className="mt-3 space-y-1.5 text-sm text-slate-700">
//                         <div className="flex justify-between">
//                           <span className="text-slate-400">
//                             Product subtotal
//                           </span>
//                           <span>
//                             {formatCurrency(
//                               activeOrder.productSubtotal ||
//                                 activeOrder.subtotal
//                             )}
//                           </span>
//                         </div>
//                         <div className="flex justify-between">
//                           <span className="text-slate-400">
//                             VAT ({Number(activeOrder.vatRate || 0)}%)
//                           </span>
//                           <span>{formatCurrency(activeOrder.vatAmount)}</span>
//                         </div>
//                         <div className="flex justify-between">
//                           <span className="text-slate-400">
//                             Discount ({Number(activeOrder.discountRate || 0)}%)
//                           </span>
//                           <span>
//                             - {formatCurrency(activeOrder.discountAmount)}
//                           </span>
//                         </div>
//                         <div className="flex justify-between">
//                           <span className="text-slate-400">Shipping</span>
//                           <span>{formatCurrency(activeOrder.shippingCost)}</span>
//                         </div>
//                         <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 text-base font-semibold text-slate-900">
//                           <span>Total</span>
//                           <span>{formatCurrency(activeOrder.total)}</span>
//                         </div>
//                         <div className="flex justify-between">
//                           <span className="text-slate-400">Paid</span>
//                           <span>{formatCurrency(activeOrder.paidAmount)}</span>
//                         </div>
//                         <div className="flex justify-between">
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
//                         <div className="flex justify-between">
//                           <span className="text-slate-400">
//                             Payment method
//                           </span>
//                           <span>
//                             {String(
//                               activeOrder.paymentMethod || "bank"
//                             ).replace(/-/g, " ")}
//                           </span>
//                         </div>
//                         {activeOrder.paymentNotes ? (
//                           <div className="mt-2 border-t border-slate-200 pt-2">
//                             <span className="text-slate-400">
//                               Payment note:
//                             </span>
//                             <p className="mt-1 whitespace-pre-wrap">
//                               {activeOrder.paymentNotes}
//                             </p>
//                           </div>
//                         ) : null}
//                       </div>
//                     </div>

//                     {/* Items */}
//                     {Array.isArray(activeOrder.items) &&
//                     activeOrder.items.length > 0 ? (
//                       <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
//                         <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
//                           <Package className="h-4 w-4 text-teal-600" /> Items (
//                           {activeOrder.items.length})
//                         </h3>
//                         <div className="mt-3 space-y-3">
//                           {activeOrder.items.map((item, index) => {
//                             const imageUrl = getImageUrl(item.image);
//                             return (
//                               <div
//                                 key={`${item.productId || "item"}-${index}`}
//                                 className="flex gap-3 rounded-2xl border border-slate-200 p-3"
//                               >
//                                 <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-xl bg-slate-100">
//                                   {imageUrl ? (
//                                     // eslint-disable-next-line @next/next/no-img-element
//                                     <img
//                                       src={imageUrl}
//                                       alt={item.title || item.name}
//                                       className="h-full w-full object-cover"
//                                     />
//                                   ) : (
//                                     <div className="flex h-full w-full items-center justify-center text-slate-400">
//                                       <Package className="h-5 w-5" />
//                                     </div>
//                                   )}
//                                 </div>
//                                 <div className="min-w-0 flex-1">
//                                   <div className="flex items-start justify-between gap-2">
//                                     <p className="truncate text-sm font-semibold text-slate-900">
//                                       {item.title || item.name}
//                                     </p>
//                                     <p className="shrink-0 text-sm font-semibold text-slate-900">
//                                       {formatCurrency(item.lineTotal)}
//                                     </p>
//                                   </div>
//                                   <div className="mt-1 grid gap-1 text-xs text-slate-600 sm:grid-cols-2">
//                                     {item.brand ? (
//                                       <p>Brand: {item.brand}</p>
//                                     ) : null}
//                                     {item.pattern ? (
//                                       <p>Pattern: {item.pattern}</p>
//                                     ) : null}
//                                     {item.size ? (
//                                       <p>Size: {item.size}</p>
//                                     ) : null}
//                                     {item.ply ? <p>Ply: {item.ply}</p> : null}
//                                   </div>
//                                   <div className="mt-2 grid grid-cols-2 gap-1 text-xs text-slate-600 sm:grid-cols-4">
//                                     <p>Qty: {Number(item.quantity || 0)}</p>
//                                     <p>
//                                       Unit: {formatCurrency(item.unitPrice)}
//                                     </p>
//                                     <p>
//                                       Disc: {formatCurrency(item.discount)}
//                                     </p>
//                                     <p className="sm:text-right">
//                                       Line: {formatCurrency(item.lineTotal)}
//                                     </p>
//                                   </div>
//                                 </div>
//                               </div>
//                             );
//                           })}
//                         </div>
//                       </div>
//                     ) : null}
//                   </section>

//                   {/* ═════════ RIGHT COLUMN ═════════ */}
//                   <aside className="space-y-5">
//                     {/* Status Timeline */}
//                     <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
//                       <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
//                         <Truck className="h-4 w-4 text-teal-600" /> Status
//                         Timeline
//                       </h3>
//                       <ol className="mt-3 space-y-3">
//                         {(activeOrder.orderStatusHistory || []).map(
//                           (entry, i) => (
//                             <li key={i} className="flex gap-3">
//                               <div className="mt-1 flex flex-col items-center">
//                                 <span className="h-2.5 w-2.5 rounded-full bg-teal-500" />
//                                 {i <
//                                 (activeOrder.orderStatusHistory?.length ||
//                                   0) -
//                                   1 ? (
//                                   <span className="mt-1 h-full w-px bg-slate-200" />
//                                 ) : null}
//                               </div>
//                               <div className="min-w-0">
//                                 <p className="text-sm font-semibold text-slate-900">
//                                   {entry.status}
//                                 </p>
//                                 <p className="text-xs text-slate-500">
//                                   {formatDateTimeLabel(entry.changedAt)}
//                                 </p>
//                                 {entry.note ? (
//                                   <p className="mt-1 whitespace-pre-wrap text-xs text-slate-600">
//                                     {entry.note}
//                                   </p>
//                                 ) : null}
//                               </div>
//                             </li>
//                           )
//                         )}
//                       </ol>
//                     </div>

//                     {/* Customer Note */}
//                     {activeOrder.customerSnapshot?.notes ? (
//                       <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
//                         <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
//                           <StickyNote className="h-4 w-4 text-teal-600" />{" "}
//                           Customer Note
//                         </h3>
//                         <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
//                           {activeOrder.customerSnapshot.notes}
//                         </p>
//                       </div>
//                     ) : null}

//                     {/* Terms & Notes */}
//                     {activeOrder.termsAndConditions ||
//                     activeOrder.additionalMessages ? (
//                       <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
//                         <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
//                           <FileText className="h-4 w-4 text-teal-600" /> Terms
//                           &amp; Notes
//                         </h3>
//                         <div className="mt-3 space-y-3 text-sm text-slate-700">
//                           {activeOrder.termsAndConditions ? (
//                             <div>
//                               <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
//                                 Terms &amp; conditions
//                               </p>
//                               <p className="mt-1 whitespace-pre-wrap">
//                                 {activeOrder.termsAndConditions}
//                               </p>
//                             </div>
//                           ) : null}
//                           {activeOrder.additionalMessages ? (
//                             <div>
//                               <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
//                                 Additional message
//                               </p>
//                               <p className="mt-1 whitespace-pre-wrap">
//                                 {activeOrder.additionalMessages}
//                               </p>
//                             </div>
//                           ) : null}
//                         </div>
//                       </div>
//                     ) : null}

//                   </aside>
//                 </div>
//               </div>
//             </div>
//           </div>
//         ) : null}
//       </div>
//     </DashboardLayout>
//   );
// }


"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/Dashboard/DashboardLayout";
import { useAuth } from "@/context/AuthContext";
import {
   downloadOrderInvoicePdf,
  getMyOrders,
} from "@/services/orderService";
import {
  ShoppingCart,
  Package,
  Eye,
  Download,
  Search,
  X,
  RefreshCw,
  User,
  Wallet,
  Truck,
  StickyNote,
  FileText,
  Loader2,
} from "lucide-react";
import toast from "react-hot-toast";

/* ─── Constants ─── */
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

/* Statuses where invoice download is DISABLED */
const INVOICE_HIDDEN_STATUSES = ["Pending", "Cancelled"];

/* ─── Helpers ─── */
const formatCurrency = (v) => `$${Number(v || 0).toFixed(2)}`;

const formatDateLabel = (v) => {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime())
    ? String(v)
    : d.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
};

const formatDateTimeLabel = (v) => {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime())
    ? String(v)
    : d.toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
};

const getImageUrl = (image) => {
  if (!image) return "";
  if (typeof image === "string") return image;
  if (typeof image === "object") return image.url || image.src || "";
  return "";
};

const getId = (o) => o?._id || o?.id || "";

/* ═══════════════════════════════════════════════════════════
   My Orders Page
   ═══════════════════════════════════════════════════════════ */
export default function MyOrdersPage() {
  const router = useRouter();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [orders, setOrders] = useState([]);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [placedDate, setPlacedDate] = useState("");   // YYYY-MM-DD
  const [placedMonth, setPlacedMonth] = useState(""); // YYYY-MM
  const [placedYear, setPlacedYear] = useState("");   // YYYY

  const [activeOrder, setActiveOrder] = useState(null);
  const [downloadingId, setDownloadingId] = useState("");

  /* ─── Load ─── */
  const loadOrders = async (silent = false) => {
    try {
      silent ? setRefreshing(true) : setLoading(true);
      const data = await getMyOrders();
      setOrders(data.orders || []);
    } catch (err) {
      toast.error(
        err?.response?.data?.error || err.message || "Failed to load orders"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (user) loadOrders();
    else setLoading(false);
  }, [user]);

 const handleDownload = async (order) => {
  try {
    setDownloadingId(getId(order));
    const blob = await downloadOrderInvoicePdf(getId(order));   // ← PDF endpoint
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${order.orderNumber || "order"}-invoice.pdf`;   // ← .pdf
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  } catch (err) {
    toast.error(
      err?.response?.data?.error || err.message || "Failed to download invoice"
    );
  } finally {
    setDownloadingId("");
  }
};

const filteredOrders = useMemo(() => {
  const term = searchTerm.trim().toLowerCase();

  return orders.filter((o) => {
    // Status
    if (statusFilter !== "all" && o.orderStatus !== statusFilter) return false;

    // Search
    if (term) {
      const hay = [o.orderNumber, o.customerSnapshot?.name]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!hay.includes(term)) return false;
    }

    // Date / Month / Year (AND logic)
    if (placedDate || placedMonth || placedYear) {
      if (!o.createdAt) return false;
      const d = new Date(o.createdAt);
      if (Number.isNaN(d.getTime())) return false;

      const year = String(d.getFullYear());
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");

      const orderDateString = `${year}-${month}-${day}`;
      const orderMonthString = `${year}-${month}`;

      if (placedDate && orderDateString !== placedDate) return false;
      if (placedMonth && orderMonthString !== placedMonth) return false;
      if (placedYear && year !== placedYear) return false;
    }

    return true;
  });
}, [
  orders,
  searchTerm,
  statusFilter,
  placedDate,
  placedMonth,
  placedYear,
]);

  const stats = useMemo(() => {
    return {
      total: orders.length,
      pending: orders.filter((o) => o.orderStatus === "Pending").length,
      delivered: orders.filter((o) => o.orderStatus === "Delivered").length,
    };
  }, [orders]);

  const clearFilters = () => {
    setSearchTerm("");
    setStatusFilter("all");
    setPlacedDate("");
  setPlacedMonth("");
  setPlacedYear("");
  };

  /* ─── Auth guard ─── */
  if (!user) {
    return (
      <DashboardLayout>
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <h1 className="text-2xl font-bold text-slate-900">My Orders</h1>
          <p className="mt-2 text-slate-600">
            Please log in to view your orders.
          </p>
        </div>
      </DashboardLayout>
    );
  }

  /* ─── Render ─── */
  return (
    <DashboardLayout>
      <div className="space-y-5 sm:space-y-6 [color-scheme:light]">
        {/* Header */}
        <div className="rounded-2xl sm:rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 p-4 sm:p-6 text-white shadow-xl">
          <div className="flex flex-col gap-3 sm:gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-[10px] sm:text-sm uppercase tracking-[0.25em] sm:tracking-[0.3em] text-teal-200/80">
                My account
              </p>
              <h1 className="mt-1 sm:mt-2 text-2xl sm:text-3xl font-semibold md:text-4xl">
                My Orders
              </h1>
              <p className="mt-2 sm:mt-3 text-xs sm:text-sm leading-5 sm:leading-6 text-slate-200 md:text-base">
                Track every order you have placed. Download the invoice once
                your order is confirmed.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:gap-3 rounded-xl sm:rounded-2xl border border-white/10 bg-white/5 p-2.5 sm:p-3 text-xs sm:text-sm">
              <div>
                <div className="text-slate-300">Total</div>
                <div className="text-base sm:text-lg font-semibold">{stats.total}</div>
              </div>
              <div>
                <div className="text-slate-300">Pending</div>
                <div className="text-base sm:text-lg font-semibold">{stats.pending}</div>
              </div>
              <div>
                <div className="text-slate-300">Delivered</div>
                <div className="text-base sm:text-lg font-semibold">{stats.delivered}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="rounded-2xl bg-white p-3 sm:p-4 shadow-sm ring-1 ring-slate-200">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base sm:text-lg font-semibold text-slate-900">
              Search &amp; filter
            </h2>
            <button
              type="button"
              onClick={() => loadOrders(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 sm:gap-2 rounded-xl border border-slate-200 bg-white px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${refreshing ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
          </div>

          <div className="mt-3 sm:mt-4 space-y-2.5 sm:space-y-3">
            {/* Search — full width row */}
            <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 sm:px-3 py-2 sm:py-2.5 focus-within:border-teal-500">
              <Search className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-slate-400" />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by order number"
                className="w-full bg-transparent text-xs sm:text-sm text-slate-900 outline-none placeholder:text-slate-400"
              />
              {searchTerm ? (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  aria-label="Clear search"
                >
                  <X className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                </button>
              ) : null}
            </label>

            {/* Filters — 2 per line on mobile */}
            <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-3 xl:grid-cols-5">
              {/* Status */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="col-span-2 sm:col-span-1 min-w-0 rounded-xl border border-slate-200 bg-white px-2.5 sm:px-3 py-2 sm:py-2.5 text-xs sm:text-sm text-slate-900 outline-none focus:border-teal-500"
              >
                <option value="all">All statuses</option>
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              {/* Date */}
              <label className="flex min-w-0 items-center gap-1.5 sm:gap-2 rounded-xl border border-slate-200 bg-white px-2 sm:px-3 py-2 sm:py-2.5">
                <span className="whitespace-nowrap text-[10px] sm:text-xs font-medium text-slate-500">
                  Date
                </span>
                <input
                  type="date"
                  value={placedDate}
                  onChange={(e) => setPlacedDate(e.target.value)}
                  className="w-full min-w-0 bg-transparent text-xs sm:text-sm text-slate-900 outline-none"
                />
                {placedDate ? (
                  <button
                    type="button"
                    onClick={() => setPlacedDate("")}
                    className="shrink-0 rounded-full p-0.5 sm:p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    aria-label="Clear date"
                  >
                    <X className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  </button>
                ) : null}
              </label>

              {/* Month */}
              <label className="flex min-w-0 items-center gap-1.5 sm:gap-2 rounded-xl border border-slate-200 bg-white px-2 sm:px-3 py-2 sm:py-2.5">
                <span className="whitespace-nowrap text-[10px] sm:text-xs font-medium text-slate-500">
                  Month
                </span>
                <input
                  type="month"
                  value={placedMonth}
                  onChange={(e) => setPlacedMonth(e.target.value)}
                  className="w-full min-w-0 bg-transparent text-xs sm:text-sm text-slate-900 outline-none"
                />
                {placedMonth ? (
                  <button
                    type="button"
                    onClick={() => setPlacedMonth("")}
                    className="shrink-0 rounded-full p-0.5 sm:p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    aria-label="Clear month"
                  >
                    <X className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  </button>
                ) : null}
              </label>

              {/* Year */}
              <label className="flex min-w-0 items-center gap-1.5 sm:gap-2 rounded-xl border border-slate-200 bg-white px-2 sm:px-3 py-2 sm:py-2.5">
                <span className="whitespace-nowrap text-[10px] sm:text-xs font-medium text-slate-500">
                  Year
                </span>
                <select
                  value={placedYear}
                  onChange={(e) => setPlacedYear(e.target.value)}
                  className="w-full min-w-0 bg-transparent text-xs sm:text-sm text-slate-900 outline-none"
                >
                  <option value="">All years</option>
                  {[
                    ...new Set(
                      orders
                        .filter((o) => o.createdAt)
                        .map((o) => new Date(o.createdAt).getFullYear())
                        .filter((y) => Number.isFinite(y))
                    ),
                  ]
                    .sort((a, b) => b - a)
                    .map((y) => (
                      <option key={y} value={String(y)}>
                        {y}
                      </option>
                    ))}
                </select>
              </label>

              {/* Clear */}
              <button
                type="button"
                onClick={clearFilters}
                className="col-span-2 sm:col-span-1 rounded-xl border border-slate-200 bg-white px-3 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Clear
              </button>
            </div>
          </div>
        </div>

        {/* List */}
        {loading ? (
          <div className="flex items-center gap-2 rounded-2xl bg-white p-4 sm:p-6 text-sm sm:text-base text-slate-600 shadow-sm ring-1 ring-slate-200">
            <Loader2 className="h-4 w-4 sm:h-5 sm:w-5 animate-spin" /> Loading your orders...
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="rounded-2xl bg-white p-6 sm:p-8 text-center shadow-sm ring-1 ring-slate-200">
            <ShoppingCart className="mx-auto mb-3 h-10 w-10 sm:h-12 sm:w-12 text-slate-300" />
            <p className="text-base sm:text-lg font-semibold text-slate-900">
              {orders.length === 0
                ? "You haven't placed any orders yet"
                : "No orders match your filters"}
            </p>
            <p className="mt-1 text-xs sm:text-sm text-slate-600">
              {orders.length === 0
                ? "When you place an order, it will appear here."
                : "Try clearing your filters or search term."}
            </p>
            {orders.length === 0 ? (
              <button
                type="button"
                onClick={() => router.push("/products")}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-teal-600 px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-teal-700"
              >
                <ShoppingCart className="h-4 w-4" />
                Continue shopping
              </button>
            ) : null}
          </div>
        ) : (
          <div className="grid gap-3 sm:gap-4">
            {filteredOrders.map((order) => {
              const orderId = getId(order);
              const orderStatusClass =
                orderStatusStyles[order.orderStatus] ||
                "bg-slate-100 text-slate-700";
              const payStatusClass =
                paymentStatusStyles[order.paymentStatus] ||
                "bg-slate-100 text-slate-700";
              const canDownload = !INVOICE_HIDDEN_STATUSES.includes(
                order.orderStatus
              );
              const due = Math.max(
                Number(order.total || 0) - Number(order.paidAmount || 0),
                0
              );

              return (
                <article
                  key={orderId}
                  className="overflow-hidden rounded-2xl sm:rounded-3xl bg-white shadow-sm ring-1 ring-slate-200"
                >
                  {/* Single details block — no duplication, no expand toggle */}
                  <div className="p-3.5 sm:p-5">
                    <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-[1.2fr_0.9fr_0.9fr_0.9fr_0.9fr_0.9fr_auto] lg:items-center">
                      {/* Order # */}
                      <div className="min-w-0">
                        <p className="text-[10px] sm:text-xs uppercase tracking-[0.18em] text-slate-500">
                          Order #
                        </p>
                        <p className="mt-0.5 sm:mt-1 text-xs sm:text-sm font-semibold text-slate-900 break-all">
                          {order.orderNumber}
                        </p>
                      </div>

                      {/* Placed */}
                      <div className="min-w-0">
                        <p className="text-[10px] sm:text-xs uppercase tracking-[0.18em] text-slate-500">
                          Placed
                        </p>
                        <p className="mt-0.5 sm:mt-1 text-xs sm:text-sm text-slate-700">
                          {formatDateLabel(order.createdAt)}
                        </p>
                      </div>

                      {/* Amounts */}
                      <div className="min-w-0">
                        <p className="text-[10px] sm:text-xs uppercase tracking-[0.18em] text-slate-500">
                          Amounts
                        </p>
                        <p className="mt-0.5 sm:mt-1 truncate text-xs sm:text-sm font-semibold leading-tight text-slate-900">
                          {formatCurrency(order.total)}
                        </p>
                        <p className="text-[10px] sm:text-[11px] leading-tight text-emerald-700">
                          Paid {formatCurrency(order.paidAmount)}
                        </p>
                        <p
                          className={`text-[10px] sm:text-[11px] leading-tight ${
                            due > 0
                              ? "font-semibold text-rose-700"
                              : "text-slate-500"
                          }`}
                        >
                          Due {formatCurrency(due)}
                        </p>
                      </div>

                      {/* Status */}
                      <div className="min-w-0">
                        <p className="text-[10px] sm:text-xs uppercase tracking-[0.18em] text-slate-500">
                          Status
                        </p>
                        <span
                          className={`mt-0.5 sm:mt-1 inline-flex rounded-full px-2 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs font-semibold ${orderStatusClass}`}
                        >
                          {order.orderStatus}
                        </span>
                      </div>

                      {/* Payment */}
                      <div className="min-w-0">
                        <p className="text-[10px] sm:text-xs uppercase tracking-[0.18em] text-slate-500">
                          Payment
                        </p>
                        <span
                          className={`mt-0.5 sm:mt-1 inline-flex rounded-full px-2 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs font-semibold ${payStatusClass}`}
                        >
                          {paymentStatusLabel[order.paymentStatus] ||
                            order.paymentStatus}
                        </span>
                      </div>

                      {/* Items */}
                      <div className="min-w-0">
                        <p className="text-[10px] sm:text-xs uppercase tracking-[0.18em] text-slate-500">
                          Items
                        </p>
                        <p className="mt-0.5 sm:mt-1 text-xs sm:text-sm text-slate-700">
                          {order.items?.length || 0}
                        </p>
                      </div>

                      {/* Actions — appear once */}
                      <div className="col-span-2 flex items-center gap-2 lg:col-span-1 lg:justify-end">
                        <button
                          type="button"
                          onClick={() => setActiveOrder(order)}
                          className="inline-flex flex-1 lg:flex-none items-center justify-center gap-1.5 sm:gap-2 rounded-xl bg-teal-600 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-teal-700"
                        >
                          <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                          View
                        </button>
                        {canDownload ? (
                          <button
                            type="button"
                            onClick={() => handleDownload(order)}
                            disabled={downloadingId === orderId}
                            className="inline-flex flex-1 lg:flex-none items-center justify-center gap-1.5 sm:gap-2 rounded-xl bg-slate-950 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
                          >
                            {downloadingId === orderId ? (
                              <Loader2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 animate-spin" />
                            ) : (
                              <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                            )}
                            Invoice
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

        {/* ───────────── VIEW MODAL (full details) ───────────── */}
        {activeOrder ? (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 sm:p-4 backdrop-blur-sm">
            <div className="flex max-h-[95vh] sm:max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-t-[24px] sm:rounded-[28px] bg-white shadow-2xl">
              {/* Header */}
              <div className="border-b border-slate-200 bg-white px-4 sm:px-6 py-3 sm:py-4">
                <div className="flex flex-wrap items-start justify-between gap-2 sm:gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] sm:text-xs uppercase tracking-[0.25em] text-teal-600">
                      Order detail
                    </p>
                    <h2 className="mt-0.5 sm:mt-1 truncate text-lg sm:text-2xl font-semibold text-slate-900">
                      {activeOrder.orderNumber}
                    </h2>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                    {!INVOICE_HIDDEN_STATUSES.includes(
                      activeOrder.orderStatus
                    ) ? (
                      <button
                        type="button"
                        onClick={() => handleDownload(activeOrder)}
                        className="inline-flex items-center gap-1.5 sm:gap-2 rounded-xl bg-slate-950 px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-white hover:bg-slate-800 sm:px-4"
                      >
                        <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        <span>Invoice</span>
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setActiveOrder(null)}
                      className="rounded-full bg-slate-100 p-1.5 sm:p-2 text-slate-600 hover:bg-slate-200"
                      aria-label="Close"
                    >
                      <X className="h-4 w-4 sm:h-5 sm:w-5" />
                    </button>
                  </div>
                </div>

                {/* Meta strip */}
                <div className="mt-2 sm:mt-3 flex flex-wrap items-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs">
                  <span
                    className={`rounded-full px-2 sm:px-3 py-0.5 sm:py-1 font-semibold ${
                      orderStatusStyles[activeOrder.orderStatus] ||
                      "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {activeOrder.orderStatus}
                  </span>
                  <span
                    className={`rounded-full px-2 sm:px-3 py-0.5 sm:py-1 font-semibold ${
                      paymentStatusStyles[activeOrder.paymentStatus] ||
                      "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {paymentStatusLabel[activeOrder.paymentStatus] ||
                      activeOrder.paymentStatus}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2 sm:px-3 py-0.5 sm:py-1 font-medium text-slate-700">
                    Placed: {formatDateTimeLabel(activeOrder.createdAt)}
                  </span>
                  <span className="rounded-full bg-slate-900 px-2 sm:px-3 py-0.5 sm:py-1 font-semibold text-white">
                    Total: {formatCurrency(activeOrder.total)}
                  </span>
                </div>
              </div>

              {/* Body */}
              <div className="min-h-0 flex-1 overflow-y-auto bg-slate-50 px-3 sm:px-6 py-4 sm:py-6">
                <div className="grid gap-4 sm:gap-6 lg:grid-cols-[1.05fr_1fr]">
                  {/* ═════════ LEFT COLUMN ═════════ */}
                  <section className="space-y-3 sm:space-y-5">
                    {/* Shipping Details */}
                    <div className="rounded-2xl sm:rounded-3xl bg-white p-3.5 sm:p-5 shadow-sm ring-1 ring-slate-200">
                      <h3 className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-900">
                        <User className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-teal-600" /> Shipping
                        Details
                      </h3>
                      <div className="mt-2 sm:mt-3 grid gap-1.5 sm:gap-2 text-xs sm:text-sm text-slate-700 sm:grid-cols-2">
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
                    <div className="rounded-2xl sm:rounded-3xl bg-white p-3.5 sm:p-5 shadow-sm ring-1 ring-slate-200">
                      <h3 className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-900">
                        <FileText className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-teal-600" /> Invoice /
                        Quote Meta
                      </h3>
                      <div className="mt-2 sm:mt-3 grid gap-1.5 sm:gap-2 text-xs sm:text-sm text-slate-700 sm:grid-cols-2">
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
                          <span className="text-slate-400">
                            Production time:
                          </span>{" "}
                          {activeOrder.productionTime || "—"}
                        </p>
                        <p>
                          <span className="text-slate-400">
                            Port of loading:
                          </span>{" "}
                          {activeOrder.portOfLoading || "—"}
                        </p>
                        <p>
                          <span className="text-slate-400">Incoterms:</span>{" "}
                          {activeOrder.incoterms || "—"}
                        </p>
                        <p className="sm:col-span-2">
                          <span className="text-slate-400">
                            Delivery address:
                          </span>{" "}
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
                    <div className="rounded-2xl sm:rounded-3xl bg-white p-3.5 sm:p-5 shadow-sm ring-1 ring-slate-200">
                      <h3 className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-900">
                        <Wallet className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-teal-600" /> Payment
                        Summary
                      </h3>
                      <div className="mt-2 sm:mt-3 space-y-1 sm:space-y-1.5 text-xs sm:text-sm text-slate-700">
                        <div className="flex justify-between">
                          <span className="text-slate-400">
                            Product subtotal
                          </span>
                          <span>
                            {formatCurrency(
                              activeOrder.productSubtotal ||
                                activeOrder.subtotal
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
                          <span>
                            - {formatCurrency(activeOrder.discountAmount)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Shipping</span>
                          <span>{formatCurrency(activeOrder.shippingCost)}</span>
                        </div>
                        <div className="mt-1.5 sm:mt-2 flex justify-between border-t border-slate-200 pt-1.5 sm:pt-2 text-sm sm:text-base font-semibold text-slate-900">
                          <span>Total</span>
                          <span>{formatCurrency(activeOrder.total)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Paid</span>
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
                        <div className="flex justify-between">
                          <span className="text-slate-400">
                            Payment method
                          </span>
                          <span>
                            {String(
                              activeOrder.paymentMethod || "bank"
                            ).replace(/-/g, " ")}
                          </span>
                        </div>
                        {activeOrder.paymentNotes ? (
                          <div className="mt-1.5 sm:mt-2 border-t border-slate-200 pt-1.5 sm:pt-2">
                            <span className="text-slate-400">
                              Payment note:
                            </span>
                            <p className="mt-1 whitespace-pre-wrap">
                              {activeOrder.paymentNotes}
                            </p>
                          </div>
                        ) : null}
                      </div>
                    </div>

                    {/* Items */}
                    {Array.isArray(activeOrder.items) &&
                    activeOrder.items.length > 0 ? (
                      <div className="rounded-2xl sm:rounded-3xl bg-white p-3.5 sm:p-5 shadow-sm ring-1 ring-slate-200">
                        <h3 className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-900">
                          <Package className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-teal-600" /> Items (
                          {activeOrder.items.length})
                        </h3>
                        <div className="mt-2 sm:mt-3 space-y-2 sm:space-y-3">
                          {activeOrder.items.map((item, index) => {
                            const imageUrl = getImageUrl(item.image);
                            return (
                              <div
                                key={`${item.productId || "item"}-${index}`}
                                className="flex gap-2 sm:gap-3 rounded-xl sm:rounded-2xl border border-slate-200 p-2 sm:p-3"
                              >
                                <div className="h-12 w-12 sm:h-16 sm:w-16 flex-shrink-0 overflow-hidden rounded-lg sm:rounded-xl bg-slate-100">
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
                                    <p className="truncate text-xs sm:text-sm font-semibold text-slate-900">
                                      {item.title || item.name}
                                    </p>
                                    <p className="shrink-0 text-xs sm:text-sm font-semibold text-slate-900">
                                      {formatCurrency(item.lineTotal)}
                                    </p>
                                  </div>
                                  <div className="mt-0.5 sm:mt-1 grid gap-0.5 sm:gap-1 text-[10px] sm:text-xs text-slate-600 sm:grid-cols-2">
                                    {item.brand ? (
                                      <p>Brand: {item.brand}</p>
                                    ) : null}
                                    {item.pattern ? (
                                      <p>Pattern: {item.pattern}</p>
                                    ) : null}
                                    {item.size ? (
                                      <p>Size: {item.size}</p>
                                    ) : null}
                                    {item.ply ? <p>Ply: {item.ply}</p> : null}
                                  </div>
                                  <div className="mt-1 sm:mt-2 grid grid-cols-2 gap-0.5 sm:gap-1 text-[10px] sm:text-xs text-slate-600 sm:grid-cols-4">
                                    <p>Qty: {Number(item.quantity || 0)}</p>
                                    <p>
                                      Unit: {formatCurrency(item.unitPrice)}
                                    </p>
                                    <p>
                                      Disc: {formatCurrency(item.discount)}
                                    </p>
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

                  {/* ═════════ RIGHT COLUMN ═════════ */}
                  <aside className="space-y-3 sm:space-y-5">
                    {/* Status Timeline */}
                    <div className="rounded-2xl sm:rounded-3xl bg-white p-3.5 sm:p-5 shadow-sm ring-1 ring-slate-200">
                      <h3 className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-900">
                        <Truck className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-teal-600" /> Status
                        Timeline
                      </h3>
                      <ol className="mt-2 sm:mt-3 space-y-2 sm:space-y-3">
                        {(activeOrder.orderStatusHistory || []).map(
                          (entry, i) => (
                            <li key={i} className="flex gap-2 sm:gap-3">
                              <div className="mt-1 flex flex-col items-center">
                                <span className="h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full bg-teal-500" />
                                {i <
                                (activeOrder.orderStatusHistory?.length ||
                                  0) -
                                  1 ? (
                                  <span className="mt-1 h-full w-px bg-slate-200" />
                                ) : null}
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs sm:text-sm font-semibold text-slate-900">
                                  {entry.status}
                                </p>
                                <p className="text-[10px] sm:text-xs text-slate-500">
                                  {formatDateTimeLabel(entry.changedAt)}
                                </p>
                                {entry.note ? (
                                  <p className="mt-0.5 sm:mt-1 whitespace-pre-wrap text-[10px] sm:text-xs text-slate-600">
                                    {entry.note}
                                  </p>
                                ) : null}
                              </div>
                            </li>
                          )
                        )}
                      </ol>
                    </div>

                    {/* Customer Note */}
                    {activeOrder.customerSnapshot?.notes ? (
                      <div className="rounded-2xl sm:rounded-3xl bg-white p-3.5 sm:p-5 shadow-sm ring-1 ring-slate-200">
                        <h3 className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-900">
                          <StickyNote className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-teal-600" />{" "}
                          Customer Note
                        </h3>
                        <p className="mt-1.5 sm:mt-2 whitespace-pre-wrap text-xs sm:text-sm leading-5 sm:leading-6 text-slate-600">
                          {activeOrder.customerSnapshot.notes}
                        </p>
                      </div>
                    ) : null}

                    {/* Terms & Notes */}
                    {activeOrder.termsAndConditions ||
                    activeOrder.additionalMessages ? (
                      <div className="rounded-2xl sm:rounded-3xl bg-white p-3.5 sm:p-5 shadow-sm ring-1 ring-slate-200">
                        <h3 className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-900">
                          <FileText className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-teal-600" /> Terms
                          &amp; Notes
                        </h3>
                        <div className="mt-2 sm:mt-3 space-y-2 sm:space-y-3 text-xs sm:text-sm text-slate-700">
                          {activeOrder.termsAndConditions ? (
                            <div>
                              <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-slate-400">
                                Terms &amp; conditions
                              </p>
                              <p className="mt-0.5 sm:mt-1 whitespace-pre-wrap">
                                {activeOrder.termsAndConditions}
                              </p>
                            </div>
                          ) : null}
                          {activeOrder.additionalMessages ? (
                            <div>
                              <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-slate-400">
                                Additional message
                              </p>
                              <p className="mt-0.5 sm:mt-1 whitespace-pre-wrap">
                                {activeOrder.additionalMessages}
                              </p>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    ) : null}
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