// "use client";

// import { useEffect, useMemo, useRef, useState } from "react";
// import Link from "next/link";
// import { useRouter, useSearchParams } from "next/navigation";
// import DashboardLayout from "@/components/Dashboard/DashboardLayout";
// import DashboardPageHeader from "@/components/Dashboard/DashboardPageHeader";
// import { useAuth } from "@/context/AuthContext";
// import { normalizeRole } from "@/config/dashboardRoutes";
// import { deleteProduct, fetchProducts } from "@/services/catalogService";
// import { ImagePlus, Loader2, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
// import toast from "react-hot-toast";

// const VEHICLE_CATEGORY_NAME = "Vehicle Parts and Accessories";
// const PAGE_SIZE = 20;

// const useDebouncedValue = (value, delay = 300) => {
//   const [debounced, setDebounced] = useState(value);

//   useEffect(() => {
//     const timer = setTimeout(() => setDebounced(value), delay);
//     return () => clearTimeout(timer);
//   }, [value, delay]);

//   return debounced;
// };

// export default function ProductsPage() {
//   const router = useRouter();
//   const searchParams = useSearchParams();
//   const { userProfile } = useAuth();
//   const role = normalizeRole(userProfile?.role);
//   const isStaff = useMemo(() => ["admin", "moderator"].includes(role), [role]);
//   const isAdmin = useMemo(() => role === "admin", [role]);

//   const [products, setProducts] = useState([]);
//   const [selectedProductIds, setSelectedProductIds] = useState([]);
//   const [search, setSearch] = useState("");
//   const [filterCategory, setFilterCategory] = useState("all");
//   const [filterSubcategory, setFilterSubcategory] = useState("all");
//   const [filterPattern, setFilterPattern] = useState("all");
//   const [filterBrand, setFilterBrand] = useState("all");
//   const [sortBy, setSortBy] = useState("newest");
//   const [page, setPage] = useState(1);
//   const [pagination, setPagination] = useState({ page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1, hasNextPage: false, hasPrevPage: false });
//   const [filterOptions, setFilterOptions] = useState({ categories: [], subcategories: [], categoryMap: {}, brands: [], patterns: [] });
//   const [loading, setLoading] = useState(true);

//   const didHydrateFromUrl = useRef(false);
//   const skipNextPageReset = useRef(false);
//   const requestIdRef = useRef(0);
//   const [isHydrated, setIsHydrated] = useState(false);
//   const searchDebounced = useDebouncedValue(search, 300);

//   const isVehicleCategorySelected = filterCategory === VEHICLE_CATEGORY_NAME;
//   const selectedIdsSet = useMemo(
//     () => new Set((selectedProductIds || []).map((id) => String(id))),
//     [selectedProductIds]
//   );
//   const allVisibleProductIds = useMemo(
//     () => (products || []).map((product) => String(product.id)),
//     [products]
//   );
//   const selectedCount = selectedProductIds.length;
//   const allVisibleSelected =
//     allVisibleProductIds.length > 0 && allVisibleProductIds.every((id) => selectedIdsSet.has(id));

//   const handleToggleSelect = (productId) => {
//     const id = String(productId);
//     setSelectedProductIds((previous) => {
//       if (previous.includes(id)) {
//         return previous.filter((item) => item !== id);
//       }
//       return [...previous, id];
//     });
//   };

//   const handleSelectAllToggle = (checked) => {
//     if (checked) {
//       setSelectedProductIds(allVisibleProductIds);
//     } else {
//       setSelectedProductIds([]);
//     }
//   };

//   const handleDeleteSelected = async () => {
//     if (!selectedCount) {
//       toast.error("Select products to delete");
//       return;
//     }

//     if (!confirm(`Delete ${selectedCount} selected product(s)?`)) return;

//     setLoading(true);
//     try {
//       for (const productId of selectedProductIds) {
//         await deleteProduct(productId);
//       }
//       toast.success(`${selectedCount} products deleted`);
//       setSelectedProductIds([]);
//       await loadData(page);
//     } catch (error) {
//       console.error("Failed to delete selected products", error);
//       toast.error("Failed to delete selected products");
//       await loadData(page);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const buildReturnUrl = () => {
//     const params = new URLSearchParams();

//     if (page > 1) params.set("page", String(page));
//     if (search) params.set("search", search);
//     if (filterCategory !== "all") params.set("category", filterCategory);
//     if (filterSubcategory !== "all") params.set("subcategory", filterSubcategory);
//     if (filterPattern !== "all") params.set("pattern", filterPattern);
//     if (filterBrand !== "all") params.set("brand", filterBrand);
//     if (sortBy !== "newest") params.set("sort", sortBy);

//     const query = params.toString();
//     return query ? `/dashboard/products?${query}` : "/dashboard/products";
//   };

//   const buildEditUrl = (routeId) => {
//     const returnUrl = buildReturnUrl();
//     return `/dashboard/products/edit?productId=${encodeURIComponent(routeId)}&returnUrl=${encodeURIComponent(returnUrl)}`;
//   };

//   useEffect(() => {
//     if (didHydrateFromUrl.current) return;

//     const urlPage = searchParams.get("page");
//     const urlSearch = searchParams.get("search");
//     const urlCategory = searchParams.get("category");
//     const urlSubcategory = searchParams.get("subcategory");
//     const urlPattern = searchParams.get("pattern");
//     const urlBrand = searchParams.get("brand");
//     const urlSort = searchParams.get("sort");

//     const hasAnyParams = Boolean(urlPage || urlSearch || urlCategory || urlSubcategory || urlPattern || urlBrand || urlSort);

//     if (hasAnyParams) {
//       skipNextPageReset.current = true;
//     }

