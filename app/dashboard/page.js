// "use client";

// import { useEffect, useMemo, useState } from "react";
// import Link from "next/link";
// import DashboardLayout from "@/components/Dashboard/DashboardLayout";
// import { useAuth } from "@/context/AuthContext";
// import { normalizeRole } from "@/config/dashboardRoutes";
// import { getAllUsers } from "@/services/userService";
// import { getAllOrders, getMyOrders } from "@/services/orderService";
// import {
//   Package,
//   Users,
//   Wallet,
//   TrendingUp,
//   Clock,
//   CheckCircle2,
//   FileText,
//   X,
// } from "lucide-react";
// import toast from "react-hot-toast";

// const formatCurrency = (value) => `$${Number(value || 0).toFixed(2)}`;
// const formatDateLabel = (value) => {
//   if (!value) return "—";
//   const d = new Date(value);
//   return Number.isNaN(d.getTime())
//     ? String(value)
//     : d.toLocaleDateString("en-GB", {
//         day: "numeric",
//         month: "short",
//         year: "numeric",
//       });
// };

// const titleByRole = {
//   admin: "Admin Dashboard",
//   moderator: "Moderator Dashboard",
//   customer: "Customer Dashboard",
// };

// /* ─── Date / Month / Year filter helper ─── */
// const inRange = (createdAt, { date, month, year }) => {
//   if (!date && !month && !year) return true;
//   if (!createdAt) return false;
//   const d = new Date(createdAt);
//   if (Number.isNaN(d.getTime())) return false;
//   const y = String(d.getFullYear());
//   const m = String(d.getMonth() + 1).padStart(2, "0");
//   const day = String(d.getDate()).padStart(2, "0");
//   if (date && `${y}-${m}-${day}` !== date) return false;
//   if (month && `${y}-${m}` !== month) return false;
//   if (year && y !== year) return false;
//   return true;
// };

// export default function DashboardPage() {
//   const { user, userProfile } = useAuth();
//   const role = normalizeRole(userProfile?.role);

//   const [loading, setLoading] = useState(true);
//   const [users, setUsers] = useState([]);
//   const [orders, setOrders] = useState([]);

//   /* Filter state — applies to ALL order-derived stats */
//   const [dateFilter, setDateFilter] = useState("");
//   const [monthFilter, setMonthFilter] = useState("");
//   const [yearFilter, setYearFilter] = useState("");

//   useEffect(() => {
//     let cancelled = false;

//     const loadDashboardData = async () => {
//       if (!user) return;

//       setLoading(true);
//       try {
//         if (role === "admin") {
//           const [usersResult, ordersResult] = await Promise.all([
//             getAllUsers({ limit: 500 }),
//             getAllOrders({ limit: 1000 }),
//           ]);
//           if (cancelled) return;
//           setUsers(usersResult.users || []);
//           setOrders(ordersResult.orders || []);
//         } else if (role === "moderator") {
//           const ordersResult = await getAllOrders({ limit: 1000 });
//           if (cancelled) return;
//           setUsers([]);
//           setOrders(ordersResult.orders || []);
//         } else {
//           const ordersResult = await getMyOrders();
//           if (cancelled) return;
//           setUsers([]);
//           setOrders(ordersResult.orders || []);
//         }
//       } catch (error) {
//         if (!cancelled) {
//           toast.error(
//             error?.response?.data?.error ||
//               error.message ||
//               "Failed to load dashboard overview"
//           );
//         }
//       } finally {
//         if (!cancelled) setLoading(false);
//       }
//     };

//     loadDashboardData();
//     return () => {
//       cancelled = true;
//     };
//   }, [role, user]);

//   /* Customer count (all-time, not order-derived) */
//   const customerCount = useMemo(
//     () => users.filter((u) => u.role === "customer").length,
//     [users]
//   );

//   /* Filtered order set */
//   const filteredOrders = useMemo(
//     () =>
//       orders.filter((o) =>
//         inRange(o.createdAt, {
//           date: dateFilter,
//           month: monthFilter,
//           year: yearFilter,
//         })
//       ),
//     [orders, dateFilter, monthFilter, yearFilter]
//   );

