"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  ChevronsLeft,
  ChevronsRight,
  X,
} from "lucide-react";

import { visibleNavigation } from "@/config/navigation";

interface SidebarProps {
  allowedPages: string[];
  collapsed: boolean;
  mobileOpen: boolean;
  onCollapse: () => void;
  onClose: () => void;
}

export default function Sidebar({
  allowedPages,
  collapsed,
  mobileOpen,
  onCollapse,
  onClose,
}: SidebarProps) {
  const pathname = usePathname();

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
        />
      )}

      <aside
        className={`
          fixed inset-y-0 left-0 z-50 flex h-dvh w-[264px]
          flex-col border-r border-slate-200 bg-white
          transition-all duration-300
          lg:sticky lg:top-0 lg:shrink-0
          ${mobileOpen
            ? "translate-x-0"
            : "-translate-x-full lg:translate-x-0"}
          ${collapsed ? "lg:w-[76px]" : "lg:w-[264px]"}
        `}
      >
        <div className="flex h-[76px] shrink-0 items-center gap-3 border-b border-slate-100 px-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#575bd5] text-white">
            <Building2 size={22} />
          </div>

          <div className={`min-w-0 ${collapsed ? "lg:hidden" : ""}`}>
            <h1 className="text-[16px] font-bold tracking-tight text-slate-900">
              ASHBHUB
            </h1>

            <p className="text-[10px] font-medium tracking-[0.2em] text-slate-400">
              IRP SYSTEM
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="ml-auto rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="irp-scrollbar flex-1 overflow-y-auto px-3 py-5">
          {visibleNavigation(allowedPages).map((group) => (
            <div key={group.label} className="mb-6">
              <p
                className={`
                  mb-2 px-3 text-[10px] font-semibold
                  uppercase tracking-wider text-slate-400
                  ${collapsed ? "lg:hidden" : ""}
                `}
              >
                {group.label}
              </p>

              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;

                  const active =
                    pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);

                  return (
                    <Link
                      key={item.href}
                      prefetch={false}
                      href={item.href}
                      onClick={onClose}
                      title={item.label}
                      aria-current={active ? "page" : undefined}
                      className={`
                        group flex min-h-[42px] items-center
                        gap-3 rounded-lg px-3 py-2 text-[13px]
                        font-medium transition-colors
                        ${collapsed ? "lg:justify-center lg:px-0" : ""}
                        ${
                          active
                            ? "bg-[#ededff] text-[#575bd5]"
                            : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                        }
                      `}
                    >
                      <Icon size={19} strokeWidth={1.8} className="shrink-0" />

                      <span
                        className={`truncate ${collapsed ? "lg:hidden" : ""}`}
                      >
                        {item.label}
                      </span>

                      {active && (
                        <span
                          className={`ml-auto h-2 w-2 rounded-full bg-[#575bd5] ${collapsed ? "lg:hidden" : ""}`}
                        />
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="hidden shrink-0 border-t border-slate-100 p-3 lg:block">
          <button
            type="button"
            onClick={onCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-50 px-3 py-3 text-xs font-medium text-slate-600 hover:bg-indigo-50 hover:text-indigo-600"
          >
            {collapsed ? (
              <ChevronsRight size={19} />
            ) : (
              <>
                <ChevronsLeft size={19} />
                Collapse sidebar
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