//     if (urlPage) setPage(Number(urlPage) || 1);
//     if (urlSearch) setSearch(urlSearch);
//     if (urlCategory) setFilterCategory(urlCategory);
//     if (urlSubcategory) setFilterSubcategory(urlSubcategory);
//     if (urlPattern) setFilterPattern(urlPattern);
//     if (urlBrand) setFilterBrand(urlBrand);
//     if (urlSort) setSortBy(urlSort);

//     didHydrateFromUrl.current = true;
//     setIsHydrated(true);
//   }, [searchParams]);

//   useEffect(() => {
//     if (!didHydrateFromUrl.current) return;
//     if (skipNextPageReset.current) {
//       skipNextPageReset.current = false;
//       return;
//     }
//     setPage(1);
//   }, [searchDebounced, filterCategory, filterSubcategory, filterPattern, filterBrand, sortBy]);

//   const loadData = async (targetPage = page) => {
//     const requestId = ++requestIdRef.current;
//     setLoading(true);

//     const result = await fetchProducts({
//       page: targetPage,
//       limit: PAGE_SIZE,
//       sort: sortBy,
//       search: searchDebounced,
//       category: filterCategory === "all" ? "" : filterCategory,
//       subcategory: filterSubcategory === "all" ? "" : filterSubcategory,
//       pattern: isVehicleCategorySelected && filterPattern !== "all" ? filterPattern : "",
//       brand: filterBrand === "all" ? "" : filterBrand,
//     });

//     if (requestId !== requestIdRef.current) return;

//     if (result.success) {
//       setProducts(result.products || []);
//       setPagination(result.pagination || { page: targetPage, limit: PAGE_SIZE, total: 0, totalPages: 1, hasNextPage: false, hasPrevPage: false });
//       setFilterOptions(result.filters || { categories: [], subcategories: [], categoryMap: {}, brands: [], patterns: [] });
//       setSelectedProductIds((current) => current.filter((id) => (result.products || []).some((product) => String(product.id) === String(id))));
//     } else {
//       toast.error(result.message || "Failed to load products");
//     }

//     setLoading(false);
//   };

//   useEffect(() => {
//     if (!isStaff || !isHydrated) return;
//     loadData(page);
//   }, [isStaff, isHydrated, page, searchDebounced, filterCategory, filterSubcategory, filterPattern, filterBrand, sortBy]);

//   useEffect(() => {
//     if (!isVehicleCategorySelected && filterPattern !== "all") {
//       setFilterPattern("all");
//     }
//   }, [isVehicleCategorySelected, filterPattern]);

//   const categoryOptions = useMemo(() => ["all", ...(filterOptions.categories || [])], [filterOptions.categories]);
  
//   // Filter subcategories based on selected category
//   const subcategoryOptions = useMemo(() => {
//     if (filterCategory === "all") {
//       return ["all"]; // No subcategories when no category is selected
//     }
//     const categoryMap = filterOptions.categoryMap || {};
//     const subcats = categoryMap[filterCategory] || [];
//     return ["all", ...subcats];
//   }, [filterCategory, filterOptions.categoryMap]);
  
//   const brandOptions = useMemo(() => ["all", ...(filterOptions.brands || [])], [filterOptions.brands]);
//   const patternOptions = useMemo(() => ["all", ...(filterOptions.patterns || [])], [filterOptions.patterns]);

//   const handleDelete = async (productId) => {
//     const target = products.find((item) => String(item.id) === String(productId));
//     if (!target) {
//       toast.error("Select a product to delete");
//       return;
//     }

//     if (!confirm(`Delete ${target.name}?`)) return;

//     const result = await deleteProduct(target.id);
//     if (!result.success) {
//       toast.error(result.message || "Failed to delete product");
//       return;
//     }

//     setSelectedProductIds((current) => current.filter((id) => String(id) !== String(productId)));
//     toast.success("Product deleted");
//     await loadData(page);
//   };

//   const visibleColSpan = isVehicleCategorySelected ? 7 : 6;

//   if (!isStaff) {
//     return (
//       <DashboardLayout>
//         <div className="bg-white p-6 rounded-lg shadow-md">
//           <h1 className="text-2xl font-bold text-gray-800">Access denied</h1>
//           <p className="text-gray-700 mt-2">Staff access is required to manage products.</p>
//         </div>
//       </DashboardLayout>
//     );
//   }

//   return (
//     <DashboardLayout>
//       <div className="space-y-6 [&_input]:bg-white [&_input]:text-gray-900 [&_input]:placeholder:text-gray-400 [&_input]:border-gray-200 [&_select]:bg-white [&_select]:text-gray-900 [&_select]:border-gray-200">
//         <DashboardPageHeader
//           title="Products"
//           subtitle="Search, filter, and manage products with responsive controls and mobile-friendly cards."
//           action={
//             <div className="grid w-full grid-cols-1 gap-3 sm:auto-cols-auto sm:grid-flow-col sm:grid-cols-none">
//               <button
//                 onClick={() => {
//                   router.push(`/dashboard/products/create?returnUrl=${encodeURIComponent(buildReturnUrl())}`);
//                 }}
//                 className="inline-flex w-full justify-center items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 bg-white text-gray-700 hover:bg-gray-50 sm:w-auto"
//               >
//                 <Plus className="w-4 h-4" /> Add New Product
//               </button>
//               <button
//                 onClick={() => loadData(page)}
//                 className="inline-flex w-full justify-center items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 bg-white text-gray-700 hover:bg-gray-50 sm:w-auto"
//               >
//                 <RefreshCw className="w-4 h-4" /> Refresh
//               </button>
//               {isAdmin ? (
//                 <button
//                   type="button"
//                   onClick={handleDeleteSelected}
//                   disabled={selectedCount === 0 || loading}
//                   className="inline-flex w-full justify-center items-center gap-2 rounded-lg border border-red-300 px-4 py-2 bg-red-50 text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
//                 >
//                   <Trash2 className="w-4 h-4" /> Delete Selected
//                 </button>
//               ) : null}
//             </div>
//           }
//         />

