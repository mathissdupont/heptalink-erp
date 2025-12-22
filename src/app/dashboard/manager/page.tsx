"use client";
import RoleGuard from "@/components/RoleGuard";
import DashboardLayout from "@/components/DashboardLayout";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { getToken } from "@/lib/auth";
import { 
  Users, 
  Package, 
  TrendingUp, 
  ArrowUpRight, 
  Activity, 
  AlertCircle,
  ChevronRight
} from "lucide-react";

export default function ManagerDashboard() {
  type Summary = {
    kpis?: {
      monthlyRevenue?: number;
      activePersonnel?: number;
      criticalStockCount?: number;
      pendingIssuesCount?: number;
    };
  };

  const [summary, setSummary] = useState<Summary | null>(null);

  const stats = useMemo(() => {
    const monthlyRevenue = summary?.kpis?.monthlyRevenue;
    const activePersonnel = summary?.kpis?.activePersonnel;
    const criticalStockCount = summary?.kpis?.criticalStockCount;
    const pendingIssuesCount = summary?.kpis?.pendingIssuesCount;
    return [
      { label: "Aktif Personel", value: activePersonnel ?? "—", icon: Users, color: "blue" as const },
      { label: "Kritik Stok", value: criticalStockCount ?? "—", icon: AlertCircle, color: "red" as const },
      {
        label: "Aylık Ciro",
        value:
          typeof monthlyRevenue === "number"
            ? `₺${monthlyRevenue.toLocaleString("tr-TR")}`
            : "—",
        icon: TrendingUp,
        color: "emerald" as const,
      },
      { label: "Bekleyen Arıza", value: pendingIssuesCount ?? "—", icon: Activity, color: "indigo" as const },
    ];
  }, [summary]);

  const iconColorClass = (color: "blue" | "red" | "emerald" | "indigo") => {
    switch (color) {
      case "blue":
        return "text-blue-600";
      case "red":
        return "text-red-600";
      case "emerald":
        return "text-emerald-600";
      case "indigo":
        return "text-indigo-600";
    }
  };

  useEffect(() => {
    (async () => {
      const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:5000";
      const token = getToken();
      const res = await fetch(`${API_BASE}/api/dashboard/summary`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) {
        setSummary(await res.json());
      }
    })().catch(console.error);
  }, []);

  return (
    <RoleGuard allow={["admin", "manager"]}>
      <DashboardLayout title="Heptalink ERP - Yönetici Paneli">
        
        {/* Üst Başlık ve Hızlı Özet */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Operasyonel Genel Bakış</h2>
            <p className="text-slate-500">Tüm birimlerin canlı performans verileri ve sistem entegrasyonu.</p>
          </div>
          <div className="flex gap-2">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-100">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-2 animate-pulse" />
              Sistem Senkronize
            </span>
          </div>
        </div>

        {/* Mini KPI Stat Kartları */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {stats.map((stat, i) => (
            <div key={i} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <stat.icon size={18} className={iconColorClass(stat.color)} />
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Canlı</span>
              </div>
              <p className="text-2xl font-bold text-slate-800">{stat.value}</p>
              <p className="text-xs text-slate-500 font-medium">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Ana Modül Navigasyonu (Bento Grid) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          
          {/* Personel Yönetimi - Büyük Kart */}
          <Link href="/personnel" className="md:col-span-8 group">
            <div className="h-full bg-white border border-slate-200 rounded-2xl p-8 hover:border-blue-400 transition-all shadow-sm hover:shadow-md relative overflow-hidden">
              <div className="relative z-10">
                <div className="bg-blue-600 text-white p-3 rounded-xl w-fit mb-6 shadow-lg shadow-blue-200">
                  <Users size={28} />
                </div>
                <h3 className="text-xl font-bold text-slate-800 mb-2">Personel & İK Yönetimi</h3>
                <p className="text-slate-500 max-w-md">Vardiya çizelgeleri, izin onayları ve çalışan performans metriklerini merkezi olarak yönetin.</p>
                <div className="mt-8 flex items-center gap-4">
                  <div className="flex -space-x-2">
                    {[1,2,3].map(i => (
                      <div key={i} className="w-8 h-8 rounded-full border-2 border-white bg-slate-200" />
                    ))}
                  </div>
                  <span className="text-sm text-slate-400">+3 Kişi bugün izinli</span>
                </div>
              </div>
              <ArrowUpRight className="absolute top-8 right-8 text-slate-300 group-hover:text-blue-600 transition-colors" size={32} />
            </div>
          </Link>

          {/* Stok Yönetimi */}
          <Link href="/inventory" className="md:col-span-4 group">
            <div className="h-full bg-slate-900 text-white rounded-2xl p-8 hover:bg-slate-800 transition-all shadow-sm relative overflow-hidden">
              <div className="bg-white/10 p-3 rounded-xl w-fit mb-6">
                <Package size={28} className="text-teal-400" />
              </div>
              <h3 className="text-xl font-bold mb-2">Stok & Envanter</h3>
              <p className="text-slate-400 text-sm">Depo durumu, kritik seviye uyarıları ve demirbaş takibi.</p>
              <div className="mt-6 pt-6 border-t border-white/10 flex justify-between items-center text-teal-400 font-semibold text-sm">
                <span>Stokları Kontrol Et</span>
                <ChevronRight size={18} />
              </div>
            </div>
          </Link>

          {/* Satış & Finans */}
          <Link href="/sales" className="md:col-span-12 group">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 hover:border-emerald-400 transition-all shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-6">
                <div className="bg-emerald-50 text-emerald-600 p-4 rounded-xl">
                  <TrendingUp size={32} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-800">Satış ve Finansal Raporlama</h3>
                  <p className="text-sm text-slate-500">POS hareketleri, faturalandırma ve nakit akışı analizi.</p>
                </div>
              </div>
              <button className="bg-emerald-600 text-white px-6 py-2.5 rounded-lg font-semibold text-sm group-hover:bg-emerald-700 transition-colors">
                Raporları Görüntüle
              </button>
            </div>
          </Link>
        </div>

      </DashboardLayout>
    </RoleGuard>
  );
}