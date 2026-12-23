"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

const KEY = "pharmap_admin_pw";

type AdminAuthValue = {
  pw: string;
  setPw: (v: string) => void;
  authed: boolean;
  login: () => Promise<void>;
  logout: () => void;
};

const AdminAuthContext = createContext<AdminAuthValue | null>(null);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [pw, setPw] = useState("");
  const [authed, setAuthed] = useState(false);

  useEffect(() => {
    setPw(localStorage.getItem(KEY) || "");
  }, []);

  const login = async () => {
    localStorage.setItem(KEY, pw);
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: pw }),
    });
    if (!res.ok) {
      setAuthed(false);
      throw new Error("Mot de passe incorrect");
    }
    setAuthed(true);
  };

  const logout = () => {
    localStorage.removeItem(KEY);
    setPw("");
    setAuthed(false);
  };

  return <AdminAuthContext.Provider value={{ pw, setPw, authed, login, logout }}>{children}</AdminAuthContext.Provider>;
}

export function useAdminAuth(): AdminAuthValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error("useAdminAuth doit être utilisé dans <AdminAuthProvider>");
  return ctx;
}