//         <section className="space-y-4 rounded-2xl bg-white p-4 shadow-sm border border-gray-100">
//           <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
//             <input
//               value={search}
//               onChange={(event) => setSearch(event.target.value)}
//               placeholder="Search products"
//               className="min-w-0 w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-teal-500"
//             />
//             <select
//               value={filterCategory}
//               onChange={(event) => {
//                 setFilterCategory(event.target.value);
//                 setFilterSubcategory("all");
//                 setFilterPattern("all");
//               }}
//               className="min-w-0 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-teal-500"
//             >
//               {categoryOptions.map((value) => (
//                 <option key={value} value={value}>{value === "all" ? "All categories" : value}</option>
//               ))}
//             </select>
//             <select 
//               value={filterSubcategory} 
//               onChange={(event) => setFilterSubcategory(event.target.value)} 
//               disabled={filterCategory === "all"}
//               className={`min-w-0 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-teal-500 ${filterCategory === "all" ? "opacity-50 cursor-not-allowed" : ""}`}
//             >
//               {subcategoryOptions.map((value) => (
//                 <option key={value} value={value}>{value === "all" ? "All subcategories" : value}</option>
//               ))}
//             </select>
//             {isVehicleCategorySelected ? (
//               <select value={filterPattern} onChange={(event) => setFilterPattern(event.target.value)} className="min-w-0 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-teal-500">
//                 {patternOptions.map((value) => (
//                   <option key={value} value={value}>{value === "all" ? "All patterns" : value}</option>
//                 ))}
//               </select>
//             ) : null}
//             <select value={filterBrand} onChange={(event) => setFilterBrand(event.target.value)} className="min-w-0 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-teal-500">
//               {brandOptions.map((value) => (
//                 <option key={value} value={value}>{value === "all" ? "All brands" : value}</option>
//               ))}
//             </select>

//             <select value={sortBy} onChange={(event) => setSortBy(event.target.value)} className="min-w-0 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-teal-500">
//               <option value="newest">Sort: Newest</option>
//               <option value="name-asc">Sort: Name A-Z</option>
//               <option value="name-desc">Sort: Name Z-A</option>
//               <option value="brand-asc">Sort: Brand A-Z</option>
//               <option value="brand-desc">Sort: Brand Z-A</option>
//             </select>
//           </div>

//           <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between -mt-5 -mb-5">
//             <div className="text-sm text-gray-700">
//               Total: <strong>{pagination.total || 0}</strong>
//               {selectedCount ? (
//                 <span className="ml-3 rounded-full bg-teal-100 px-2.5 py-1 text-xs font-medium text-teal-700">
//                   {selectedCount} selected
//                 </span>
//               ) : null}
//             </div>
//             <div className="text-sm text-gray-700">20 products per page</div>
//           </div>

//           <div className="grid gap-4 sm:hidden">
//             {products.length === 0 ? (
//               <div className="rounded-2xl border border-gray-200 p-4 bg-white text-center text-gray-700">No products found.</div>
//             ) : loading ? (
//               <div className="rounded-2xl border border-gray-200 p-4 bg-white text-center text-teal-600"><Loader2 className="mx-auto h-5 w-5 animate-spin" /></div>
//             ) : (
//               products.map((product) => {
//                 const routeId = product.sourceId || product.id;
//                 const productSelected = selectedIdsSet.has(String(product.id));
//                 return (
//                   <div key={product.id} className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
//                     <div className="flex items-start gap-3">
//                       <label className="inline-flex h-6 w-6 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-700">
//                         <input
//                           type="checkbox"
//                           checked={productSelected}
//                           onChange={() => handleToggleSelect(product.id)}
//                           className="h-4 w-4 rounded border-gray-300 text-teal-600 focus:ring-teal-500"
//                         />
//                       </label>
//                       <div className="h-14 w-14 overflow-hidden rounded-lg bg-gray-100 flex-shrink-0">
//                         {product.image?.url ? <img src={product.image.url} alt={product.name} className="h-full w-full object-cover" /> : <div className="flex h-full w-full items-center justify-center text-gray-600"><ImagePlus className="w-5 h-5" /></div>}
//                       </div>
//                       <div className="min-w-0 flex-1">
//                         <div className="truncate font-semibold text-gray-900">{product.name}</div>
//                         <div className="truncate text-xs text-gray-500">{product.slug}</div>
//                         <div className="mt-2 text-sm text-gray-700">{product.categoryName} / {product.subcategoryName}</div>
//                         <div className="mt-1 text-sm text-gray-700">Brand: {product.brand || "-"}</div>
//                         {isVehicleCategorySelected ? <div className="mt-1 text-sm text-gray-700">Pattern: {product.pattern || "-"}</div> : null}
//                       </div>
//                     </div>
//                     <div className="mt-4 flex flex-col gap-2">
//                       <div className="flex items-center justify-between text-sm text-gray-900">
//                         <span>Price</span>
//                         <span className="font-semibold">{product.offerPrice || product.price || "-"}</span>
//                       </div>
//                       <div className="flex flex-wrap gap-2">
//                         <Link
//                           href={buildEditUrl(routeId)}
//                           className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-xs text-gray-700 hover:bg-gray-50"
//                         >
//                           <Pencil className="w-3.5 h-3.5" /> Edit
//                         </Link>
//                         {isAdmin ? (
//                           <button
//                             onClick={() => handleDelete(product.id)}
//                             className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-xs text-red-700 hover:bg-red-50"
//                           >
//                             <Trash2 className="w-3.5 h-3.5" /> Delete
//                           </button>
//                         ) : null}
//                       </div>
//                     </div>
//                   </div>
//                 );
//               })
//             )}
//           </div>

