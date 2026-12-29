import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { api, ApiError, setCsrfToken } from "./api";
import type { Admin } from "./types";

interface AuthState {
  admin: Admin | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthCtx = createContext<AuthState | null>(null);

function needsSessionCheck(pathname: string): boolean {
  if (!pathname.startsWith("/admin")) return false;
  return (
    !pathname.startsWith("/admin/login") &&
    !pathname.startsWith("/admin/reset")
  );
}

export function AuthProvider({ children }: Readonly<{ children: ReactNode }>) {
  const { pathname } = useLocation();
  const shouldCheckSession = needsSessionCheck(pathname);
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [sessionChecked, setSessionChecked] = useState(false);
  const loading = shouldCheckSession && !sessionChecked;

  async function refresh() {
    try {
      const me = await api.get<{ admin: Admin; csrfToken: string }>("/api/auth/me");
      setCsrfToken(me.csrfToken);
      setAdmin(me.admin);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setCsrfToken(null);
        setAdmin(null);
      } else {
        throw err;
      }
    }
  }

  useEffect(() => {
    if (!shouldCheckSession) {
      setSessionChecked(false);
      return;
    }
    let cancelled = false;
    refresh()
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setSessionChecked(true);
      });
    return () => {
      cancelled = true;
    };
  }, [shouldCheckSession]);

  async function login(email: string, password: string) {
    const res = await api.post<{ admin: Admin; csrfToken: string }>("/api/auth/login", {
      email,
      password,
    });
    setCsrfToken(res.csrfToken);
    setAdmin(res.admin);
  }

  async function logout() {
    let redirectUrl: string | null = null;
    try {
      const res = await api.post<{ redirectUrl?: string | null }>(
        "/api/auth/logout",
      );
      redirectUrl = res?.redirectUrl ?? null;
    } finally {
      setCsrfToken(null);
      setAdmin(null);
    }
    if (redirectUrl) window.location.assign(redirectUrl);
  }

  const value = useMemo(() => ({ admin, loading, login, logout, refresh }), [admin, loading]);
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
