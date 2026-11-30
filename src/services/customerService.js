// services/customerService.js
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

/* Staff only — list of registered customers */
export const getAllCustomers = async (params = {}) => {
  const headers = await buildAuthHeaders();
  const { data } = await axios.get(`${API_BASE}/api/users`, {
    headers,
    params,
  });
  return data;
};