//           <div className="max-h-[58vh] overflow-auto rounded-xl border border-gray-200 hidden sm:block">
//             <table className="w-full text-sm">
//               <thead className="bg-gray-50 text-gray-700">
//                 <tr>
//                   <th className="px-4 py-3 text-left">
//                     <label className="inline-flex items-center gap-2">
//                       <input
//                         type="checkbox"
//                         checked={allVisibleSelected}
//                         onChange={(event) => handleSelectAllToggle(event.target.checked)}
//                         className="h-4 w-4 rounded border-gray-300 text-teal-600 focus:ring-teal-500"
//                       />
//                       <span className="text-xs font-medium">All</span>
//                     </label>
//                   </th>
//                   <th className="px-4 py-3 text-left">Product</th>
//                   <th className="px-4 py-3 text-left hidden lg:table-cell">Category</th>
//                   <th className="px-4 py-3 text-left hidden lg:table-cell">Brand</th>
//                   <th className="px-4 py-3 text-left">Price</th>
//                   {isVehicleCategorySelected ? <th className="px-4 py-3 text-left hidden xl:table-cell">Pattern</th> : null}
//                   <th className="px-4 py-3 text-right">Actions</th>
//                 </tr>
//               </thead>
//               <tbody>
//                 {loading ? (
//                   <tr><td className="px-4 py-10 text-center text-teal-600" colSpan={visibleColSpan}><Loader2 className="mx-auto h-5 w-5 animate-spin" /></td></tr>
//                 ) : products.length === 0 ? (
//                   <tr><td className="px-4 py-8 text-center text-gray-700" colSpan={visibleColSpan}>No products found.</td></tr>
//                 ) : (
//                   products.map((product) => {
//                     const active = selectedIdsSet.has(String(product.id));
//                     return (
//                       <tr key={product.id} className={active ? "bg-teal-50" : "bg-white"}>
//                         <td className="px-4 py-3">
//                           <label className="inline-flex items-center">
//                             <input
//                               type="checkbox"
//                               checked={selectedIdsSet.has(String(product.id))}
//                               onChange={() => handleToggleSelect(product.id)}
//                               className="h-4 w-4 rounded border-gray-300 text-teal-600 focus:ring-teal-500"
//                             />
//                           </label>
//                         </td>
//                         <td className="px-4 py-3">
//                           <div className="flex items-center gap-3">
//                             <div className="h-10 w-10 overflow-hidden rounded-lg bg-gray-100 flex-shrink-0">
//                               {product.image?.url ? <img src={product.image.url} alt={product.name} className="h-full w-full object-cover" /> : <div className="flex h-full w-full items-center justify-center text-gray-600"><ImagePlus className="w-4 h-4" /></div>}
//                             </div>
//                             <div className="min-w-0">
//                               <div className="truncate font-semibold text-gray-900">{product.name}</div>
//                               <div className="truncate text-xs text-gray-700">{product.slug}</div>
//                             </div>
//                           </div>
//                         </td>
//                         <td className="px-4 py-3 text-gray-700 hidden lg:table-cell">{product.categoryName} / {product.subcategoryName}</td>
//                         <td className="px-4 py-3 text-gray-700 hidden lg:table-cell">{product.brand || "-"}</td>
//                         <td className="px-4 py-3 text-gray-900 font-semibold">{product.offerPrice || product.price || "-"}</td>
//                         {isVehicleCategorySelected ? <td className="px-4 py-3 text-gray-700 hidden xl:table-cell">{product.pattern || "-"}</td> : null}
//                         <td className="px-4 py-3">
//                           <div className="flex items-center justify-end gap-2">
//                             <Link
//                               href={buildEditUrl(product.sourceId || product.id)}
//                               className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50"
//                             >
//                               <Pencil className="w-3.5 h-3.5" /> Edit
//                             </Link>
//                             {isAdmin ? (
//                               <button onClick={() => handleDelete(product.id)} className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs text-red-700 hover:bg-red-50">
//                                 <Trash2 className="w-3.5 h-3.5" /> Delete
//                               </button>
//                             ) : null}
//                           </div>
//                         </td>
//                       </tr>
//                     );
//                   })
//                 )}
//               </tbody>
//             </table>
//           </div>

//           <div className="flex items-center justify-between rounded-xl border border-gray-200 px-4 py-3">
//             <div className="text-sm text-gray-700">
//               Page <strong>{pagination.page || 1}</strong> of <strong>{pagination.totalPages || 1}</strong>
//             </div>
//             <div className="flex items-center gap-2">
//               <button
//                 type="button"
//                 disabled={!pagination.hasPrevPage || loading}
//                 onClick={() => setPage((current) => Math.max(1, current - 1))}
//                 className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
//               >
//                 Previous
//               </button>
//               <button
//                 type="button"
//                 disabled={!pagination.hasNextPage || loading}
//                 onClick={() => setPage((current) => current + 1)}
//                 className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
//               >
//                 Next
//               </button>
//             </div>
//           </div>
//         </section>
//       </div>
//     </DashboardLayout>
//   );
// }




