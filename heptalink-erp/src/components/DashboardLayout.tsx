// components/DashboardLayout.tsx
"use client";
import React, { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, Users, Package, Wallet, 
  ShoppingCart, Handshake, Trello, ShoppingBag, 
  Wrench, ClipboardCheck, FileText, Bell, LogOut, ChevronRight 
} from 'lucide-react';

interface LayoutProps {
  children: ReactNode;
  title: string;
}

export default function DashboardLayout({ children, title }: LayoutProps) {
  const pathname = usePathname();

  // PDF'teki Tüm Modül Listesi
  const menuItems = [
    { href: "/", label: "Genel Bakış", icon: LayoutDashboard },
    { href: "/personnel", label: "Personel Yönetimi", icon: Users },      // SENDE (Dolu)
    { href: "/inventory", label: "Varlık & Stok", icon: Package },        // SENDE (Dolu)
    { href: "/accounting", label: "Muhasebe", icon: Wallet },             // SENDE (Dolu)
    { href: "/sales", label: "Satış & POS", icon: ShoppingCart },         // BOŞ (Arkadaş Yapacak)
    { href: "/crm", label: "CRM & Müşteri", icon: Handshake },            // BOŞ (Arkadaş Yapacak)
    { href: "/procurement", label: "Satın Alma", icon: ShoppingBag },     // BOŞ (Arkadaş Yapacak)
    { href: "/maintenance", label: "Bakım Yönetimi", icon: Wrench },      // BOŞ (Arkadaş Yapacak)
    { href: "/quality", label: "Kalite Kontrol", icon: ClipboardCheck },  // BOŞ (Arkadaş Yapacak)
    { href: "/projects", label: "Proje Yönetimi", icon: Trello },         // BOŞ (Arkadaş Yapacak)
    { href: "/documents", label: "Dokümanlar", icon: FileText },          // BOŞ (Arkadaş Yapacak)
  ];

  return (
    <div className="flex h-screen bg-gray-50 font-sans">
      <aside className="w-72 bg-slate-900 text-white flex flex-col shadow-xl overflow-y-auto">
        <div className="h-20 flex items-center px-8 border-b border-slate-800 shrink-0">
          <div className="flex flex-col">
            <span className="text-2xl font-bold tracking-tight text-white">HEPTAPUS</span>
            <span className="text-xs text-blue-400 font-medium tracking-widest">ERP SYSTEM v1.0</span>
          </div>
        </div>
        
        <nav className="flex-1 px-4 py-6 space-y-1">
          {menuItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link 
                key={item.href} 
                href={item.href} 
                className={`flex items-center px-4 py-3 rounded-xl transition-all duration-200 group ${
                  isActive 
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/50' 
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <item.icon className={`w-5 h-5 mr-3 ${isActive ? 'text-white' : 'text-slate-500 group-hover:text-white'}`} />
                <span className="font-medium text-sm">{item.label}</span>
                {isActive && <ChevronRight className="w-4 h-4 ml-auto opacity-70" />}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 shrink-0">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-800/50">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold">MK</div>
            <div className="flex-1">
              <p className="text-sm font-medium text-white">Admin</p>
              <p className="text-xs text-slate-400">Yönetici</p>
            </div>
            <button className="text-slate-400 hover:text-red-400 transition">
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-20 bg-white shadow-sm flex items-center justify-between px-8 z-10 shrink-0">
          <h1 className="text-2xl font-bold text-gray-800">{title}</h1>
          <button className="relative p-2 bg-gray-100 rounded-full text-gray-600 hover:bg-blue-50 hover:text-blue-600 transition">
            <Bell size={20} />
            <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white"></span>
          </button>
        </header>
        <main className="flex-1 overflow-y-auto p-8 bg-gray-50">
          {children}
        </main>
      </div>
    </div>
  );
}