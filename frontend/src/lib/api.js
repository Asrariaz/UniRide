const DEFAULT_PRODUCTION_API = "https://uniride-api-2xt7.onrender.com/api";
const DEFAULT_LOCAL_API = `${window.location.protocol}//${window.location.hostname}:5000/api`;
const API_BASE = (import.meta.env.VITE_API_URL || (import.meta.env.PROD ? DEFAULT_PRODUCTION_API : DEFAULT_LOCAL_API)).replace(/\/+$/, "");
const TOKEN_KEY = "uniride-auth-token";

export function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers || {});
  const token = getAuthToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (options.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(`Cannot reach UniRide API at ${API_BASE}. Start the backend and allow ${window.location.origin} in CLIENT_ORIGIN.`);
    }
    throw error;
  }
  if (response.status === 204) return null;

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const fieldErrors = payload.fields && typeof payload.fields === "object"
      ? Object.entries(payload.fields).map(([field, message]) => `${field}: ${message}`)
      : [];
    throw new Error(fieldErrors.length
      ? fieldErrors.join(" ")
      : payload.error || `Request failed with status ${response.status}.`);
  }
  return payload;
}

export { API_BASE };