"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import DashboardLayout from "@/components/Dashboard/DashboardLayout";
import DashboardPageHeader from "@/components/Dashboard/DashboardPageHeader";
import { useAuth } from "@/context/AuthContext";
import { normalizeRole } from "@/config/dashboardRoutes";
import { deleteProduct, fetchProducts } from "@/services/catalogService";
import {
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import toast from "react-hot-toast";

const VEHICLE_CATEGORY_NAME = "Vehicle Parts and Accessories";
const PAGE_SIZE = 20;

const useDebouncedValue = (value, delay = 300) => {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
};

export default function ProductsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { userProfile } = useAuth();

  const role = normalizeRole(userProfile?.role);
  const isStaff = useMemo(
    () => ["admin", "moderator"].includes(role),
    [role]
  );
  const isAdmin = useMemo(() => role === "admin", [role]);

  const [products, setProducts] = useState([]);
  const [selectedProductIds, setSelectedProductIds] = useState([]);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterSubcategory, setFilterSubcategory] = useState("all");
  const [filterPattern, setFilterPattern] = useState("all");
  const [filterBrand, setFilterBrand] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [page, setPage] = useState(1);

  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });

  const [filterOptions, setFilterOptions] = useState({
    categories: [],
    subcategories: [],
    categoryMap: {},
    brands: [],
    patterns: [],
  });

  const [loading, setLoading] = useState(true);

  const didHydrateFromUrl = useRef(false);
  const skipNextPageReset = useRef(false);
  const requestIdRef = useRef(0);

  const [isHydrated, setIsHydrated] = useState(false);
  const searchDebounced = useDebouncedValue(search, 300);

  const isVehicleCategorySelected =
    filterCategory === VEHICLE_CATEGORY_NAME;

  const selectedIdsSet = useMemo(
    () => new Set((selectedProductIds || []).map((id) => String(id))),
    [selectedProductIds]
  );

  const allVisibleProductIds = useMemo(
    () => (products || []).map((product) => String(product.id)),
    [products]
  );

  const selectedCount = selectedProductIds.length;

  const allVisibleSelected =
    allVisibleProductIds.length > 0 &&
    allVisibleProductIds.every((id) => selectedIdsSet.has(id));

  const handleToggleSelect = (productId) => {
    const id = String(productId);

    setSelectedProductIds((previous) => {
      if (previous.includes(id)) {
        return previous.filter((item) => item !== id);
      }

      return [...previous, id];
    });
  };

  const handleSelectAllToggle = (checked) => {
    if (checked) {
      setSelectedProductIds(allVisibleProductIds);
    } else {
      setSelectedProductIds([]);
    }
  };

  const buildReturnUrl = () => {
    const params = new URLSearchParams();

    if (page > 1) params.set("page", String(page));
    if (search) params.set("search", search);
    if (filterCategory !== "all") params.set("category", filterCategory);
    if (filterSubcategory !== "all") {
      params.set("subcategory", filterSubcategory);
    }
    if (filterPattern !== "all") params.set("pattern", filterPattern);
    if (filterBrand !== "all") params.set("brand", filterBrand);
    if (sortBy !== "newest") params.set("sort", sortBy);

    const query = params.toString();

    return query
      ? `/dashboard/products?${query}`
      : "/dashboard/products";
  };

  const buildEditUrl = (routeId) => {
    const returnUrl = buildReturnUrl();

    return `/dashboard/products/edit?productId=${encodeURIComponent(
      routeId
    )}&returnUrl=${encodeURIComponent(returnUrl)}`;
  };

  const loadData = async (targetPage = page) => {
    const requestId = ++requestIdRef.current;

    setLoading(true);

    try {
      const result = await fetchProducts({
        page: targetPage,
        limit: PAGE_SIZE,
        sort: sortBy,
        search: searchDebounced,
        category: filterCategory === "all" ? "" : filterCategory,
        subcategory:
          filterSubcategory === "all" ? "" : filterSubcategory,
        pattern:
          isVehicleCategorySelected && filterPattern !== "all"
            ? filterPattern
            : "",
        brand: filterBrand === "all" ? "" : filterBrand,
      });

      if (requestId !== requestIdRef.current) return;

      if (result.success) {
        setProducts(result.products || []);

        setPagination(
          result.pagination || {
            page: targetPage,
            limit: PAGE_SIZE,
            total: 0,
            totalPages: 1,
            hasNextPage: false,
            hasPrevPage: false,
          }
        );

        setFilterOptions(
          result.filters || {
            categories: [],
            subcategories: [],
            categoryMap: {},
            brands: [],
            patterns: [],
          }
        );

        setSelectedProductIds((current) =>
          current.filter((id) =>
            (result.products || []).some(
              (product) => String(product.id) === String(id)
            )
          )
        );
      } else {
        toast.error(result.message || "Failed to load products");
      }
    } catch (error) {
      console.error("Failed to load products", error);
      toast.error("Failed to load products");
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  };

  const handleDeleteSelected = async () => {
    if (!selectedCount) {
      toast.error("Select products to delete");
      return;
    }

    if (!confirm(`Delete ${selectedCount} selected product(s)?`)) return;

    setLoading(true);

    try {
      for (const productId of selectedProductIds) {
        await deleteProduct(productId);
      }

      toast.success(`${selectedCount} products deleted`);
      setSelectedProductIds([]);

      await loadData(page);
    } catch (error) {
      console.error("Failed to delete selected products", error);
      toast.error("Failed to delete selected products");
      await loadData(page);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (didHydrateFromUrl.current) return;

    const urlPage = searchParams.get("page");
    const urlSearch = searchParams.get("search");
    const urlCategory = searchParams.get("category");
    const urlSubcategory = searchParams.get("subcategory");
    const urlPattern = searchParams.get("pattern");
    const urlBrand = searchParams.get("brand");
    const urlSort = searchParams.get("sort");

    const hasAnyParams = Boolean(
      urlPage ||
      urlSearch ||
      urlCategory ||
      urlSubcategory ||
      urlPattern ||
      urlBrand ||
      urlSort
    );

    if (hasAnyParams) {
      skipNextPageReset.current = true;
    }

    if (urlPage) setPage(Number(urlPage) || 1);
    if (urlSearch) setSearch(urlSearch);
    if (urlCategory) setFilterCategory(urlCategory);
    if (urlSubcategory) setFilterSubcategory(urlSubcategory);
    if (urlPattern) setFilterPattern(urlPattern);
    if (urlBrand) setFilterBrand(urlBrand);
    if (urlSort) setSortBy(urlSort);

    didHydrateFromUrl.current = true;
    setIsHydrated(true);
  }, [searchParams]);

  useEffect(() => {
    if (!didHydrateFromUrl.current) return;

    if (skipNextPageReset.current) {
      skipNextPageReset.current = false;
      return;
    }

    setPage(1);
  }, [
    searchDebounced,
    filterCategory,
    filterSubcategory,
    filterPattern,
    filterBrand,
    sortBy,
  ]);

  useEffect(() => {
    if (!isStaff || !isHydrated) return;

    loadData(page);
  }, [
    isStaff,
    isHydrated,
    page,
    searchDebounced,
    filterCategory,
    filterSubcategory,
    filterPattern,
    filterBrand,
    sortBy,
  ]);

  useEffect(() => {
    if (!isVehicleCategorySelected && filterPattern !== "all") {
      setFilterPattern("all");
    }
  }, [isVehicleCategorySelected, filterPattern]);

  const categoryOptions = useMemo(
    () => ["all", ...(filterOptions.categories || [])],
    [filterOptions.categories]
  );

  const subcategoryOptions = useMemo(() => {
    if (filterCategory === "all") {
      return ["all"];
    }

    const categoryMap = filterOptions.categoryMap || {};
    const subcats = categoryMap[filterCategory] || [];

    return ["all", ...subcats];
  }, [filterCategory, filterOptions.categoryMap]);

  const brandOptions = useMemo(
    () => ["all", ...(filterOptions.brands || [])],
    [filterOptions.brands]
  );

  const patternOptions = useMemo(
    () => ["all", ...(filterOptions.patterns || [])],
    [filterOptions.patterns]
  );

  const handleDelete = async (productId) => {
    const target = products.find(
      (item) => String(item.id) === String(productId)
    );

    if (!target) {
      toast.error("Select a product to delete");
      return;
    }

    if (!confirm(`Delete ${target.name}?`)) return;

    const result = await deleteProduct(target.id);

    if (!result.success) {
      toast.error(result.message || "Failed to delete product");
      return;
    }

    setSelectedProductIds((current) =>
      current.filter((id) => String(id) !== String(productId))
    );

    toast.success("Product deleted");
    await loadData(page);
  };

  const visibleColSpan = isVehicleCategorySelected ? 7 : 6;

  if (!isStaff) {
    return (
      <DashboardLayout>
        <div className="rounded-lg bg-white p-6 shadow-md">
          <h1 className="text-2xl font-bold text-gray-800">
            Access denied
          </h1>
          <p className="mt-2 text-gray-700">
            Staff access is required to manage products.
          </p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="min-w-0 w-full space-y-4 overflow-x-hidden sm:space-y-6 [&_input]:bg-white [&_input]:text-gray-900 [&_input]:placeholder:text-gray-400 [&_input]:border-gray-200 [&_select]:bg-white [&_select]:text-gray-900 [&_select]:border-gray-200">

        {/* Header and actions */}
        <DashboardPageHeader
          title="Products"
          subtitle="Search, filter, and manage products with responsive controls and mobile-friendly cards."
          action={
            <div className="grid w-full grid-cols-3 gap-1.5 sm:flex sm:w-auto sm:gap-3">
              <button
                onClick={() => {
                  router.push(
                    `/dashboard/products/create?returnUrl=${encodeURIComponent(
                      buildReturnUrl()
                    )}`
                  );
                }}
                className="flex min-w-0 items-center justify-center gap-1 rounded-lg border border-gray-300 bg-white px-1.5 py-2 text-[10px] font-medium text-gray-700 hover:bg-gray-50 sm:gap-2 sm:px-4 sm:text-sm"
              >
                <Plus className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                <span className="truncate">Add Product</span>
              </button>

              <button
                onClick={() => loadData(page)}
                className="flex min-w-0 items-center justify-center gap-1 rounded-lg border border-gray-300 bg-white px-1.5 py-2 text-[10px] font-medium text-gray-700 hover:bg-gray-50 sm:gap-2 sm:px-4 sm:text-sm"
              >
                <RefreshCw className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                <span>Refresh</span>
              </button>

              {isAdmin ? (
                <button
                  type="button"
                  onClick={handleDeleteSelected}
                  disabled={selectedCount === 0 || loading}
                  className="flex min-w-0 items-center justify-center gap-1 rounded-lg border border-red-300 bg-red-50 px-1.5 py-2 text-[10px] font-medium text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60 sm:gap-2 sm:px-4 sm:text-sm"
                >
                  <Trash2 className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                  <span className="truncate">Delete Selected</span>
                </button>
              ) : null}
            </div>
          }
        />

        <section className="min-w-0 space-y-4 rounded-2xl border border-gray-100 bg-white p-3 shadow-sm sm:p-4">

          {/* Filters: 2 columns on mobile */}
         
{/* Filters */}
<div className="grid min-w-0 grid-cols-2 gap-2.5 sm:gap-3">

  {/* Search - Full width */}
  <input
    value={search}
    onChange={(event) => setSearch(event.target.value)}
    placeholder="Search products"
    className="col-span-2 min-w-0 w-full rounded-lg border border-gray-200 px-2.5 py-2.5 text-xs outline-none focus:border-teal-500 sm:rounded-xl sm:px-4 sm:py-3 sm:text-sm"
  />

  {/* Remaining filters */}
  <div className="col-span-2 grid min-w-0 grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">

    <select
      value={filterCategory}
      onChange={(event) => {
        setFilterCategory(event.target.value);
        setFilterSubcategory("all");
        setFilterPattern("all");
      }}
      className="min-w-0 w-full rounded-lg border border-gray-200 px-2 py-2.5 text-xs outline-none focus:border-teal-500 sm:rounded-xl sm:px-4 sm:py-3 sm:text-sm"
    >
      {categoryOptions.map((value) => (
        <option key={value} value={value}>
          {value === "all" ? "All categories" : value}
        </option>
      ))}
    </select>

    <select
      value={filterSubcategory}
      onChange={(event) => setFilterSubcategory(event.target.value)}
      disabled={filterCategory === "all"}
      className={`min-w-0 w-full rounded-lg border border-gray-200 px-2 py-2.5 text-xs outline-none focus:border-teal-500 sm:rounded-xl sm:px-4 sm:py-3 sm:text-sm ${
        filterCategory === "all"
          ? "cursor-not-allowed opacity-50"
          : ""
      }`}
    >
      {subcategoryOptions.map((value) => (
        <option key={value} value={value}>
          {value === "all" ? "All subcategories" : value}
        </option>
      ))}
    </select>

    {isVehicleCategorySelected && (
      <select
        value={filterPattern}
        onChange={(event) => setFilterPattern(event.target.value)}
        className="min-w-0 w-full rounded-lg border border-gray-200 px-2 py-2.5 text-xs outline-none focus:border-teal-500 sm:rounded-xl sm:px-4 sm:py-3 sm:text-sm"
      >
        {patternOptions.map((value) => (
          <option key={value} value={value}>
            {value === "all" ? "All patterns" : value}
          </option>
        ))}
      </select>
    )}

    <select
      value={filterBrand}
      onChange={(event) => setFilterBrand(event.target.value)}
      className="min-w-0 w-full rounded-lg border border-gray-200 px-2 py-2.5 text-xs outline-none focus:border-teal-500 sm:rounded-xl sm:px-4 sm:py-3 sm:text-sm"
    >
      {brandOptions.map((value) => (
        <option key={value} value={value}>
          {value === "all" ? "All brands" : value}
        </option>
      ))}
    </select>

    <select
      value={sortBy}
      onChange={(event) => setSortBy(event.target.value)}
      className="min-w-0 w-full rounded-lg border border-gray-200 px-2 py-2.5 text-xs outline-none focus:border-teal-500 sm:rounded-xl sm:px-4 sm:py-3 sm:text-sm"
    >
      <option value="newest">Sort: Newest</option>
      <option value="name-asc">Sort: Name A-Z</option>
      <option value="name-desc">Sort: Name Z-A</option>
      <option value="brand-asc">Sort: Brand A-Z</option>
      <option value="brand-desc">Sort: Brand Z-A</option>
    </select>

  </div>
</div>


          {/* Product count */}
          <div className="flex flex-col gap-2 border-b border-gray-100 pb-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2 text-xs text-gray-700 sm:text-sm">
              <span>
                Total: <strong>{pagination.total || 0}</strong>
              </span>

              {selectedCount > 0 ? (
                <span className="rounded-full bg-teal-100 px-2.5 py-1 text-[10px] font-medium text-teal-700 sm:text-xs">
                  {selectedCount} selected
                </span>
              ) : null}
            </div>

            <div className="text-[11px] text-gray-500 sm:text-sm">
              20 products per page
            </div>
          </div>

         
<div className="grid gap-3 sm:hidden">
  {loading && products.length === 0 ? (
    <div className="rounded-xl border border-gray-200 bg-white p-6 text-center text-teal-600">
      <Loader2 className="mx-auto h-5 w-5 animate-spin" />
    </div>
  ) : products.length === 0 ? (
    <div className="rounded-xl border border-gray-200 bg-white p-4 text-center text-sm text-gray-700">
      No products found.
    </div>
  ) : (
    products.map((product) => {
      const routeId = product.sourceId || product.id;
      const productSelected = selectedIdsSet.has(
        String(product.id)
      );

      return (
        <div
          key={product.id}
          className={`min-w-0 rounded-xl border p-3 shadow-sm ${
            productSelected
              ? "border-teal-300 bg-teal-50"
              : "border-gray-200 bg-white"
          }`}
        >
          {/* Product information */}
          <div className="flex min-w-0 items-start gap-2.5">
            <input
              type="checkbox"
              checked={productSelected}
              onChange={() => handleToggleSelect(product.id)}
              className="mt-1 h-4 w-4 shrink-0 rounded border-gray-300 text-teal-600 focus:ring-teal-500"
            />

            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gray-100">
              {product.image?.url ? (
                <img
                  src={product.image.url}
                  alt={product.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <ImagePlus className="h-5 w-5 text-gray-500" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="break-words text-sm font-semibold leading-5 text-gray-900">
                {product.name}
              </div>

              <div className="truncate text-[10px] text-gray-500">
                {product.slug}
              </div>

              <div className="mt-1 break-words text-[11px] text-gray-600">
                {product.categoryName} / {product.subcategoryName}
              </div>

              <div className="mt-1 text-[11px] text-gray-600">
                Brand: {product.brand || "-"}
              </div>

              {isVehicleCategorySelected ? (
                <div className="mt-1 text-[11px] text-gray-600">
                  Pattern: {product.pattern || "-"}
                </div>
              ) : null}
            </div>
          </div>

          {/* Price and actions in the same row */}
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-gray-100 pt-3">
            <div className="min-w-0">
              <div className="text-[10px] font-medium uppercase tracking-wide text-gray-500">
                Price
              </div>
              <div className="break-words text-sm font-bold text-gray-900">
                {product.offerPrice || product.price || "-"}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <Link
                href={buildEditUrl(routeId)}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-xs font-medium text-gray-700 transition hover:bg-gray-50"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </Link>

              {isAdmin ? (
                <button
                  onClick={() => handleDelete(product.id)}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-700 transition hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              ) : null}
            </div>
          </div>
        </div>
      );
    })
  )}
</div>


          {/* Responsive desktop/tablet table */}
          <div className="hidden w-full overflow-x-auto rounded-xl border border-gray-200 sm:block">
            <table className="w-full table-fixed border-collapse text-xs lg:text-sm">
              <thead className="bg-gray-50 text-gray-700">
                <tr>
                  <th className="w-[8%] px-2 py-3 text-left lg:w-[7%] lg:px-3">
                    <label className="inline-flex items-center gap-1">
                      <input
                        type="checkbox"
                        checked={allVisibleSelected}
                        onChange={(event) =>
                          handleSelectAllToggle(event.target.checked)
                        }
                        className="h-3.5 w-3.5 rounded border-gray-300 text-teal-600 focus:ring-teal-500"
                      />
                      <span className="text-[10px] font-medium lg:text-xs">
                        All
                      </span>
                    </label>
                  </th>

                  <th className="w-[34%] px-2 py-3 text-left lg:w-[29%] lg:px-3">
                    Product
                  </th>

                  <th className="hidden w-[18%] px-2 py-3 text-left lg:table-cell">
                    Category
                  </th>

                  <th className="hidden w-[12%] px-2 py-3 text-left lg:table-cell">
                    Brand
                  </th>

                  <th className="w-[16%] px-2 py-3 text-left lg:w-[13%] lg:px-3">
                    Price
                  </th>

                  {isVehicleCategorySelected ? (
                    <th className="hidden w-[12%] px-2 py-3 text-left xl:table-cell">
                      Pattern
                    </th>
                  ) : null}

                  <th className="w-[42%] px-2 py-3 text-right lg:w-[21%] lg:px-3">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td
                      className="px-2 py-10 text-center text-teal-600"
                      colSpan={visibleColSpan}
                    >
                      <Loader2 className="mx-auto h-5 w-5 animate-spin" />
                    </td>
                  </tr>
                ) : products.length === 0 ? (
                  <tr>
                    <td
                      className="px-2 py-8 text-center text-gray-700"
                      colSpan={visibleColSpan}
                    >
                      No products found.
                    </td>
                  </tr>
                ) : (
                  products.map((product) => {
                    const active = selectedIdsSet.has(
                      String(product.id)
                    );

                    return (
                      <tr
                        key={product.id}
                        className={
                          active ? "bg-teal-50" : "bg-white"
                        }
                      >
                        <td className="px-2 py-3 lg:px-3">
                          <input
                            type="checkbox"
                            checked={active}
                            onChange={() =>
                              handleToggleSelect(product.id)
                            }
                            className="h-3.5 w-3.5 rounded border-gray-300 text-teal-600 focus:ring-teal-500"
                          />
                        </td>

                        <td className="overflow-hidden px-2 py-3 lg:px-3">
                          <div className="flex min-w-0 items-center gap-2">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-md bg-gray-100 lg:h-10 lg:w-10">
                              {product.image?.url ? (
                                <img
                                  src={product.image.url}
                                  alt={product.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <ImagePlus className="h-4 w-4 text-gray-500" />
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="truncate font-semibold text-gray-900">
                                {product.name}
                              </div>

                              <div className="truncate text-[10px] text-gray-500 lg:text-xs">
                                {product.slug}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="hidden overflow-hidden px-2 py-3 text-gray-700 lg:table-cell">
                          <div className="truncate">
                            {product.categoryName}
                          </div>
                          <div className="truncate text-xs text-gray-500">
                            {product.subcategoryName}
                          </div>
                        </td>

                        <td className="hidden truncate px-2 py-3 text-gray-700 lg:table-cell">
                          {product.brand || "-"}
                        </td>

                        <td className="truncate px-2 py-3 font-semibold text-gray-900 lg:px-3">
                          {product.offerPrice || product.price || "-"}
                        </td>

                        {isVehicleCategorySelected ? (
                          <td className="hidden truncate px-2 py-3 text-gray-700 xl:table-cell">
                            {product.pattern || "-"}
                          </td>
                        ) : null}

                        <td className="px-1.5 py-3 lg:px-3">
                          <div className="flex flex-wrap items-center justify-end gap-1">
                            <Link
                              href={buildEditUrl(
                                product.sourceId || product.id
                              )}
                              className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-md border border-gray-300 px-1.5 py-1.5 text-[10px] text-gray-700 hover:bg-gray-50 sm:px-2 lg:px-3 lg:text-xs"
                            >
                              <Pencil className="h-3 w-3 shrink-0" />
                              Edit
                            </Link>

                            {isAdmin ? (
                              <button
                                onClick={() =>
                                  handleDelete(product.id)
                                }
                                className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-md border border-red-200 px-1.5 py-1.5 text-[10px] text-red-700 hover:bg-red-50 sm:px-2 lg:px-3 lg:text-xs"
                              >
                                <Trash2 className="h-3 w-3 shrink-0" />
                                Delete
                              </button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex min-w-0 items-center justify-between gap-2 rounded-xl border border-gray-200 px-2.5 py-3 sm:px-4">
            <div className="min-w-0 text-[11px] text-gray-700 sm:text-sm">
              Page <strong>{pagination.page || 1}</strong> of{" "}
              <strong>{pagination.totalPages || 1}</strong>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                disabled={!pagination.hasPrevPage || loading}
                onClick={() =>
                  setPage((current) => Math.max(1, current - 1))
                }
                className="rounded-lg border border-gray-300 px-2.5 py-1.5 text-[11px] text-gray-700 hover:bg-gray-50 disabled:opacity-50 sm:px-3 sm:text-sm"
              >
                Previous
              </button>

              <button
                type="button"
                disabled={!pagination.hasNextPage || loading}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-lg border border-gray-300 px-2.5 py-1.5 text-[11px] text-gray-700 hover:bg-gray-50 disabled:opacity-50 sm:px-3 sm:text-sm"
              >
                Next
              </button>
            </div>
          </div>

        </section>
      </div>
    </DashboardLayout>
  );
}

