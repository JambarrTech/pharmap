"use client";

import { useEffect, type ReactNode } from "react";
import { AdminAuthProvider } from "./AdminAuth";
import AdminNav, { AdminAuthPanel, AdminMobileTabs } from "./AdminNav";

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
    </AdminAuthProvider>
  );
}
