
// // services/orderService.js
// import axios from "axios";
// import { auth } from "@/config/firebase";
// import { getAuthorizedSession } from "@/lib/sessionAuth";

// const API_BASE = process.env.NEXT_PUBLIC_API_URL || "https://asian-import-export-thailand-order.vercel.app";

// /* ─── Auth header builder ─── */
// const buildAuthHeaders = async () => {
//   const firebaseToken = await auth.currentUser?.getIdToken();
//   const authorizedSessionToken = getAuthorizedSession()?.token;
//   const token = firebaseToken || authorizedSessionToken;
//   return token ? { Authorization: `Bearer ${token}` } : {};
// };

// /* ─── Customer / public ─── */

// /**
//  * Place an order. Works for guests (no token) and logged-in customers.
//  * Guest → no Authorization header is sent automatically.
//  */
// export const placeOrder = async (orderData) => {
//   const headers = await buildAuthHeaders();
//   const { data } = await axios.post(`${API_BASE}/api/orders`, orderData, {
//     headers,
//   });
//   return data;
// };

// /* ─── Customer (auth required) ─── */

// export const getMyOrders = async () => {
//   const headers = await buildAuthHeaders();
//   const { data } = await axios.get(`${API_BASE}/api/orders/my`, { headers });
//   return data;
// };

// export const getOrderById = async (orderId) => {
//   const headers = await buildAuthHeaders();
//   const { data } = await axios.get(`${API_BASE}/api/orders/${orderId}`, {
//     headers,
//   });
//   return data;
// };

// /* ─── Staff (admin / moderator) ─── */

// export const getAllOrders = async (params = {}) => {
//   const headers = await buildAuthHeaders();
//   const { data } = await axios.get(`${API_BASE}/api/orders`, {
//     headers,
//     params,
//   });
//   return data;
// };

// export const updateOrder = async (orderId, payload) => {
//   const headers = await buildAuthHeaders();
//   const { data } = await axios.put(
//     `${API_BASE}/api/orders/${orderId}`,
//     payload,
//     { headers }
//   );
//   return data;
// };

// export const updateOrderStatus = async (orderId, status, note = "", changedAt = "") => {
//   const headers = await buildAuthHeaders();
//   const { data } = await axios.patch(
//     `${API_BASE}/api/orders/${orderId}/status`,
//     { status, note, changedAt },
//     { headers }
//   );
//   return data;
// };

// export const deleteOrder = async (orderId) => {
//   const headers = await buildAuthHeaders();
//   const { data } = await axios.delete(`${API_BASE}/api/orders/${orderId}`, {
//     headers,
//   });
//   return data;
// };


// /* ─── Customer self-service ─── */

// export const updateMyOrder = async (orderId, payload) => {
//   const headers = await buildAuthHeaders();
//   const { data } = await axios.put(
//     `${API_BASE}/api/orders/${orderId}/my-edit`,
//     payload,
//     { headers }
//   );
//   return data;
// };

// export const downloadMyOrderReceipt = async (orderId) => {
//   const headers = await buildAuthHeaders();
//   const response = await axios.get(
//     `${API_BASE}/api/orders/${orderId}/download-receipt`,
//     { headers, responseType: "blob" }
//   );
//   return response.data; // Blob
// };



// services/orderService.js
import axios from "axios";
import { auth } from "@/config/firebase";
import { getAuthorizedSession } from "@/lib/sessionAuth";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "https://asian-import-export-thailand-order.vercel.app";

const buildAuthHeaders = async () => {
  const firebaseToken = await auth.currentUser?.getIdToken();
  const authorizedSessionToken = getAuthorizedSession()?.token;
  const token = firebaseToken || authorizedSessionToken;
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const placeOrder = async (orderData) => {
  const headers = await buildAuthHeaders();
  const { data } = await axios.post(`${API_BASE}/api/orders`, orderData, {
    headers,
  });
  return data;
};

export const getMyOrders = async () => {
  const headers = await buildAuthHeaders();
  const { data } = await axios.get(`${API_BASE}/api/orders/my`, { headers });
  return data;
};

export const getOrderById = async (orderId) => {
  const headers = await buildAuthHeaders();
  const { data } = await axios.get(`${API_BASE}/api/orders/${orderId}`, {
    headers,
  });
  return data;
};

export const getAllOrders = async (params = {}) => {
  const headers = await buildAuthHeaders();
  const { data } = await axios.get(`${API_BASE}/api/orders`, {
    headers,
    params,
  });
  return data;
};

export const updateOrder = async (orderId, payload) => {
  const headers = await buildAuthHeaders();
  const { data } = await axios.put(
    `${API_BASE}/api/orders/${orderId}`,
    payload,
    { headers }
  );
  return data;
};

export const updateOrderStatus = async (
  orderId,
  status,
  note = "",
  changedAt = ""
) => {
  const headers = await buildAuthHeaders();
  const { data } = await axios.patch(
    `${API_BASE}/api/orders/${orderId}/status`,
    { status, note, changedAt },
    { headers }
  );
  return data;
};

export const deleteOrder = async (orderId) => {
  const headers = await buildAuthHeaders();
  const { data } = await axios.delete(`${API_BASE}/api/orders/${orderId}`, {
    headers,
  });
  return data;
};

export const updateMyOrder = async (orderId, payload) => {
  const headers = await buildAuthHeaders();
  const { data } = await axios.put(
    `${API_BASE}/api/orders/${orderId}/my-edit`,
    payload,
    { headers }
  );
  return data;
};

export const downloadMyOrderReceipt = async (orderId) => {
  const headers = await buildAuthHeaders();
  const response = await axios.get(
    `${API_BASE}/api/orders/${orderId}/download-receipt`,
    { headers, responseType: "blob" }
  );
  return response.data;
};

/* ─── Upload item image (staff) ─── */
export const uploadOrderItemImage = async (file) => {
  const headers = await buildAuthHeaders();
  const formData = new FormData();
  formData.append("image", file);
  const { data } = await axios.post(
    `${API_BASE}/api/uploads/image`,
    formData,
    { headers: { ...headers, "Content-Type": "multipart/form-data" } }
  );
  return data;
};

export const adminCreateOrder = async (payload) => {
  const headers = await buildAuthHeaders();
  const { data } = await axios.post(
    `${API_BASE}/api/orders/admin-create`,
    payload,
    { headers }
  );
  return data;
};

export const downloadOrderInvoicePdf = async (orderId) => {
  const headers = await buildAuthHeaders();
  const response = await axios.get(
    `${API_BASE}/api/orders/${orderId}/invoice-pdf`,
    { headers, responseType: "blob" }
  );
  return response.data;
};