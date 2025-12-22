"use client";
import RoleGuard from "@/components/RoleGuard";
import DashboardLayout from "@/components/DashboardLayout";
import Link from "next/link";
import { CalendarDays, FileText, UserCircle, ArrowRight, Bell } from "lucide-react";
import { getUser } from "@/lib/auth";
import { useEffect, useState } from "react";

export default function PersonnelDashboard() {
  const [userName, setUserName] = useState<string>("");

  useEffect(() => {
    const user = getUser();
    setUserName(user?.full_name || user?.email || "");
  }, []);

  return (
    <RoleGuard allow={["admin", "manager", "employee"]}>
      <DashboardLayout title="Heptalink ERP - Personel Paneli">
        
        {/* Üst Karşılama Alanı */}
        <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between bg-gradient-to-r from-slate-900 to-indigo-950 p-8 rounded-2xl text-white shadow-lg">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Hoş geldin{userName ? `, ${userName}` : ""}</h2>
            <p className="text-indigo-100/80 mt-1">Vardiyan, izinlerin ve duyuruların tek bir merkezde.</p>
          </div>
          <div className="mt-4 md:mt-0 bg-white/10 backdrop-blur-md border border-white/20 p-4 rounded-xl flex items-center gap-3">
            <div className="bg-teal-400 w-2 h-2 rounded-full animate-pulse" />
            <span className="text-sm font-medium">Sistem Durumu: Aktif</span>
          </div>
        </div>

        {/* Hızlı Erişim Kartları */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Vardiyalar */}
          <Link href="/personnel?tab=shifts" className="group">
            <div className="h-full bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:border-indigo-200 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                <CalendarDays size={80} />
              </div>
              <div className="bg-indigo-50 text-indigo-600 p-3 rounded-xl w-fit mb-4 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                <CalendarDays size={24} />
              </div>
              <h3 className="text-lg font-bold text-gray-800">Vardiyalarım</h3>
              <p className="text-sm text-gray-500 mt-2 mb-4">Haftalık çalışma takvimi ve mesai saatlerini görüntüle.</p>
              <div className="flex items-center text-sm font-semibold text-indigo-600 gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                İncele <ArrowRight size={16} />
              </div>
            </div>
          </Link>

          {/* İzin Talebi */}
          <Link href="/personnel?tab=leaves" className="group">
            <div className="h-full bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:border-teal-200 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                <FileText size={80} />
              </div>
              <div className="bg-teal-50 text-teal-600 p-3 rounded-xl w-fit mb-4 group-hover:bg-teal-600 group-hover:text-white transition-colors">
                <FileText size={24} />
              </div>
              <h3 className="text-lg font-bold text-gray-800">İzin Yönetimi</h3>
              <p className="text-sm text-gray-500 mt-2 mb-4">Yeni izin talebi oluştur veya geçmiş izinlerini takip et.</p>
              <div className="flex items-center text-sm font-semibold text-teal-600 gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                Talep Oluştur <ArrowRight size={16} />
              </div>
            </div>
          </Link>

          {/* Profil */}
          <Link href="/personnel?tab=profile" className="group">
            <div className="h-full bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:border-slate-200 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                <UserCircle size={80} />
              </div>
              <div className="bg-slate-50 text-slate-600 p-3 rounded-xl w-fit mb-4 group-hover:bg-slate-600 group-hover:text-white transition-colors">
                <UserCircle size={24} />
              </div>
              <h3 className="text-lg font-bold text-gray-800">Profil Ayarları</h3>
              <p className="text-sm text-gray-500 mt-2 mb-4">Kişisel bilgilerini güncelle ve evraklarını yönet.</p>
              <div className="flex items-center text-sm font-semibold text-slate-600 gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                Düzenle <ArrowRight size={16} />
              </div>
            </div>
          </Link>

        </div>

        {/* Bilgilendirme Kutusu (Opsiyonel) */}
        <div className="mt-8 bg-amber-50 border border-amber-100 p-4 rounded-xl flex items-start gap-3">
          <Bell className="text-amber-600 shrink-0" size={20} />
          <div>
            <p className="text-sm font-medium text-amber-900">Yaklaşan Duyuru</p>
            <p className="text-sm text-amber-700/80">Yıllık envanter sayımı nedeniyle hafta sonu mesai planlaması yapılacaktır.</p>
          </div>
        </div>

      </DashboardLayout>
    </RoleGuard>
  );
}