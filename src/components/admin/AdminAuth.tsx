"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

type AdminAuthValue = {
  authed: boolean | null;
  id: string | null;
  role: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AdminAuthContext = createContext<AdminAuthValue | null>(null);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [id, setId] = useState<string | null>(null);
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        setAuthed(Boolean(d?.authenticated));
        setId(d?.id ?? null);
        setRole(d?.role ?? null);
      })
      .catch(() => {
        if (active) setAuthed(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      cache: "no-store",
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) {
      setAuthed(false);
      throw new Error(d.error || `Service indisponible (${res.status}). Réessayez dans un instant.`);
    }
    setAuthed(true);
    setId(d.user?.id ?? null);
    setRole(d.user?.role ?? "super_admin");
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/admin/logout", { method: "POST", cache: "no-store" }).catch(() => undefined);
    setAuthed(false);
    setId(null);
    setRole(null);
  }, []);

  return <AdminAuthContext.Provider value={{ authed, id, role, login, logout }}>{children}</AdminAuthContext.Provider>;
}

export function useAdminAuth(): AdminAuthValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error("useAdminAuth doit être utilisé dans <AdminAuthProvider>");
  return ctx;
}
