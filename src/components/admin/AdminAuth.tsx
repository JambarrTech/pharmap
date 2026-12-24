"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

type AdminAuthValue = {
  authed: boolean | null;
  role: string | null;
  login: (password: string) => Promise<void>;
  requestOtp: (phone: string) => Promise<void>;
  loginOtp: (phone: string, code: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AdminAuthContext = createContext<AdminAuthValue | null>(null);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        setAuthed(Boolean(d?.authenticated));
        setRole(d?.role ?? null);
      })
      .catch(() => {
        if (active) setAuthed(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (password: string) => {
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
      cache: "no-store",
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) {
      setAuthed(false);
      throw new Error(d.error || "Mot de passe incorrect");
    }
    setAuthed(true);
    setRole(d.user?.role ?? "super_admin");
  }, []);

  const requestOtp = useCallback(async (phone: string) => {
    const res = await fetch("/api/admin/otp/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone }),
      cache: "no-store",
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.error || "Code indisponible");
  }, []);

  const loginOtp = useCallback(async (phone: string, code: string) => {
    const res = await fetch("/api/admin/otp/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, code }),
      cache: "no-store",
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.error || "Code invalide");
    setAuthed(true);
    setRole(d.user?.role ?? null);
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/admin/logout", { method: "POST", cache: "no-store" }).catch(() => undefined);
    setAuthed(false);
    setRole(null);
  }, []);

  return <AdminAuthContext.Provider value={{ authed, role, login, requestOtp, loginOtp, logout }}>{children}</AdminAuthContext.Provider>;
}

export function useAdminAuth(): AdminAuthValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error("useAdminAuth doit être utilisé dans <AdminAuthProvider>");
  return ctx;
}
