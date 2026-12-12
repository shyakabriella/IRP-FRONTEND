"use client";

import { useState } from "react";
import type { ReactNode } from "react";

import Sidebar from "@/components/layout/sidebar/Sidebar";
import Header from "@/components/layout/header/Header";
import type { AuthUser } from "@/types/auth";
import Footer from "@/components/layout/footer/Footer";

export default function DashboardShell({
  children,
  user,
  allowedPages,
}: {
  children: ReactNode;
  user: AuthUser;
  allowedPages: string[];
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-dvh bg-[#f5f7fb] text-slate-900">

      <Sidebar
        allowedPages={allowedPages}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCollapse={() => setCollapsed((value) => !value)}
        onClose={() => setMobileOpen(false)}
      />

      <div className="flex min-h-dvh min-w-0 flex-1 flex-col">

        <Header
          user={user}
          allowedPages={allowedPages}
          onOpenSidebar={() => setMobileOpen(true)}
        />

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-7">
          {children}
        </main>

        <Footer />

      </div>

    </div>
  );
}