//   /* All order-derived totals respect the filter */
//   const orderTotals = useMemo(() => {
//     const totalOrders = filteredOrders.length;
//     const pending = filteredOrders.filter(
//       (o) => o.orderStatus === "Pending"
//     ).length;
//     const delivered = filteredOrders.filter(
//       (o) => o.orderStatus === "Delivered"
//     ).length;

//     const revenue = filteredOrders.reduce(
//       (s, o) => s + Number(o.total || 0),
//       0
//     );
//     const paid = filteredOrders.reduce(
//       (s, o) => s + Number(o.paidAmount || 0),
//       0
//     );
//     const due = filteredOrders.reduce(
//       (s, o) =>
//         s +
//         Math.max(
//           Number(o.total || 0) - Number(o.paidAmount || 0),
//           0
//         ),
//       0
//     );

//     return { totalOrders, pending, delivered, revenue, paid, due };
//   }, [filteredOrders]);

//   const recentOrders = useMemo(
//     () =>
//       [...filteredOrders]
//         .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
//         .slice(0, 5),
//     [filteredOrders]
//   );

//   /* ─── Stat cards ─── */
//   const statCards = useMemo(() => {
//     if (role === "admin") {
//       return [
//         {
//           icon: Users,
//           label: "All Customers",
//           value: String(customerCount),
//           color: "bg-blue-500",
//           href: "/dashboard/users",
//         },
//         {
//           icon: Package,
//           label: "Orders",
//           value: String(orderTotals.totalOrders),
//           color: "bg-indigo-500",
//           href: "/dashboard/orders",
//         },
//         {
//           icon: TrendingUp,
//           label: "Revenue",
//           value: formatCurrency(orderTotals.revenue),
//           color: "bg-emerald-500",
//           href: "/dashboard/orders",
//         },
//         {
//           icon: Clock,
//           label: "Pending",
//           value: String(orderTotals.pending),
//           color: "bg-amber-500",
//           href: "/dashboard/orders",
//         },
//         {
//           icon: CheckCircle2,
//           label: "Delivered",
//           value: String(orderTotals.delivered),
//           color: "bg-teal-500",
//           href: "/dashboard/orders",
//         },
//         {
//           icon: Wallet,
//           label: "Paid",
//           value: formatCurrency(orderTotals.paid),
//           color: "bg-cyan-500",
//           href: "/dashboard/orders",
//         },
//         {
//           icon: FileText,
//           label: "Due",
//           value: formatCurrency(orderTotals.due),
//           color: "bg-rose-500",
//           href: "/dashboard/orders",
//         },
//       ];
//     }

//     if (role === "moderator") {
//       return [
//         {
//           icon: Package,
//           label: "Orders",
//           value: String(orderTotals.totalOrders),
//           color: "bg-indigo-500",
//           href: "/dashboard/orders",
//         },
//         {
//           icon: Clock,
//           label: "Pending",
//           value: String(orderTotals.pending),
//           color: "bg-amber-500",
//           href: "/dashboard/orders",
//         },
//         {
//           icon: CheckCircle2,
//           label: "Delivered",
//           value: String(orderTotals.delivered),
//           color: "bg-teal-500",
//           href: "/dashboard/orders",
//         },
//       ];
//     }

//     /* customer */
//     return [
//       {
//         icon: Package,
//         label: "My Orders",
//         value: String(orderTotals.totalOrders),
//         color: "bg-indigo-500",
//         href: "/dashboard/my-orders",
//       },
//       {
//         icon: Clock,
//         label: "Pending",
//         value: String(orderTotals.pending),
//         color: "bg-amber-500",
//         href: "/dashboard/my-orders",
//       },
//       {
//         icon: CheckCircle2,
//         label: "Delivered",
//         value: String(orderTotals.delivered),
//         color: "bg-teal-500",
//         href: "/dashboard/my-orders",
//       },
//       {
//         icon: Wallet,
//         label: "Paid",
//         value: formatCurrency(orderTotals.paid),
//         color: "bg-cyan-500",
//         href: "/dashboard/my-orders",
//       },
//       {
//         icon: FileText,
//         label: "Due",
//         value: formatCurrency(orderTotals.due),
//         color: "bg-rose-500",
//         href: "/dashboard/my-orders",
//       },
//     ];
//   }, [role, customerCount, orderTotals]);

