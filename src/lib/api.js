const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "https://otp-backend-68gt.onrender.com/"
).replace(/\/+$/, "");

const TOKEN_KEY = "crs_auth_token";
const USER_KEY = "crs_auth_user";

export function getStoredToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredSession(token, user) {
  if (typeof window === "undefined") return;
  if (token) localStorage.setItem(TOKEN_KEY, token);
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearStoredSession() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function getStoredUser() {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export class ApiError extends Error {
  constructor(message, status, data = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError(
      `Unable to reach backend server at ${API_BASE_URL}. Please ensure the backend server is running.`,
      0,
    );
  }

  let payload = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    payload = await response.json();
  } else {
    const text = await response.text();
    payload = text ? { message: text } : null;
  }

  if (!response.ok) {
    const msg =
      payload?.message ||
      payload?.error ||
      `Request failed with status ${response.status}`;
    throw new ApiError(msg, response.status, payload);
  }

  return payload;
}

function buildQuery(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      qs.set(key, String(value));
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : "";
}

export const authApi = {
  login: (credentials) =>
    request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    }),
  registerAdmin: (data) =>
    request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ ...data, role: "admin" }),
    }),
  checkMobile: (mobile) =>
    request(`/api/auth/check-mobile${buildQuery({ mobile })}`),
  sendOtp: (mobile) =>
    request("/api/auth/send-otp", {
      method: "POST",
      body: JSON.stringify({ mobile }),
    }),
  verifyOtp: ({ mobile, accessToken }) =>
    request("/api/auth/verify-otp", {
      method: "POST",
      body: JSON.stringify({ mobile, accessToken }),
    }),
  getMe: () => request("/api/auth/me"),
  updateMe: (data) =>
    request("/api/auth/me", {
      method: "PUT",
      body: JSON.stringify(data),
    }),
};

export const adminApi = {
  list: (params) => request(`/api/admins${buildQuery(params)}`),
  get: (id) => request(`/api/admins/${id}`),
  create: (data) =>
    request("/api/admins", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  update: (id, data) =>
    request(`/api/admins/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  remove: (id) =>
    request(`/api/admins/${id}`, {
      method: "DELETE",
    }),
};

export const employeeApi = {
  list: (params) => request(`/api/employees${buildQuery(params)}`),
  get: (id) => request(`/api/employees/${id}`),
  create: (data) =>
    request("/api/employees", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  update: (id, data) =>
    request(`/api/employees/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  remove: (id) =>
    request(`/api/employees/${id}`, {
      method: "DELETE",
    }),
};

export const customerApi = {
  list: (params) => request(`/api/customers${buildQuery(params)}`),
  listAll: async (params = {}) => {
    const pageLimit = 100;
    const firstRes = await customerApi.list({
      ...params,
      page: 1,
      limit: pageLimit,
    });

    const allCustomers = [...(firstRes?.data || [])];
    const limitUsed = firstRes?.pagination?.limit || pageLimit;
    const total = firstRes?.pagination?.total ?? allCustomers.length;
    const totalPages = Math.max(
      firstRes?.pagination?.totalPages || 1,
      Math.ceil(total / limitUsed) || 1,
    );

    if (totalPages > 1) {
      const concurrency = 5;
      for (
        let startPage = 2;
        startPage <= totalPages;
        startPage += concurrency
      ) {
        const endPage = Math.min(startPage + concurrency - 1, totalPages);
        const pageRequests = [];
        for (let p = startPage; p <= endPage; p += 1) {
          pageRequests.push(
            customerApi.list({
              ...params,
              page: p,
              limit: limitUsed,
            }),
          );
        }
        const pageResults = await Promise.all(pageRequests);
        for (const pageRes of pageResults) {
          if (Array.isArray(pageRes?.data)) {
            allCustomers.push(...pageRes.data);
          }
        }
      }
    }

    const seen = new Set();
    const uniqueCustomers = [];
    for (const item of allCustomers) {
      const id = item?._id;
      if (id) {
        if (seen.has(id)) continue;
        seen.add(id);
      }
      uniqueCustomers.push(item);
    }

    return uniqueCustomers;
  },
  stats: () => request("/api/customers/stats"),
  get: (id) => request(`/api/customers/${id}`),
  create: (data) =>
    request("/api/customers", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  update: (id, data) =>
    request(`/api/customers/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  remove: (id) =>
    request(`/api/customers/${id}`, {
      method: "DELETE",
    }),
};
