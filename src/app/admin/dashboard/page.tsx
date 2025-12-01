"use client";

import React, { useState } from "react";
import Link from "next/link";
import { UserPlus, X, Save, CheckCircle, Wrench } from "lucide-react";

export default function AdminDashboardPage() {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [notification, setNotification] = useState<string | null>(null);

    const handleSaveUser = () => {
        setIsModalOpen(false);
        setNotification("✅ Yeni kullanıcı başarıyla oluşturuldu!");
        setTimeout(() => setNotification(null), 3000);
    };

    return (
        <>
            {/* BİLDİRİM (TOAST) */}
            {notification && (
                <div className="fixed top-5 right-5 bg-green-600 text-white px-6 py-3 rounded-xl shadow-lg z-50 animate-bounce font-medium flex items-center gap-2">
                    <CheckCircle size={20} /> {notification}
                </div>
            )}

            {/* ÜST BAŞLIK VE AKSİYON BUTONU */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div>
                    <h2 className="text-xl font-bold text-gray-800">Sistem Özeti</h2>
                    <p className="text-sm text-gray-500">
                        Güncel durum ve performans göstergeleri.
                    </p>
                </div>

                {/* MODAL AÇAN BUTON BURADA */}
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-lg shadow-blue-200 flex items-center gap-2 transition transform active:scale-95"
                >
                    <UserPlus size={18} /> Yeni Kullanıcı Ekle
                </button>
            </div>

            {/* KPI KARTLARI */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                {/* 1. Finansal Özet */}
                <div className="bg-gradient-to-br from-blue-600 to-blue-800 text-white p-6 rounded-xl shadow-lg">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-blue-100 text-sm font-medium mb-1">
                                Toplam Ciro (Ay)
                            </p>
                            <h3 className="text-3xl font-bold">₺450.000</h3>
                        </div>
                        <span className="bg-white/20 p-2 rounded-lg text-xl">💰</span>
                    </div>
                    <p className="text-blue-200 text-xs mt-4">
                        + Geçen aya göre %12 artış
                    </p>
                </div>

                {/* 2. Personel Özeti */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-gray-500 text-sm font-medium mb-1">
                                Aktif Personel
                            </p>
                            <h3 className="text-3xl font-bold text-gray-800">
                                42
                                <span className="text-sm text-gray-400 font-normal">/45</span>
                            </h3>
                        </div>
                        <span className="bg-orange-100 text-orange-600 p-2 rounded-lg text-xl">
                            👥
                        </span>
                    </div>
                    <div className="mt-4 flex gap-2">
                        <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">
                            12 Vardiyada
                        </span>
                        <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded">
                            3 İzinli
                        </span>
                    </div>
                </div>

                {/* 3. Stok Uyarısı */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 border-l-4 border-l-red-500">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-gray-500 text-sm font-medium mb-1">
                                Kritik Stok
                            </p>
                            <h3 className="text-3xl font-bold text-red-600">
                                5{" "}
                                <span className="text-sm text-gray-400 font-normal">Ürün</span>
                            </h3>
                        </div>
                        <span className="bg-red-100 text-red-600 p-2 rounded-lg text-xl">
                            ⚠️
                        </span>
                    </div>
                    <p className="text-gray-400 text-xs mt-4">
                        Acil sipariş oluşturulmalı
                    </p>
                </div>

                {/* 4. Bekleyen Arıza */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-gray-500 text-sm font-medium mb-1">
                                Bekleyen Arıza
                            </p>
                            <h3 className="text-3xl font-bold text-gray-800">2</h3>
                        </div>
                        <span className="bg-purple-100 text-purple-600 p-2 rounded-lg">
                            <Wrench size={24} />
                        </span>
                    </div>
                    <p className="text-gray-400 text-xs mt-4">Bakım ekibi atandı</p>
                </div>
            </div>

            {/* HIZLI ERİŞİM MODÜLLERİ */}
            <h2 className="text-lg font-semibold text-gray-800 mb-4">
                Hızlı Erişim Modülleri
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Link href="/personnel" className="group block">
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md hover:border-blue-300 transition cursor-pointer h-full">
                        <div className="h-12 w-12 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform">
                            👔
                        </div>
                        <h3 className="text-xl font-bold text-gray-800 mb-2">
                            Personel Yönetimi
                        </h3>
                        <p className="text-gray-500 text-sm">
                            Çalışan listesi, vardiya planlama.
                        </p>
                    </div>
                </Link>

                <Link href="/inventory" className="group block">
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md hover:border-indigo-300 transition cursor-pointer h-full">
                        <div className="h-12 w-12 bg-indigo-100 text-indigo-600 rounded-lg flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform">
                            📦
                        </div>
                        <h3 className="text-xl font-bold text-gray-800 mb-2">
                            Varlık & Stok
                        </h3>
                        <p className="text-gray-500 text-sm">
                            Ürün stok takibi, demirbaş.
                        </p>
                    </div>
                </Link>

                <Link href="/sales" className="group block">
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md hover:border-orange-300 transition cursor-pointer h-full">
                        <div className="h-12 w-12 bg-orange-100 text-orange-600 rounded-lg flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform">
                            🛒
                        </div>
                        <h3 className="text-xl font-bold text-gray-800 mb-2">
                            Satış & POS
                        </h3>
                        <p className="text-gray-500 text-sm">
                            Hızlı satış, faturalandırma.
                        </p>
                    </div>
                </Link>

                <Link href="/quality" className="group block">
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md hover:border-purple-300 transition cursor-pointer h-full">
                        <div className="h-12 w-12 bg-purple-100 text-purple-600 rounded-lg flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform">
                            🔬
                        </div>
                        <h3 className="text-xl font-bold text-gray-800 mb-2">
                            Kalite Kontrol
                        </h3>
                        <p className="text-gray-500 text-sm">
                            Giriş kalite, checklistler.
                        </p>
                    </div>
                </Link>

                <Link href="/accounting" className="group block">
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md hover:border-green-300 transition cursor-pointer h-full">
                        <div className="h-12 w-12 bg-green-100 text-green-600 rounded-lg flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform">
                            💸
                        </div>
                        <h3 className="text-xl font-bold text-gray-800 mb-2">Muhasebe</h3>
                        <p className="text-gray-500 text-sm">Gelir-gider, raporlama.</p>
                    </div>
                </Link>
            </div>

            {/* SON AKTİVİTELER */}
            <div className="mt-8 bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">
                    Son Sistem Aktiviteleri
                </h3>
                <div className="space-y-4">
                    {[
                        {
                            time: "10:42",
                            user: "Ahmet Y.",
                            action: "Stok Girişi Yaptı",
                            detail: "Laptop Dell (5 Adet)",
                            type: "success",
                        },
                        {
                            time: "09:15",
                            user: "Ayşe D.",
                            action: "Fatura Oluşturdu",
                            detail: "FTR-2025-001",
                            type: "info",
                        },
                        {
                            time: "08:30",
                            user: "Sistem",
                            action: "Kritik Stok Uyarısı",
                            detail: "Vida M5 stok seviyesi düşük",
                            type: "warning",
                        },
                    ].map((log, i) => (
                        <div
                            key={i}
                            className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0"
                        >
                            <div className="flex items-center gap-4">
                                <span className="text-sm text-gray-400 font-mono">
                                    {log.time}
                                </span>
                                <div>
                                    <p className="text-sm font-medium text-gray-800">
                                        <span className="font-bold">{log.user}</span>{" "}
                                        {log.action}
                                    </p>
                                    <p className="text-xs text-gray-500">{log.detail}</p>
                                </div>
                            </div>
                            <span
                                className={`h-2 w-2 rounded-full ${log.type === "success"
                                        ? "bg-green-500"
                                        : log.type === "warning"
                                            ? "bg-red-500"
                                            : "bg-blue-500"
                                    }`}
                            ></span>
                        </div>
                    ))}
                </div>
            </div>

            {/* MODAL (YENİ KULLANICI) */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden transform scale-100 animate-in zoom-in-95 duration-200">
                        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                            <h3 className="font-bold text-lg text-gray-800 flex items-center gap-2">
                                <UserPlus size={20} className="text-blue-600" /> Yeni Kullanıcı
                                Ekle
                            </h3>
                            <button
                                onClick={() => setIsModalOpen(false)}
                                className="text-gray-400 hover:text-red-500 hover:bg-red-50 p-1 rounded-full transition"
                            >
                                <X size={20} />
                            </button>
                        </div>
                        <div className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Ad Soyad
                                </label>
                                <input
                                    type="text"
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 transition"
                                    placeholder="Örn: Ali Veli"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    E-posta
                                </label>
                                <input
                                    type="email"
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 transition"
                                    placeholder="ali@heptapus.com"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Rol
                                    </label>
                                    <select className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 bg-white">
                                        <option>Admin</option>
                                        <option>Manager</option>
                                        <option>Cashier</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Durum
                                    </label>
                                    <select className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 bg-white">
                                        <option>Aktif</option>
                                        <option>Pasif</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-3">
                            <button
                                onClick={() => setIsModalOpen(false)}
                                className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-200 transition"
                            >
                                İptal
                            </button>
                            <button
                                onClick={handleSaveUser}
                                className="px-4 py-2 rounded-lg text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-lg flex items-center gap-2"
                            >
                                <Save size={16} /> Kaydet
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
