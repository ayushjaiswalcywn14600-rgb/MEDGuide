const API_BASE = process.env.EXPO_PUBLIC_API_URL || "http://localhost:4000";

let memoryAccessToken = null;
let memoryRefreshToken = null;
let memoryUser = null;

export function setSession({ accessToken, refreshToken, user }) {
  if (accessToken !== undefined) memoryAccessToken = accessToken;
  if (refreshToken !== undefined) memoryRefreshToken = refreshToken;
  if (user !== undefined) memoryUser = user;
}

export function clearSession() {
  memoryAccessToken = null;
  memoryRefreshToken = null;
  memoryUser = null;
}

export function getCurrentUser() {
  return memoryUser;
}

async function refreshAccessToken() {
  if (!memoryRefreshToken) return null;
  try {
    const res = await fetch(`${API_BASE}/api/auth/token/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: memoryRefreshToken }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data.accessToken) {
      memoryAccessToken = data.accessToken;
      if (data.refreshToken) memoryRefreshToken = data.refreshToken;
      return memoryAccessToken;
    }
    return null;
  } catch {
    return null;
  }
}

export async function apiRequest(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(memoryAccessToken ? { Authorization: `Bearer ${memoryAccessToken}` } : {}),
    ...(options.headers || {}),
  };

  let res = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (res.status === 401 && !options._retried) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      res = await fetch(`${API_BASE}${path}`, {
        ...options,
        _retried: true,
        headers: { ...headers, Authorization: `Bearer ${refreshed}` },
      });
    }
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || data.message || `HTTP ${res.status}`);
  }
  return data;
}
