const API_BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/+$/, "");
const REQUEST_TIMEOUT_MS = 3000;
const TOKEN_KEY = "bizmanager_auth_token";

export function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY) || "";
}

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const token = getAuthToken();

  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {})
      },
      signal: controller.signal
    });

    if (!response.ok) {
      let message = `HTTP ${response.status}`;
      try {
        const data = await response.json();
        if (data?.error) message = data.error;
      } catch {
        // ignore parse error
      }
      const err = new Error(message);
      err.status = response.status;
      throw err;
    }

    if (response.status === 204) return null;
    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}

export const api = {
  checkHealth: () => fetchWithTimeout(`${API_BASE}/health`),
  login: (email, password) =>
    fetchWithTimeout(`${API_BASE}/auth/login`, {
      method: "POST",
      body: JSON.stringify({ email, password })
    }),
  register: (name, email, password, role) =>
    fetchWithTimeout(`${API_BASE}/auth/register`, {
      method: "POST",
      body: JSON.stringify({ name, email, password, role })
    }),
  getMe: () => fetchWithTimeout(`${API_BASE}/auth/me`),
  changePassword: (currentPassword, newPassword) =>
    fetchWithTimeout(`${API_BASE}/auth/change-password`, {
      method: "POST",
      body: JSON.stringify({ currentPassword, newPassword })
    }),
  getUsers: () => fetchWithTimeout(`${API_BASE}/users`),
  createUser: payload =>
    fetchWithTimeout(`${API_BASE}/users`, {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  updateUserRole: (id, role) =>
    fetchWithTimeout(`${API_BASE}/users/${id}`, {
      method: "PUT",
      body: JSON.stringify({ role })
    }),
  deleteUser: id =>
    fetchWithTimeout(`${API_BASE}/users/${id}`, {
      method: "DELETE"
    }),
  approveUser: id =>
    fetchWithTimeout(`${API_BASE}/users/${id}/approve`, {
      method: "POST"
    }),
  rejectUser: id =>
    fetchWithTimeout(`${API_BASE}/users/${id}/reject`, {
      method: "POST"
    }),
  getBootstrap: () => fetchWithTimeout(`${API_BASE}/bootstrap`),
  replaceBootstrap: payload =>
    fetchWithTimeout(`${API_BASE}/bootstrap`, {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  updateSettings: settings =>
    fetchWithTimeout(`${API_BASE}/settings`, {
      method: "PUT",
      body: JSON.stringify(settings)
    }),
  getAuditLogs: () => fetchWithTimeout(`${API_BASE}/audit-logs`),
  createItem: (collection, item) =>
    fetchWithTimeout(`${API_BASE}/${collection}`, {
      method: "POST",
      body: JSON.stringify(item)
    }),
  updateItem: (collection, id, item) =>
    fetchWithTimeout(`${API_BASE}/${collection}/${id}`, {
      method: "PUT",
      body: JSON.stringify(item)
    }),
  deleteItem: (collection, id) =>
    fetchWithTimeout(`${API_BASE}/${collection}/${id}`, {
      method: "DELETE"
    })
};
