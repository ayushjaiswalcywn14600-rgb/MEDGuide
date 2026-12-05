const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export function getAdminToken() {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("medguide_admin_token");
}

export function setAdminSession(token, user) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem("medguide_admin_token", token);
  window.localStorage.setItem("medguide_admin_user", JSON.stringify(user));
}

export function clearAdminSession() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem("medguide_admin_token");
  window.localStorage.removeItem("medguide_admin_user");
}

export async function adminFetch(path, options = {}) {
  const token = getAdminToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || data.message || `HTTP ${res.status}`);
  }
  return data;
}
