"use client"; // Etkileşim için bu satır şart

import React, { useState } from 'react';
import { Users, ShieldAlert, Activity, UserPlus, MoreVertical, CheckCircle, XCircle, X, Save } from 'lucide-react';

export default function AdminDashboard() {
    // --- STATE YÖNETİMİ (Etkileşimler için) ---
    const [isModalOpen, setIsModalOpen] = useState(false); // Modal açık mı?
    const [notification, setNotification] = useState<string | null>(null); // Bildirim mesajı

    // Örnek Veriler
    const users = [
        { id: 1, name: 'Ahmet Yılmaz', role: 'Admin', email: 'ahmet@heptapus.com', status: 'Aktif' },
        { id: 2, name: 'Ayşe Demir', role: 'HR Manager', email: 'ayse@heptapus.com', status: 'Aktif' },
        { id: 3, name: 'Mehmet Kaya', role: 'Inventory Mgr', email: 'mehmet@heptapus.com', status: 'İzinli' },
        { id: 4, name: 'Zeynep Çelik', role: 'Accountant', email: 'zeynep@heptapus.com', status: 'Pasif' },
    ];

    // Fonksiyon: Yeni Kullanıcı Kaydet (Simülasyon)
    const handleSaveUser = () => {
        setIsModalOpen(false); // Modalı kapat
        setNotification("✅ Yeni kullanıcı başarıyla oluşturuldu!"); // Bildirim göster
        setTimeout(() => setNotification(null), 3000); // 3 saniye sonra bildirimi gizle
    };

    return (
        <div className="space-y-6 relative">

            {/* --- BİLDİRİM BALONCUĞU (TOAST) --- */}
            {notification && (
                <div className="fixed top-5 right-5 bg-green-600 text-white px-6 py-3 rounded-xl shadow-lg z-50 animate-bounce font-medium flex items-center gap-2">
                    <CheckCircle size={20} /> {notification}
                </div>
            )}

            {/* --- 1. ÜST BÖLÜM: KPI KARTLARI --- */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {/* Kart 1 */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4 hover:shadow-md transition">
                    <div className="p-3 bg-blue-50 rounded-xl text-blue-600">
                        <Users size={24} />
                    </div>
                    <div>
                        <p className="text-sm text-gray-500 font-medium">Toplam Kullanıcı</p>
                        <h3 className="text-2xl font-bold text-gray-800">42</h3>
                    </div>
                </div>

                {/* Kart 2 */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4 hover:shadow-md transition">
                    <div className="p-3 bg-green-50 rounded-xl text-green-600">
                        <Activity size={24} />
                    </div>
                    <div>
                        <p className="text-sm text-gray-500 font-medium">Sistem Sağlığı</p>
                        <h3 className="text-2xl font-bold text-gray-800">%99.9</h3>
                    </div>
                </div>

                {/* Kart 3 */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4 hover:shadow-md transition">
                    <div className="p-3 bg-orange-50 rounded-xl text-orange-600">
                        <ShieldAlert size={24} />
                    </div>
                    <div>
                        <p className="text-sm text-gray-500 font-medium">Güvenlik Uyarısı</p>
                        <h3 className="text-2xl font-bold text-gray-800">0</h3>
                    </div>
                </div>

                {/* Kart 4 (Aksiyon Kartı - TIKLANABİLİR) */}
                <div
                    onClick={() => setIsModalOpen(true)} // Tıklayınca modalı aç
                    className="bg-gradient-to-r from-blue-600 to-blue-500 p-6 rounded-2xl shadow-lg text-white flex items-center justify-between cursor-pointer hover:shadow-xl hover:scale-[1.02] transition active:scale-95"
                >
                    <div>
                        <p className="text-blue-100 font-medium text-sm">Hızlı İşlem</p>
                        <h3 className="text-xl font-bold">Yeni Kullanıcı</h3>
                    </div>
                    <div className="bg-white/20 p-2 rounded-lg">
                        <UserPlus size={24} />
                    </div>
                </div>
            </div>

            {/* --- 2. ORTA BÖLÜM: LİSTELER --- */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* Kullanıcı Tablosu */}
                <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden flex flex-col">
                    <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                        <h2 className="text-lg font-bold text-gray-800">Sistem Kullanıcıları</h2>
                        <button className="text-sm text-blue-600 font-medium hover:underline hover:bg-blue-50 px-3 py-1 rounded-lg transition">
                            Tümünü Gör
                        </button>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Kullanıcı</th>
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Rol</th>
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Durum</th>
                                    <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase">İşlem</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {users.map((user) => (
                                    <tr key={user.id} className="hover:bg-blue-50/30 transition group cursor-default">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-xs font-bold text-gray-600 group-hover:bg-blue-200 group-hover:text-blue-700 transition">
                                                    {user.name.charAt(0)}
                                                </div>
                                                <div>
                                                    <p className="text-sm font-medium text-gray-900">{user.name}</p>
                                                    <p className="text-xs text-gray-500">{user.email}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="px-3 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-600 border border-blue-100">
                                                {user.role}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2">
                                                {user.status === 'Aktif' ? (
                                                    <CheckCircle size={14} className="text-green-500" />
                                                ) : (
                                                    <XCircle size={14} className="text-red-500" />
                                                )}
                                                <span className={`text-sm ${user.status === 'Aktif' ? 'text-green-600' : 'text-gray-500'}`}>
                                                    {user.status}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <button className="text-gray-400 hover:text-gray-600 p-1 hover:bg-gray-100 rounded-full transition">
                                                <MoreVertical size={18} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Sistem Bildirimleri */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col h-full">
                    <h2 className="text-lg font-bold text-gray-800 mb-4">Sistem Bildirimleri</h2>
                    <div className="space-y-6 flex-1">
                        <div className="flex gap-4">
                            <div className="mt-1">
                                <div className="w-2 h-2 rounded-full bg-red-500 ring-4 ring-red-100 animate-pulse"></div>
                            </div>
                            <div>
                                <p className="text-sm font-medium text-gray-800">Başarısız Giriş Denemesi</p>
                                <p className="text-xs text-gray-500 mt-1">IP: 192.168.1.1 - 2 dakika önce</p>
                            </div>
                        </div>
                        <div className="flex gap-4">
                            <div className="mt-1">
                                <div className="w-2 h-2 rounded-full bg-blue-500 ring-4 ring-blue-100"></div>
                            </div>
                            <div>
                                <p className="text-sm font-medium text-gray-800">Yeni Kullanıcı Oluşturuldu</p>
                                <p className="text-xs text-gray-500 mt-1">Admin tarafından - 1 saat önce</p>
                            </div>
                        </div>
                        <div className="flex gap-4">
                            <div className="mt-1">
                                <div className="w-2 h-2 rounded-full bg-orange-500 ring-4 ring-orange-100"></div>
                            </div>
                            <div>
                                <p className="text-sm font-medium text-gray-800">DB Yedekleme Tamamlandı</p>
                                <p className="text-xs text-gray-500 mt-1">Sistem - 3 saat önce</p>
                            </div>
                        </div>
                    </div>

                    <button className="w-full mt-6 py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50 transition">
                        Tüm Logları İncele
                    </button>
                </div>
            </div>

            {/* --- POP-UP MODAL (YENİ KULLANICI) --- */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden transform scale-100 animate-in zoom-in-95 duration-200">

                        {/* Modal Header */}
                        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                            <h3 className="font-bold text-lg text-gray-800 flex items-center gap-2">
                                <UserPlus size={20} className="text-blue-600" /> Yeni Kullanıcı Ekle
                            </h3>
                            <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-red-500 hover:bg-red-50 p-1 rounded-full transition">
                                <X size={20} />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Ad Soyad</label>
                                <input type="text" className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 transition" placeholder="Örn: Ali Veli" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">E-posta</label>
                                <input type="email" className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 transition" placeholder="ali@heptapus.com" />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Rol (RBAC)</label>
                                    <select className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 bg-white">
                                        <option>Admin</option>
                                        <option>Manager</option>
                                        <option>Cashier</option>
                                        <option>Accountant</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Durum</label>
                                    <select className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 bg-white">
                                        <option>Aktif</option>
                                        <option>Pasif</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-3">
                            <button
                                onClick={() => setIsModalOpen(false)}
                                className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-200 transition"
                            >
                                İptal
                            </button>
                            <button
                                onClick={handleSaveUser}
                                className="px-4 py-2 rounded-lg text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-200 flex items-center gap-2 transition transform active:scale-95"
                            >
                                <Save size={16} /> Kaydet
                            </button>
                        </div>

                    </div>
                </div>
            )}

        </div>
    );
}