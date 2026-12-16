import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiRequest, getAuthToken, setAuthToken } from "../lib/api.js";

const AuthContext = createContext(null);
const LEGACY_DEMO_KEYS = ["uniride-local-auth-v1", "uniride-iobm-simulator-v1"];

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(getAuthToken()));

  useEffect(() => {
    let active = true;
    LEGACY_DEMO_KEYS.forEach((key) => localStorage.removeItem(key));
    const token = getAuthToken();
    if (!token) return undefined;

    apiRequest("/auth/me")
      .then(({ user: account }) => {
        if (active) setUser(account);
      })
      .catch(() => {
        if (active) {
          setAuthToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, []);

  const login = useCallback(async (role, email, password) => {
    try {
      const result = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({ role, email, password }),
      });
      setAuthToken(result.token);
      setUser(result.user);
      return { ok: true, user: result.user };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  }, []);

  const submitStudentApplication = useCallback(async (application) => {
    try {
      return await apiRequest("/applications", {
        method: "POST",
        body: JSON.stringify(application),
      });
    } catch (error) {
      return { error: error.message };
    }
  }, []);

  const logout = useCallback(() => {
    setAuthToken(null);
    setUser(null);
  }, []);

  const value = useMemo(() => ({
    user,
    loading,
    login,
    submitStudentApplication,
    logout,
  }), [user, loading, login, submitStudentApplication, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider.");
  return context;
}
