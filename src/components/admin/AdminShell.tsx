"use client";

import { useEffect, type ReactNode } from "react";
import { AdminAuthProvider, useAdminAuth } from "./AdminAuth";
import AdminNav, { AdminAuthPanel, AdminMobileTabs } from "./AdminNav";
import AdminLogin from "./AdminLogin";

function AdminGate({ children }: { children: ReactNode }) {
  const { authed } = useAdminAuth();

  if (authed === null) {
    return (
      <div className="admin-login-loading" role="status" aria-live="polite">
        <div className="admin-login-loading-mark" aria-hidden="true" />
        <p>Chargement de l’espace d’administration…</p>
      </div>
    );
  }

  if (!authed) return <AdminLogin />;

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-brand">PHARMAP</div>
        <AdminNav />
        <div className="admin-sidebar-bottom">
          <AdminAuthPanel />
        </div>
      </aside>
      <main className="admin-main">{children}</main>
      <AdminMobileTabs />
    </div>
  );
}

export default function AdminShell({ children }: { children: ReactNode }) {
  useEffect(() => {
    const prev = document.body.style.display;
    document.body.style.display = "block";
    return () => {
      document.body.style.display = prev;
    };
  }, []);

  return (
    <AdminAuthProvider>
      <AdminGate>{children}</AdminGate>
    </AdminAuthProvider>
  );
}