//   /* Filter helpers */
//   const hasFilter = Boolean(dateFilter || monthFilter || yearFilter);
//   const clearFilters = () => {
//     setDateFilter("");
//     setMonthFilter("");
//     setYearFilter("");
//   };

//   const availableYears = useMemo(() => {
//     const set = new Set();
//     orders.forEach((o) => {
//       if (!o.createdAt) return;
//       const y = new Date(o.createdAt).getFullYear();
//       if (Number.isFinite(y)) set.add(y);
//     });
//     return [...set].sort((a, b) => b - a);
//   }, [orders]);

//   return (
//     <DashboardLayout>
//       <div className="space-y-6">
//         {/* Hero */}
//         <section className="overflow-hidden rounded-[2rem] bg-gradient-to-r from-teal-600 via-cyan-600 to-blue-500 p-8 shadow-2xl shadow-teal-500/20 text-white">
//           <div className="grid gap-6 lg:grid-cols-[1.5fr_auto] lg:items-center">
//             <div className="max-w-2xl">
//               <p className="text-sm uppercase tracking-[0.35em] text-teal-100/90">
//                 Dashboard overview
//               </p>
//               <h1 className="mt-4 text-4xl font-semibold leading-tight">
//                 {titleByRole[role] || "Dashboard"}
//               </h1>
//               <p className="mt-3 text-sm text-cyan-100/90">
//                 A snapshot of orders, payments, and customers at a glance.
//               </p>
//             </div>
//           </div>
//         </section>

//         {/* Date / Month / Year filter */}
//         <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
//           <div className="flex flex-wrap items-center justify-between gap-3">
//             <div>
//               <h2 className="text-base font-semibold text-slate-900">
//                 Filter by order placed date
//               </h2>
//               <p className="text-xs text-slate-500">
//                 Applies to Orders, Revenue, Pending, Delivered, Paid, and Due.
//                 Leave all empty to show all-time totals.
//               </p>
//             </div>

//             <div className="flex flex-wrap items-center gap-2">
//               <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm">
//                 <span className="text-xs font-medium text-slate-500">Date</span>
//                 <input
//                   type="date"
//                   value={dateFilter}
//                   onChange={(e) => setDateFilter(e.target.value)}
//                   className="min-w-0 bg-transparent text-sm text-slate-900 outline-none"
//                 />
//                 {dateFilter ? (
//                   <button
//                     type="button"
//                     onClick={() => setDateFilter("")}
//                     className="rounded-full p-0.5 text-slate-400 hover:bg-slate-100"
//                     aria-label="Clear date"
//                   >
//                     <X className="h-3 w-3" />
//                   </button>
//                 ) : null}
//               </label>

//               <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm">
//                 <span className="text-xs font-medium text-slate-500">Month</span>
//                 <input
//                   type="month"
//                   value={monthFilter}
//                   onChange={(e) => setMonthFilter(e.target.value)}
//                   className="min-w-0 bg-transparent text-sm text-slate-900 outline-none"
//                 />
//                 {monthFilter ? (
//                   <button
//                     type="button"
//                     onClick={() => setMonthFilter("")}
//                     className="rounded-full p-0.5 text-slate-400 hover:bg-slate-100"
//                     aria-label="Clear month"
//                   >
//                     <X className="h-3 w-3" />
//                   </button>
//                 ) : null}
//               </label>

//               <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm">
//                 <span className="text-xs font-medium text-slate-500">Year</span>
//                 <select
//                   value={yearFilter}
//                   onChange={(e) => setYearFilter(e.target.value)}
//                   className="min-w-0 bg-transparent text-sm text-slate-900 outline-none"
//                 >
//                   <option value="">All years</option>
//                   {availableYears.map((y) => (
//                     <option key={y} value={String(y)}>
//                       {y}
//                     </option>
//                   ))}
//                 </select>
//               </label>

