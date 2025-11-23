"use client";

import React, { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import {
    ClipboardCheck, CheckCircle, XCircle, AlertTriangle,
    Search, FileText, Microscope, BarChart3,
    Clock, Upload, Save, Check, X, Plus, Activity, Calendar, ArrowUpRight
} from 'lucide-react';

// --- TİP TANIMLARI ---
type QCStatus = "Bekliyor" | "İnceleniyor" | "Onaylandı" | "Reddedildi";

type Inspection = {
    id: string;
    productName: string;
    supplier: string;
    type: "Giriş Kontrol" | "Üretim Kontrol";
    date: string;
    inspector: string;
    status: QCStatus;
    batchNo: string;
};

// --- MOCK VERİLER ---
const initialInspections: Inspection[] = [
    { id: "QC-2025-089", productName: "Çelik Levha 5mm", supplier: "Demir Çelik A.Ş.", type: "Giriş Kontrol", date: "2025-11-23", inspector: "Ahmet Y.", status: "İnceleniyor", batchNo: "2391-A" },
    { id: "QC-2025-088", productName: "Vida M5x20", supplier: "Vida Dünyası", type: "Giriş Kontrol", date: "2025-11-23", inspector: "Ahmet Y.", status: "Bekliyor", batchNo: "2391-B" },
    { id: "QC-2025-087", productName: "Montaj Hattı B", supplier: "Dahili Üretim", type: "Üretim Kontrol", date: "2025-11-22", inspector: "Zeynep K.", status: "Onaylandı", batchNo: "PRD-112" },
    { id: "QC-2025-086", productName: "Motor Gövdesi", supplier: "Döküm Sanayi", type: "Giriş Kontrol", date: "2025-11-22", inspector: "Ali V.", status: "Reddedildi", batchNo: "2390-C" },
];

// --- YARDIMCI FONKSİYONLAR ---
function getStatusBadge(status: QCStatus) {
    switch (status) {
        case "Onaylandı": return "bg-green-100 text-green-700 border border-green-200 flex items-center gap-1";
        case "Reddedildi": return "bg-red-100 text-red-700 border border-red-200 flex items-center gap-1";
        case "İnceleniyor": return "bg-blue-100 text-blue-700 border border-blue-200 flex items-center gap-1";
        default: return "bg-orange-50 text-orange-600 border border-orange-200 flex items-center gap-1";
    }
}

function getStatusIcon(status: QCStatus) {
    switch (status) {
        case "Onaylandı": return <CheckCircle size={10} />;
        case "Reddedildi": return <XCircle size={10} />;
        case "İnceleniyor": return <Microscope size={10} />;
        default: return <Clock size={10} />;
    }
}

export default function QualityPage() {
    // --- STATE ---
    const [activeTab, setActiveTab] = useState<"INCOMING" | "PROCESS" | "REPORTS">("INCOMING");
    const [inspections, setInspections] = useState<Inspection[]>(initialInspections);
    const [selectedId, setSelectedId] = useState<string>("QC-2025-089");
    const [notification, setNotification] = useState<string | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false); // Modal State

    // Checklist State
    const [checklist, setChecklist] = useState({
        visual: "Uygun",
        thickness: "5.02",
        hardness: "42",
        packaging: "Uygun"
    });

    const selectedInspection = inspections.find(i => i.id === selectedId) || inspections[0];

    // --- FONKSİYONLAR ---
    const showNotification = (msg: string) => {
        setNotification(msg);
        setTimeout(() => setNotification(null), 3000);
    };

    const handleStatusUpdate = (newStatus: QCStatus) => {
        setInspections(prev => prev.map(item => item.id === selectedId ? { ...item, status: newStatus } : item));
        if (newStatus === "Onaylandı") showNotification(`✅ ${selectedId} onaylandı.`);
        else if (newStatus === "Reddedildi") showNotification(`🚫 ${selectedId} reddedildi.`);
    };

    const handleCreateRecord = () => {
        setIsModalOpen(false);
        showNotification("📝 Yeni kalite kaydı oluşturuldu.");
    };

    return (
        <DashboardLayout title="Kalite Kontrol Yönetimi">

            {/* BİLDİRİM */}
            {notification && (
                <div className="fixed top-5 right-5 bg-slate-800 text-white px-6 py-3 rounded-xl shadow-xl z-50 animate-bounce font-medium flex items-center gap-2 border border-slate-700">
                    <CheckCircle size={20} className="text-green-400" /> {notification}
                </div>
            )}

            {/* YENİ KAYIT MODALI */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden scale-100 animate-in zoom-in-95">
                        <div className="bg-purple-600 p-6 text-white flex justify-between items-center">
                            <h3 className="text-lg font-bold flex items-center gap-2"><Plus size={20} /> Yeni Kalite Kaydı</h3>
                            <button onClick={() => setIsModalOpen(false)} className="text-white/80 hover:text-white"><X size={20} /></button>
                        </div>
                        <div className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Denetim Tipi</label>
                                <select className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-purple-500 bg-white">
                                    <option>Giriş Kalite Kontrol</option>
                                    <option>Üretim Süreç Kontrol</option>
                                    <option>Final Kontrol</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Ürün / Hammadde</label>
                                <input className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-purple-500" placeholder="Örn: Çelik Levha" />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Parti / Lot No</label>
                                    <input className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-purple-500" placeholder="LOT-123" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Tedarikçi</label>
                                    <input className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-purple-500" placeholder="Firma Adı" />
                                </div>
                            </div>
                            <button onClick={handleCreateRecord} className="w-full bg-purple-600 hover:bg-purple-700 text-white py-3 rounded-xl font-bold transition shadow-lg mt-2">
                                Kaydı Başlat
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* HEADER & TABLAR */}
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                        <Microscope className="text-purple-600" /> Kalite Modülü
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">Giriş kalite, üretim süreç kontrolü ve laboratuvar analizleri.</p>
                </div>

                <div className="inline-flex items-center gap-2 rounded-xl bg-white p-1.5 border border-gray-200 shadow-sm">
                    <button onClick={() => setActiveTab("INCOMING")} className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition ${activeTab === "INCOMING" ? "bg-purple-50 text-purple-700 border border-purple-100" : "text-gray-500 hover:text-gray-800 hover:bg-gray-50"}`}>
                        <ClipboardCheck size={16} /> Giriş Kontrol
                    </button>
                    <button onClick={() => setActiveTab("PROCESS")} className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition ${activeTab === "PROCESS" ? "bg-purple-50 text-purple-700 border border-purple-100" : "text-gray-500 hover:text-gray-800 hover:bg-gray-50"}`}>
                        <Activity size={16} /> Üretim Kontrol
                    </button>
                    <button onClick={() => setActiveTab("REPORTS")} className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition ${activeTab === "REPORTS" ? "bg-purple-50 text-purple-700 border border-purple-100" : "text-gray-500 hover:text-gray-800 hover:bg-gray-50"}`}>
                        <BarChart3 size={16} /> Analiz & Rapor
                    </button>
                </div>
            </div>

            {/* KPI KARTLARI */}
            <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-4">
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-start justify-between">
                    <div><p className="text-xs font-bold uppercase text-gray-400">Günlük Denetim</p><h3 className="mt-1 text-2xl font-bold text-gray-900">12</h3></div>
                    <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><ClipboardCheck size={20} /></div>
                </div>
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-start justify-between">
                    <div><p className="text-xs font-bold uppercase text-gray-400">Onay Oranı</p><h3 className="mt-1 text-2xl font-bold text-gray-900">%92.4</h3></div>
                    <div className="p-2 bg-green-50 text-green-600 rounded-lg"><CheckCircle size={20} /></div>
                </div>
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-start justify-between">
                    <div><p className="text-xs font-bold uppercase text-gray-400">Reddedilen</p><h3 className="mt-1 text-2xl font-bold text-gray-900">3</h3></div>
                    <div className="p-2 bg-red-50 text-red-600 rounded-lg"><XCircle size={20} /></div>
                </div>
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-start justify-between">
                    <div><p className="text-xs font-bold uppercase text-gray-400">Bekleyen Numune</p><h3 className="mt-1 text-2xl font-bold text-gray-900">5</h3></div>
                    <div className="p-2 bg-orange-50 text-orange-600 rounded-lg"><Clock size={20} /></div>
                </div>
            </div>

            {/* --- 1. GİRİŞ KONTROL SEKMESİ --- */}
            {activeTab === "INCOMING" && (
                <div className="grid gap-6 lg:grid-cols-[1.2fr,2fr] animate-in fade-in slide-in-from-bottom-2">
                    {/* SOL: LİSTE */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 flex flex-col h-[650px]">
                        <div className="p-4 border-b border-gray-100 flex justify-between items-center">
                            <h2 className="text-sm font-bold text-gray-800">Denetim İş Listesi</h2>
                            <button onClick={() => setIsModalOpen(true)} className="text-xs bg-gray-100 hover:bg-purple-100 hover:text-purple-700 px-3 py-1 rounded-lg text-gray-600 font-bold transition flex items-center gap-1">
                                <Plus size={12} /> Yeni Kayıt
                            </button>
                        </div>
                        <div className="p-3 border-b border-gray-100">
                            <div className="relative">
                                <Search className="absolute left-3 top-2.5 text-gray-400" size={16} />
                                <input className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-9 pr-3 py-2 text-sm outline-none focus:ring-2 focus:ring-purple-100" placeholder="İş emri ara..." />
                            </div>
                        </div>
                        <div className="overflow-y-auto flex-1 p-2 space-y-2">
                            {inspections.map((insp) => (
                                <div key={insp.id} onClick={() => setSelectedId(insp.id)} className={`p-3 rounded-xl cursor-pointer border transition-all ${selectedId === insp.id ? "bg-purple-50 border-purple-200 shadow-sm ring-1 ring-purple-200" : "bg-white border-transparent hover:bg-gray-50 hover:border-gray-200"}`}>
                                    <div className="flex justify-between items-start mb-1">
                                        <span className={`text-xs font-mono font-medium ${selectedId === insp.id ? "text-purple-700" : "text-gray-500"}`}>{insp.id}</span>
                                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${getStatusBadge(insp.status)}`}>{getStatusIcon(insp.status)} {insp.status}</span>
                                    </div>
                                    <h3 className="text-sm font-bold text-gray-800">{insp.productName}</h3>
                                    <div className="flex justify-between items-center mt-2 text-xs text-gray-500"><span>{insp.supplier}</span><span>{insp.date}</span></div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* SAĞ: FORM */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 flex flex-col h-[650px] overflow-y-auto relative">
                        <div className="flex justify-between items-start border-b border-gray-100 pb-6 mb-6">
                            <div>
                                <div className="flex items-center gap-3 mb-1">
                                    <h2 className="text-xl font-bold text-gray-900">{selectedInspection.productName}</h2>
                                    <span className="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded border border-gray-200 font-mono">Parti: {selectedInspection.batchNo}</span>
                                </div>
                                <p className="text-sm text-gray-500 flex items-center gap-2"><FileText size={14} /> Tedarikçi: <span className="font-medium text-gray-800">{selectedInspection.supplier}</span></p>
                            </div>
                            <div className="text-right"><span className={`px-3 py-1 rounded-full text-sm font-bold ${getStatusBadge(selectedInspection.status)}`}>{selectedInspection.status}</span></div>
                        </div>

                        <div className="mb-6">
                            <h3 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2"><ClipboardCheck size={16} className="text-purple-600" /> Kontrol Parametreleri</h3>
                            <div className="border border-gray-200 rounded-xl overflow-hidden">
                                <table className="w-full text-sm">
                                    <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
                                        <tr><th className="px-4 py-3 text-left">Kriter</th><th className="px-4 py-3 text-left">Referans</th><th className="px-4 py-3 text-left">Ölçülen</th><th className="px-4 py-3 text-center">Durum</th></tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        <tr className="hover:bg-gray-50">
                                            <td className="px-4 py-3 font-medium">Görsel Kontrol</td><td className="px-4 py-3 text-gray-500">Kusursuz</td>
                                            <td className="px-4 py-3"><select className="border border-gray-300 rounded px-2 py-1 text-xs bg-white outline-none" value={checklist.visual} onChange={(e) => setChecklist({ ...checklist, visual: e.target.value })}><option>Uygun</option><option>Uygun Değil</option></select></td>
                                            <td className="px-4 py-3 text-center">{checklist.visual === "Uygun" ? <CheckCircle size={16} className="text-green-500 inline" /> : <XCircle size={16} className="text-red-500 inline" />}</td>
                                        </tr>
                                        <tr className="hover:bg-gray-50">
                                            <td className="px-4 py-3 font-medium">Kalınlık</td><td className="px-4 py-3 text-gray-500">5.00 ±0.1</td>
                                            <td className="px-4 py-3"><input className="border border-gray-300 rounded px-2 py-1 text-xs w-20 outline-none" value={checklist.thickness} onChange={(e) => setChecklist({ ...checklist, thickness: e.target.value })} /> mm</td>
                                            <td className="px-4 py-3 text-center"><CheckCircle size={16} className="text-green-500 inline" /></td>
                                        </tr>
                                        <tr className="hover:bg-gray-50 bg-red-50/30">
                                            <td className="px-4 py-3 font-medium">Sertlik (HRC)</td><td className="px-4 py-3 text-gray-500">Min 45</td>
                                            <td className="px-4 py-3"><input className="border border-red-300 text-red-600 font-bold rounded px-2 py-1 text-xs w-20 outline-none" value={checklist.hardness} onChange={(e) => setChecklist({ ...checklist, hardness: e.target.value })} /> HRC</td>
                                            <td className="px-4 py-3 text-center"><XCircle size={16} className="text-red-500 inline" /></td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 mb-6">
                            <div><label className="block text-xs font-semibold text-gray-500 mb-2">Notlar</label><textarea className="w-full border border-gray-300 rounded-xl p-3 text-sm h-24 outline-none resize-none" defaultValue="Sertlik değeri limit altı. Üretim onayı ile şartlı kabul."></textarea></div>
                            <div><label className="block text-xs font-semibold text-gray-500 mb-2">Ek Dosyalar</label><div onClick={() => showNotification("📄 Rapor.pdf yüklendi")} className="border border-dashed border-gray-300 rounded-xl h-24 flex flex-col items-center justify-center text-gray-400 bg-gray-50 hover:bg-purple-50 hover:border-purple-300 cursor-pointer transition"><Upload size={20} /><span className="text-xs mt-1">Dosya Yükle</span></div></div>
                        </div>

                        <div className="mt-auto pt-4 border-t border-gray-100 flex justify-end gap-3">
                            <button className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-600 text-sm font-semibold hover:bg-gray-50 flex items-center gap-2 transition"><Save size={16} /> Taslak</button>
                            <button onClick={() => handleStatusUpdate("Reddedildi")} className="px-5 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-bold flex items-center gap-2 transition shadow-lg shadow-red-100 active:scale-95"><XCircle size={18} /> Reddet</button>
                            <button onClick={() => handleStatusUpdate("Onaylandı")} className="px-5 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-sm font-bold flex items-center gap-2 transition shadow-lg shadow-green-100 active:scale-95"><CheckCircle size={18} /> Onayla & Stokla</button>
                        </div>
                    </div>
                </div>
            )}

            {/* --- 2. ÜRETİM KONTROL SEKMESİ (YENİ EKLENDİ) --- */}
            {activeTab === "PROCESS" && (
                <div className="grid gap-6 lg:grid-cols-3 animate-in fade-in slide-in-from-bottom-2">
                    {/* HAT 1 */}
                    <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm">
                        <div className="flex justify-between items-start mb-4">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-green-100 text-green-600 rounded-lg"><Activity size={20} /></div>
                                <div>
                                    <h3 className="font-bold text-gray-800">Hat A - Montaj</h3>
                                    <p className="text-xs text-green-600 font-medium flex items-center gap-1">● Üretim Devam Ediyor</p>
                                </div>
                            </div>
                            <span className="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded font-mono">PO-9921</span>
                        </div>
                        <div className="space-y-3 mb-6">
                            <div className="flex justify-between text-sm border-b border-gray-50 pb-2">
                                <span className="text-gray-500">Ürün</span>
                                <span className="font-medium">Vana Gövdesi</span>
                            </div>
                            <div className="flex justify-between text-sm border-b border-gray-50 pb-2">
                                <span className="text-gray-500">Operatör</span>
                                <span className="font-medium">Mehmet K.</span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="text-gray-500">Son Kontrol</span>
                                <span className="font-medium">10:45 (Uygun)</span>
                            </div>
                        </div>
                        <button className="w-full border border-purple-500 text-purple-600 py-2 rounded-lg text-sm font-bold hover:bg-purple-50 transition">Kontrol Kaydı Gir</button>
                    </div>

                    {/* HAT 2 */}
                    <div className="bg-white p-5 rounded-2xl border border-red-200 shadow-sm relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-1 h-full bg-red-500"></div>
                        <div className="flex justify-between items-start mb-4">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-red-100 text-red-600 rounded-lg"><AlertTriangle size={20} /></div>
                                <div>
                                    <h3 className="font-bold text-gray-800">Hat B - Pres</h3>
                                    <p className="text-xs text-red-600 font-medium flex items-center gap-1">● Durduruldu (Kalite Red)</p>
                                </div>
                            </div>
                            <span className="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded font-mono">PO-9922</span>
                        </div>
                        <p className="text-sm text-gray-600 mb-4 bg-red-50 p-3 rounded-lg border border-red-100">
                            <span className="font-bold">Sebep:</span> Basınç değeri tolerans dışı (120 bar). Bakım bekleniyor.
                        </p>
                        <button className="w-full bg-red-600 text-white py-2 rounded-lg text-sm font-bold hover:bg-red-700 transition shadow-lg shadow-red-100">Yeniden Başlatma Onayı</button>
                    </div>

                    {/* HAT 3 */}
                    <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm opacity-75">
                        <div className="flex justify-between items-start mb-4">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-gray-100 text-gray-500 rounded-lg"><Clock size={20} /></div>
                                <div>
                                    <h3 className="font-bold text-gray-800">Hat C - Boya</h3>
                                    <p className="text-xs text-gray-500 font-medium flex items-center gap-1">○ Beklemede</p>
                                </div>
                            </div>
                        </div>
                        <div className="h-24 flex items-center justify-center text-sm text-gray-400 italic">
                            Aktif iş emri yok
                        </div>
                    </div>
                </div>
            )}

            {/* --- 3. ANALİZ & RAPOR SEKMESİ (YENİ EKLENDİ) --- */}
            {activeTab === "REPORTS" && (
                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2">

                    {/* ÜST GRAFİK ALANI (CSS BAR CHART) */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="font-bold text-gray-800">Hata Trendi (Son 7 Gün)</h3>
                                <button className="text-xs text-purple-600 border border-purple-200 px-2 py-1 rounded bg-purple-50">Detaylı Rapor</button>
                            </div>
                            <div className="flex items-end gap-4 h-48 border-b border-gray-200 pb-2 px-2">
                                {[4, 2, 7, 3, 5, 1, 3].map((val, i) => (
                                    <div key={i} className="flex-1 flex flex-col justify-end items-center gap-2 group">
                                        <span className="text-xs text-gray-500 opacity-0 group-hover:opacity-100 transition">{val}</span>
                                        <div className="w-full bg-purple-500 rounded-t-md hover:bg-purple-600 transition relative group" style={{ height: `${val * 10}%` }}></div>
                                        <span className="text-xs text-gray-400">G{i + 1}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
                            <h3 className="font-bold text-gray-800 mb-6">Hata Dağılımı (Pareto)</h3>
                            <div className="space-y-4">
                                {[
                                    { label: "Ölçüsel Hata", val: 45, color: "bg-red-500" },
                                    { label: "Yüzey Kusuru", val: 30, color: "bg-orange-500" },
                                    { label: "Eksik Parça", val: 15, color: "bg-yellow-500" },
                                    { label: "Diğer", val: 10, color: "bg-blue-500" }
                                ].map((item, i) => (
                                    <div key={i}>
                                        <div className="flex justify-between text-sm mb-1">
                                            <span className="text-gray-600">{item.label}</span>
                                            <span className="font-bold text-gray-800">%{item.val}</span>
                                        </div>
                                        <div className="w-full bg-gray-100 rounded-full h-2">
                                            <div className={`h-2 rounded-full ${item.color}`} style={{ width: `${item.val}%` }}></div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* TEDARİKÇİ PERFORMANS TABLOSU */}
                    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                        <div className="p-5 border-b border-gray-100">
                            <h3 className="font-bold text-gray-800">Tedarikçi Kalite Puanları</h3>
                        </div>
                        <table className="w-full text-sm text-left">
                            <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
                                <tr>
                                    <th className="px-6 py-3">Tedarikçi</th>
                                    <th className="px-6 py-3">Toplam Parti</th>
                                    <th className="px-6 py-3">Red Oranı</th>
                                    <th className="px-6 py-3">Puan</th>
                                    <th className="px-6 py-3 text-right">Detay</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {[
                                    { name: "Demir Çelik A.Ş.", total: 45, reject: "%2.1", score: 96, grade: "A" },
                                    { name: "Vida Dünyası", total: 120, reject: "%5.4", score: 88, grade: "B" },
                                    { name: "Plastik Kalıp Ltd.", total: 30, reject: "%0.0", score: 100, grade: "A+" },
                                    { name: "Döküm Sanayi", total: 12, reject: "%12.5", score: 74, grade: "C" },
                                ].map((sup, i) => (
                                    <tr key={i} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 font-medium text-gray-800">{sup.name}</td>
                                        <td className="px-6 py-4">{sup.total}</td>
                                        <td className="px-6 py-4 text-red-600">{sup.reject}</td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2">
                                                <div className="w-16 bg-gray-200 rounded-full h-1.5">
                                                    <div className={`h-1.5 rounded-full ${sup.score > 90 ? 'bg-green-500' : sup.score > 80 ? 'bg-blue-500' : 'bg-orange-500'}`} style={{ width: `${sup.score}%` }}></div>
                                                </div>
                                                <span className="font-bold">{sup.score}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <button className="text-gray-400 hover:text-purple-600"><ArrowUpRight size={18} /></button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

        </DashboardLayout>
    );
}