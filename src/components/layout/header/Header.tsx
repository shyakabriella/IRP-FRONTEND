"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  Menu,
  Search,
  ChevronDown,
  Settings,
  LogOut,
  X,
} from "lucide-react";

import { visibleNavigation } from "@/config/navigation";

import HotelSelector from "@/components/module01/HotelSelector";
import { authService } from "@/services/auth.service";
import { useAuthStore } from "@/stores/auth.store";
import type { AuthUser } from "@/types/auth";

interface HeaderProps {
  user: AuthUser;
  allowedPages: string[];
  onOpenSidebar: () => void;
}

export default function Header({
  user,
  allowedPages,
  onOpenSidebar,
}: HeaderProps) {
  const pathname = usePathname();

  const [profileOpen, setProfileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");

  const [logoutError, setLogoutError] = useState("");
  const { signingOut, setSigningOut } = useAuthStore();
  const initials = user.name.trim().split(/\s+/).slice(0, 2).map((part) => Array.from(part)[0]).join("").toUpperCase()
    || user.email[0].toUpperCase();

  async function logout() {
    if (signingOut) return;
    setSigningOut(true);
    setLogoutError("");
    try {
      const revoked = await authService.logout();
      window.location.replace(revoked ? "/login" : "/login?logout=unconfirmed");
    } catch {
      setLogoutError("Could not reach the logout service. Please try again.");
      setSigningOut(false);
    }
  }

  const allItems = visibleNavigation(allowedPages).flatMap((group) => group.items);

  const currentPage =
    allItems.find(
      (item) =>
        pathname === item.href ||
        pathname.startsWith(`${item.href}/`),
    )?.label ?? "Workspace";

  const searchResults = allItems.filter((item) =>
    item.label.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <header className="sticky top-0 z-30 flex h-[76px] shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 sm:px-6">

      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="Open navigation"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
        >
          <Menu size={23} />
        </button>

        <div className="min-w-0">
          <p className="hidden text-[11px] text-slate-400 sm:block">
            ASHBHUB IRP / Workspace
          </p>

          <h2 className="truncate text-sm font-semibold text-slate-900 sm:text-base">
            {currentPage}
          </h2>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-4">

        <HotelSelector />

        <button
          type="button"
          onClick={() => setSearchOpen(!searchOpen)}
          aria-label="Search modules"
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
        >
          <Search size={21} />
        </button>

        <div className="relative border-l border-slate-200 pl-3">
          <button
            type="button"
            onClick={() => setProfileOpen(!profileOpen)}
            aria-expanded={profileOpen}
            className="flex items-center gap-2 rounded-lg"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-[#575bd5]">
              {initials}
            </div>

            <div className="hidden text-left md:block">
              <p className="text-xs font-semibold text-slate-800">
                {user.name}
              </p>

              <p className="text-[10px] text-slate-400">
                {user.email}
              </p>
            </div>

            <ChevronDown
              size={15}
              className="hidden text-slate-400 sm:block"
            />
          </button>

          {profileOpen && (
            <>
              <button
                type="button"
                aria-label="Close profile menu"
                className="fixed inset-0 z-10"
                onClick={() => setProfileOpen(false)}
              />

              <div className="absolute right-0 top-12 z-20 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                <div className="border-b border-slate-100 px-3 py-3">
                  <p className="text-sm font-semibold text-slate-800">
                    {user.name}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {user.email}
                  </p>
                </div>

                <Link
                  href="/account-security"
                  prefetch={false}
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-600 hover:bg-slate-50"
                >
                  <Settings size={17} />
                  Account &amp; Security
                </Link>
                <Link
                  href="/change-password"
                  prefetch={false}
                  className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-600 hover:bg-slate-50"
                >
                  <Settings size={17} />
                  Change password
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  disabled={signingOut}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm text-[#575bd5] hover:bg-indigo-50"
                >
                  <LogOut size={17} />
                  {signingOut ? "Signing out…" : "Sign out"}
                </button>
                {logoutError && <p role="alert" className="px-3 py-2 text-xs text-red-700">{logoutError}</p>}
              </div>
            </>
          )}
        </div>
      </div>

      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/40 px-4 pt-[15vh]">
          <div className="w-full max-w-lg overflow-hidden rounded-xl bg-white shadow-xl">
            <div className="flex items-center gap-3 border-b border-slate-200 p-4">
              <Search size={20} className="text-slate-400" />

              <input
                autoFocus
                aria-label="Search application modules"
                placeholder="Search modules..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="min-w-0 flex-1 text-sm outline-none"
              />

              <button
                type="button"
                aria-label="Close search"
                onClick={() => setSearchOpen(false)}
                className="text-slate-400"
              >
                <X size={20} />
              </button>
            </div>

            <div className="max-h-[340px] overflow-y-auto p-2">
              {searchResults.map((item) => (
                <Link
                  key={item.href}
                  prefetch={false}
                  href={item.href}
                  onClick={() => {
                    setSearchOpen(false);
                    setSearch("");
                  }}
                  className="flex items-center gap-3 rounded-lg p-3 text-sm text-slate-600 hover:bg-indigo-50 hover:text-[#575bd5]"
                >
                  <item.icon size={18} />
                  {item.label}
                </Link>
              ))}

              {searchResults.length === 0 && (
                <p className="p-5 text-center text-sm text-slate-400">
                  No modules found.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