//               {hasFilter ? (
//                 <button
//                   type="button"
//                   onClick={clearFilters}
//                   className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
//                 >
//                   Clear
//                 </button>
//               ) : null}
//             </div>
//           </div>
//         </section>

//         {/* Stat cards */}
//         <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
//           {statCards.map((stat, index) => {
//             const Icon = stat.icon;
//             return (
//              <Link
//   key={index}
//   href={stat.href}
//   className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg"
// >
//   <div className="flex items-start justify-between gap-2">
//     <div className="min-w-0 flex-1">
//       <p className="text-xs font-medium text-slate-500">{stat.label}</p>
//       <p
//         className="mt-1.5 break-words text-lg font-semibold leading-tight text-slate-900"
//         title={loading ? "" : String(stat.value)}
//       >
//         {loading ? "..." : stat.value}
//       </p>
//     </div>
//     <div
//       className={`${stat.color} grid h-9 w-9 shrink-0 place-items-center rounded-xl shadow-md shadow-slate-200/30`}
//     >
//       <Icon className="h-4 w-4 text-white" />
//     </div>
//   </div>
// </Link>
//             );
//           })}
//         </div>

//         {/* Latest orders */}
//         <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 md:p-6">
//           <div className="mb-4 flex items-center justify-between">
//             <h2 className="text-xl font-bold text-gray-800">
//               {role === "customer" ? "My Recent Orders" : "Latest Orders"}
//             </h2>
//             <Link
//               href={
//                 role === "customer"
//                   ? "/dashboard/my-orders"
//                   : "/dashboard/orders"
//               }
//               className="text-sm font-medium text-teal-700 hover:text-teal-900"
//             >
//               View all
//             </Link>
//           </div>

//           {loading ? (
//             <p className="text-gray-600">Loading...</p>
//           ) : recentOrders.length === 0 ? (
//             <p className="text-gray-600">No orders found for this filter.</p>
//           ) : (
//             <div className="overflow-x-auto">
//               <table className="min-w-full divide-y divide-slate-200 text-sm">
//                 <thead>
//                   <tr className="text-left text-[10px] uppercase tracking-wider text-slate-500">
//                     <th className="px-2 py-2">Order #</th>
//                     {role !== "customer" ? (
//                       <th className="px-2 py-2">Customer</th>
//                     ) : null}
//                     <th className="px-2 py-2">Status</th>
//                     <th className="px-2 py-2">Payment</th>
//                     <th className="px-2 py-2">Total</th>
//                     {role !== "customer" ? (
//                       <>
//                         <th className="px-2 py-2">Paid</th>
//                         <th className="px-2 py-2">Due</th>
//                       </>
//                     ) : (
//                       <th className="px-2 py-2">Placed</th>
//                     )}
//                   </tr>
//                 </thead>
//                 <tbody className="divide-y divide-slate-100">
//                   {recentOrders.map((order) => {
//                     const due = Math.max(
//                       Number(order.total || 0) - Number(order.paidAmount || 0),
//                       0
//                     );
//                     return (
//                       <tr
//                         key={order._id || order.id}
//                         className="hover:bg-slate-50"
//                       >
//                         <td className="whitespace-nowrap px-2 py-2 font-medium text-slate-900">
//                           {order.orderNumber}
//                         </td>
//                         {role !== "customer" ? (
//                           <td className="max-w-[180px] truncate px-2 py-2 text-slate-700">
//                             {order.customerSnapshot?.name || "—"}
//                           </td>
//                         ) : null}
//                         <td className="px-2 py-2">
//                           <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
//                             {order.orderStatus}
//                           </span>
//                         </td>
//                         <td className="px-2 py-2 text-slate-700">
//                           {order.paymentStatus || "unpaid"}
//                         </td>
//                         <td className="px-2 py-2 font-semibold text-slate-900">
//                           {formatCurrency(order.total)}
//                         </td>
//                         {role !== "customer" ? (
//                           <>
//                             <td className="px-2 py-2 text-emerald-700">
//                               {formatCurrency(order.paidAmount)}
//                             </td>
//                             <td
//                               className={`px-2 py-2 ${
//                                 due > 0 ? "text-rose-700" : "text-slate-500"
//                               }`}
//                             >
//                               {formatCurrency(due)}
//                             </td>
//                           </>
//                         ) : (
//                           <td className="px-2 py-2 text-slate-600">
//                             {formatDateLabel(order.createdAt)}
//                           </td>
//                         )}
//                       </tr>
//                     );
//                   })}
//                 </tbody>
//               </table>
//             </div>
//           )}
//         </section>
//       </div>
//     </DashboardLayout>
//   );
// }



