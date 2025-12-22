"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type AuthUser, getUser, normalizeRole } from "@/lib/auth";
import {
  LayoutDashboard,
  Users,
  Boxes,
  FileText,
  ShoppingCart,
  Handshake,
  Wrench,
  ShieldCheck,
  ClipboardList,
  FolderKanban,
  FileStack,
  Menu,
  X,
} from "lucide-react";

type DashboardLayoutProps = {
  title?: string;
  children: React.ReactNode;
};

const menuItems = [
  { href: "/dashboard", label: "Genel Bakış", icon: LayoutDashboard },
  { href: "/personnel", label: "Personel Yönetimi", icon: Users },
  { href: "/inventory", label: "Varlık & Stok", icon: Boxes },
  { href: "/accounting", label: "Muhasebe", icon: FileText },
  { href: "/sales", label: "Satış & POS", icon: ShoppingCart },
  { href: "/quality", label: "Kalite Kontrol", icon: ShieldCheck },
  { href: "/crm", label: "CRM & Müşteri", icon: Handshake },
  { href: "/procurement", label: "Satın Alma", icon: FileStack },
  { href: "/maintenance", label: "Bakım Yönetimi", icon: Wrench },
  { href: "/projects", label: "Proje Yönetimi", icon: FolderKanban },
  { href: "/documents", label: "Dokümanlar", icon: ClipboardList },
];

export default function DashboardLayout({
  title,
  children,
}: DashboardLayoutProps) {
  const pathname = usePathname();
  const [clientUser, setClientUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    setClientUser(getUser());
  }, []);

  const role = normalizeRole(clientUser?.role);
  const displayName = clientUser?.full_name || clientUser?.email || "Kullanıcı";

  // ❗ Sidebar default = tamamen kapalı
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-slate-900 text-slate-100">
      {/* Logo */}
      <div className="px-5 py-4 border-b border-slate-800">
        <div className="text-xl font-extrabold tracking-tight text-white">
          HEPTALINK
        </div>
        <p className="text-[11px] text-slate-400 mt-1">ERP SYSTEM v1.0</p>
      </div>

      {/* Menu */}
      <nav className="flex-1 overflow-y-auto py-4">
        <ul className="space-y-1 px-3">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all
                  ${isActive
                      ? "bg-blue-600 text-white shadow-lg shadow-blue-500/30"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                    }`}
                  onClick={() => setIsSidebarOpen(false)} // tıklayınca kapanır
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-slate-800 text-xs text-slate-500">
        © 2025 Heptalink
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-100 flex">
      {/* ---- DESKTOP SIDEBAR ---- */}
      <aside
        className={`${isSidebarOpen ? "hidden lg:flex" : "hidden"
          } w-64 flex-col shadow-xl shadow-slate-900/40`}
      >
        {renderSidebarContent()}
      </aside>

      {/* ---- MOBILE SIDEBAR ---- */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed z-50 inset-y-0 left-0 w-64 transform bg-slate-900 shadow-xl lg:hidden transition-transform duration-200
        ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        {/* Mobile kapatma */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
          <div className="text-white font-bold">HEPTALINK</div>
          <button
            onClick={() => setIsSidebarOpen(false)}
            className="p-2 rounded-full hover:bg-slate-800 text-slate-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {renderSidebarContent()}
      </aside>

      {/* ---- MAIN CONTENT ---- */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="h-14 px-4 lg:px-6 flex items-center justify-between border-b bg-white/80 backdrop-blur sticky top-0 z-20">
          <div className="flex items-center gap-2">
            {/* ❗ Hamburger her ekranda var */}
            <button
              className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
              onClick={() => setIsSidebarOpen((prev) => !prev)}
            >
              <Menu className="w-5 h-5" />
            </button>

            <div>
              {title && (
                <h1 className="text-sm lg:text-lg font-semibold text-slate-800">
                  {title}
                </h1>
              )}
            </div>
          </div>

          <div className="text-sm text-slate-600 truncate max-w-[45vw]">
            Hoş geldin, {displayName}{role ? ` (${role})` : ""}
          </div>
        </header>

        <main className="flex-1 px-4 lg:px-6 py-4 lg:py-6">{children}</main>
      </div>
    </div>
  );
}