"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import DashboardLayout from "@/components/Dashboard/DashboardLayout";
import { useAuth } from "@/context/AuthContext";
import { normalizeRole } from "@/config/dashboardRoutes";
import { getAllUsers } from "@/services/userService";
import { getAllOrders, getMyOrders } from "@/services/orderService";
import {
  Package,
  Users,
  Wallet,
  TrendingUp,
  Clock,
  CheckCircle2,
  FileText,
  X,
} from "lucide-react";
import toast from "react-hot-toast";

const formatCurrency = (value) => `$${Number(value || 0).toFixed(2)}`;
const formatDateLabel = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? String(value)
    : d.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
};

const titleByRole = {
  admin: "Admin Dashboard",
  moderator: "Moderator Dashboard",
  customer: "Customer Dashboard",
};

/* ─── Date / Month / Year filter helper ─── */
const inRange = (createdAt, { date, month, year }) => {
  if (!date && !month && !year) return true;
  if (!createdAt) return false;
  const d = new Date(createdAt);
  if (Number.isNaN(d.getTime())) return false;
  const y = String(d.getFullYear());
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  if (date && `${y}-${m}-${day}` !== date) return false;
  if (month && `${y}-${m}` !== month) return false;
  if (year && y !== year) return false;
  return true;
};

export default function DashboardPage() {
  const { user, userProfile } = useAuth();
  const role = normalizeRole(userProfile?.role);

  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);

  /* Filter state — applies to ALL order-derived stats */
  const [dateFilter, setDateFilter] = useState("");
  const [monthFilter, setMonthFilter] = useState("");
  const [yearFilter, setYearFilter] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadDashboardData = async () => {
      if (!user) return;

      setLoading(true);
      try {
        if (role === "admin") {
          const [usersResult, ordersResult] = await Promise.all([
            getAllUsers({ limit: 500 }),
            getAllOrders({ limit: 1000 }),
          ]);
          if (cancelled) return;
          setUsers(usersResult.users || []);
          setOrders(ordersResult.orders || []);
        } else if (role === "moderator") {
          const ordersResult = await getAllOrders({ limit: 1000 });
          if (cancelled) return;
          setUsers([]);
          setOrders(ordersResult.orders || []);
        } else {
          const ordersResult = await getMyOrders();
          if (cancelled) return;
          setUsers([]);
          setOrders(ordersResult.orders || []);
        }
      } catch (error) {
        if (!cancelled) {
          toast.error(
            error?.response?.data?.error ||
              error.message ||
              "Failed to load dashboard overview"
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadDashboardData();
    return () => {
      cancelled = true;
    };
  }, [role, user]);

  /* Customer count (all-time, not order-derived) */
  const customerCount = useMemo(
    () => users.filter((u) => u.role === "customer").length,
    [users]
  );

  /* Filtered order set */
  const filteredOrders = useMemo(
    () =>
      orders.filter((o) =>
        inRange(o.createdAt, {
          date: dateFilter,
          month: monthFilter,
          year: yearFilter,
        })
      ),
    [orders, dateFilter, monthFilter, yearFilter]
  );

  /* All order-derived totals respect the filter */
  const orderTotals = useMemo(() => {
    const totalOrders = filteredOrders.length;
    const pending = filteredOrders.filter(
      (o) => o.orderStatus === "Pending"
    ).length;
    const delivered = filteredOrders.filter(
      (o) => o.orderStatus === "Delivered"
    ).length;

    const revenue = filteredOrders.reduce(
      (s, o) => s + Number(o.total || 0),
      0
    );
    const paid = filteredOrders.reduce(
      (s, o) => s + Number(o.paidAmount || 0),
      0
    );
    const due = filteredOrders.reduce(
      (s, o) =>
        s +
        Math.max(
          Number(o.total || 0) - Number(o.paidAmount || 0),
          0
        ),
      0
    );

    return { totalOrders, pending, delivered, revenue, paid, due };
  }, [filteredOrders]);

  const recentOrders = useMemo(
    () =>
      [...filteredOrders]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 5),
    [filteredOrders]
  );

  /* ─── Stat cards ─── */
  const statCards = useMemo(() => {
    if (role === "admin") {
      return [
        {
          icon: Users,
          label: "All Customers",
          value: String(customerCount),
          color: "bg-blue-500",
          href: "/dashboard/users",
        },
        {
          icon: Package,
          label: "Orders",
          value: String(orderTotals.totalOrders),
          color: "bg-indigo-500",
          href: "/dashboard/orders",
        },
        {
          icon: TrendingUp,
          label: "Revenue",
          value: formatCurrency(orderTotals.revenue),
          color: "bg-emerald-500",
          href: "/dashboard/orders",
        },
        {
          icon: Clock,
          label: "Pending",
          value: String(orderTotals.pending),
          color: "bg-amber-500",
          href: "/dashboard/orders",
        },
        {
          icon: CheckCircle2,
          label: "Delivered",
          value: String(orderTotals.delivered),
          color: "bg-teal-500",
          href: "/dashboard/orders",
        },
        {
          icon: Wallet,
          label: "Paid",
          value: formatCurrency(orderTotals.paid),
          color: "bg-cyan-500",
          href: "/dashboard/orders",
        },
        {
          icon: FileText,
          label: "Due",
          value: formatCurrency(orderTotals.due),
          color: "bg-rose-500",
          href: "/dashboard/orders",
        },
      ];
    }

    if (role === "moderator") {
      return [
        {
          icon: Package,
          label: "Orders",
          value: String(orderTotals.totalOrders),
          color: "bg-indigo-500",
          href: "/dashboard/orders",
        },
        {
          icon: Clock,
          label: "Pending",
          value: String(orderTotals.pending),
          color: "bg-amber-500",
          href: "/dashboard/orders",
        },
        {
          icon: CheckCircle2,
          label: "Delivered",
          value: String(orderTotals.delivered),
          color: "bg-teal-500",
          href: "/dashboard/orders",
        },
      ];
    }

    /* customer */
    return [
      {
        icon: Package,
        label: "My Orders",
        value: String(orderTotals.totalOrders),
        color: "bg-indigo-500",
        href: "/dashboard/my-orders",
      },
      {
        icon: Clock,
        label: "Pending",
        value: String(orderTotals.pending),
        color: "bg-amber-500",
        href: "/dashboard/my-orders",
      },
      {
        icon: CheckCircle2,
        label: "Delivered",
        value: String(orderTotals.delivered),
        color: "bg-teal-500",
        href: "/dashboard/my-orders",
      },
      {
        icon: Wallet,
        label: "Paid",
        value: formatCurrency(orderTotals.paid),
        color: "bg-cyan-500",
        href: "/dashboard/my-orders",
      },
      {
        icon: FileText,
        label: "Due",
        value: formatCurrency(orderTotals.due),
        color: "bg-rose-500",
        href: "/dashboard/my-orders",
      },
    ];
  }, [role, customerCount, orderTotals]);

  /* Filter helpers */
  const hasFilter = Boolean(dateFilter || monthFilter || yearFilter);
  const clearFilters = () => {
    setDateFilter("");
    setMonthFilter("");
    setYearFilter("");
  };

  const availableYears = useMemo(() => {
    const set = new Set();
    orders.forEach((o) => {
      if (!o.createdAt) return;
      const y = new Date(o.createdAt).getFullYear();
      if (Number.isFinite(y)) set.add(y);
    });
    return [...set].sort((a, b) => b - a);
  }, [orders]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Hero */}
        <section className="overflow-hidden rounded-2xl bg-gradient-to-r from-teal-600 via-cyan-600 to-blue-500 p-5 shadow-2xl shadow-teal-500/20 text-white sm:rounded-[2rem] sm:p-8">
          <div className="grid gap-6 lg:grid-cols-[1.5fr_auto] lg:items-center">
            <div className="max-w-2xl">
              <p className="text-[10px] uppercase tracking-[0.25em] text-teal-100/90 sm:text-sm sm:tracking-[0.35em]">
                Dashboard overview
              </p>
              <h1 className="mt-2 text-2xl font-semibold leading-tight sm:mt-4 sm:text-4xl">
                {titleByRole[role] || "Dashboard"}
              </h1>
              <p className="mt-2 text-xs text-cyan-100/90 sm:mt-3 sm:text-sm">
                A snapshot of orders, payments, and customers at a glance.
              </p>
            </div>
          </div>
        </section>

        {/* Date / Month / Year filter */}
        <section className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="w-full sm:w-auto">
              <h2 className="text-sm font-semibold text-slate-900 sm:text-base">
                Filter by order placed date
              </h2>
              <p className="text-[11px] text-slate-500 sm:text-xs">
                Applies to Orders, Revenue, Pending, Delivered, Paid, and Due.
                Leave all empty to show all-time totals.
              </p>
            </div>

            {/* Filters: 2 per line on mobile */}
            <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
              <label className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs sm:gap-2 sm:px-3 sm:py-2 sm:text-sm">
                <span className="text-[10px] font-medium text-slate-500 sm:text-xs">
                  Date
                </span>
                <input
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="min-w-0 flex-1 bg-transparent text-xs text-slate-900 outline-none sm:text-sm"
                />
                {dateFilter ? (
                  <button
                    type="button"
                    onClick={() => setDateFilter("")}
                    className="rounded-full p-0.5 text-slate-400 hover:bg-slate-100"
                    aria-label="Clear date"
                  >
                    <X className="h-3 w-3" />
                  </button>
                ) : null}
              </label>

              <label className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs sm:gap-2 sm:px-3 sm:py-2 sm:text-sm">
                <span className="text-[10px] font-medium text-slate-500 sm:text-xs">
                  Month
                </span>
                <input
                  type="month"
                  value={monthFilter}
                  onChange={(e) => setMonthFilter(e.target.value)}
                  className="min-w-0 flex-1 bg-transparent text-xs text-slate-900 outline-none sm:text-sm"
                />
                {monthFilter ? (
                  <button
                    type="button"
                    onClick={() => setMonthFilter("")}
                    className="rounded-full p-0.5 text-slate-400 hover:bg-slate-100"
                    aria-label="Clear month"
                  >
                    <X className="h-3 w-3" />
                  </button>
                ) : null}
              </label>

              <label className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs sm:gap-2 sm:px-3 sm:py-2 sm:text-sm">
                <span className="text-[10px] font-medium text-slate-500 sm:text-xs">
                  Year
                </span>
                <select
                  value={yearFilter}
                  onChange={(e) => setYearFilter(e.target.value)}
                  className="min-w-0 flex-1 bg-transparent text-xs text-slate-900 outline-none sm:text-sm"
                >
                  <option value="">All years</option>
                  {availableYears.map((y) => (
                    <option key={y} value={String(y)}>
                      {y}
                    </option>
                  ))}
                </select>
              </label>

              {hasFilter ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:px-3 sm:py-2 sm:text-sm"
                >
                  Clear
                </button>
              ) : null}
            </div>
          </div>
        </section>

        {/* Stat cards — 2 per line on mobile, 4 on large */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {statCards.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <Link
                key={index}
                href={stat.href}
                className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg sm:rounded-3xl sm:p-4"
              >
                <div className="flex items-start justify-between gap-1.5 sm:gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-medium text-slate-500 sm:text-xs">
                      {stat.label}
                    </p>
                    <p
                      className="mt-1 break-words text-sm font-semibold leading-tight text-slate-900 sm:mt-1.5 sm:text-lg"
                      title={loading ? "" : String(stat.value)}
                    >
                      {loading ? "..." : stat.value}
                    </p>
                  </div>
                  <div
                    className={`${stat.color} grid h-7 w-7 shrink-0 place-items-center rounded-lg shadow-md shadow-slate-200/30 sm:h-9 sm:w-9 sm:rounded-xl`}
                  >
                    <Icon className="h-3.5 w-3.5 text-white sm:h-4 sm:w-4" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        {/* Latest orders */}
        <section className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200 sm:p-4 md:p-6">
          <div className="mb-3 flex items-center justify-between sm:mb-4">
            <h2 className="text-base font-bold text-gray-800 sm:text-xl">
              {role === "customer" ? "My Recent Orders" : "Latest Orders"}
            </h2>
            <Link
              href={
                role === "customer"
                  ? "/dashboard/my-orders"
                  : "/dashboard/orders"
              }
              className="text-xs font-medium text-teal-700 hover:text-teal-900 sm:text-sm"
            >
              View all
            </Link>
          </div>

          {loading ? (
            <p className="text-sm text-gray-600 sm:text-base">Loading...</p>
          ) : recentOrders.length === 0 ? (
            <p className="text-sm text-gray-600 sm:text-base">
              No orders found for this filter.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-[11px] sm:text-sm">
                <thead>
                  <tr className="text-left text-[9px] uppercase tracking-wider text-slate-500 sm:text-[10px]">
                    <th className="px-1 py-1.5 sm:px-2 sm:py-2">Order #</th>
                    {role !== "customer" ? (
                      <th className="px-1 py-1.5 sm:px-2 sm:py-2">Customer</th>
                    ) : null}
                    <th className="px-1 py-1.5 sm:px-2 sm:py-2">Status</th>
                    <th className="px-1 py-1.5 sm:px-2 sm:py-2">Payment</th>
                    <th className="px-1 py-1.5 sm:px-2 sm:py-2">Total</th>
                    {role !== "customer" ? (
                      <>
                        <th className="px-1 py-1.5 sm:px-2 sm:py-2">Paid</th>
                        <th className="px-1 py-1.5 sm:px-2 sm:py-2">Due</th>
                      </>
                    ) : (
                      <th className="px-1 py-1.5 sm:px-2 sm:py-2">Placed</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentOrders.map((order) => {
                    const due = Math.max(
                      Number(order.total || 0) - Number(order.paidAmount || 0),
                      0
                    );
                    return (
                      <tr
                        key={order._id || order.id}
                        className="hover:bg-slate-50"
                      >
                        <td className="whitespace-nowrap px-1 py-1.5 font-medium text-slate-900 sm:px-2 sm:py-2">
                          {order.orderNumber}
                        </td>
                        {role !== "customer" ? (
                          <td className="max-w-[120px] truncate px-1 py-1.5 text-slate-700 sm:max-w-[180px] sm:px-2 sm:py-2">
                            {order.customerSnapshot?.name || "—"}
                          </td>
                        ) : null}
                        <td className="px-1 py-1.5 sm:px-2 sm:py-2">
                          <span className="whitespace-nowrap rounded-full bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold text-slate-700 sm:px-2 sm:text-[11px]">
                            {order.orderStatus}
                          </span>
                        </td>
                        <td className="px-1 py-1.5 text-slate-700 sm:px-2 sm:py-2">
                          {order.paymentStatus || "unpaid"}
                        </td>
                        <td className="px-1 py-1.5 font-semibold text-slate-900 sm:px-2 sm:py-2">
                          {formatCurrency(order.total)}
                        </td>
                        {role !== "customer" ? (
                          <>
                            <td className="px-1 py-1.5 text-emerald-700 sm:px-2 sm:py-2">
                              {formatCurrency(order.paidAmount)}
                            </td>
                            <td
                              className={`px-1 py-1.5 sm:px-2 sm:py-2 ${
                                due > 0 ? "text-rose-700" : "text-slate-500"
                              }`}
                            >
                              {formatCurrency(due)}
                            </td>
                          </>
                        ) : (
                          <td className="whitespace-nowrap px-1 py-1.5 text-slate-600 sm:px-2 sm:py-2">
                            {formatDateLabel(order.createdAt)}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}