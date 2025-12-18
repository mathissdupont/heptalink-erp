"use client";

import React, { useState,useEffect,useRef } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import {
    ClipboardCheck, CheckCircle, XCircle, AlertTriangle,
    Search, FileText, Microscope, BarChart3,
    Clock, Upload, Save, Check, X, Plus, Activity, Calendar, ArrowUpRight
} from 'lucide-react';
import { useRouter } from "next/navigation";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:5000";

const getToken = () => {
  if (typeof window === "undefined") return null;
  return (
    localStorage.getItem("token") ||
    localStorage.getItem("admin_token") ||
    localStorage.getItem("access_token")
  );
};

const fetchWithAuth = async (url: string, init: RequestInit = {}) => {
  const token = getToken();
  if (!token) throw new Error("Not authenticated");

  const res = await fetch(url, {
    ...init,
    headers: {
      ...(init.headers || {}),
      Authorization: `Bearer ${token}`,
    } as HeadersInit,
  });

  if (res.status === 401) throw new Error("Not authenticated");
  return res;
};

// --- TİP TANIMLARI ---
type QCStatus = "Bekliyor" | "İnceleniyor" | "Onaylandı" | "Reddedildi";

type ChecklistItem = {
    visual: string;
    thickness: string;
    hardness: string;
    packaging: string;
};

type Inspection = {
    id: string;
    productName: string;
    supplier: string;
    type: "Giriş Kontrol" | "Üretim Kontrol";
    date: string;
    inspector: string;
    status: QCStatus;
    batchNo: string;
    checklist?: ChecklistItem; // <-- YENİ: Backend'den gelirse diye
    notes?: string;            // <-- YENİ: Backend'den gelirse diye
};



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
    const router = useRouter();
    // --- STATE ---
    const [activeTab, setActiveTab] = useState<"INCOMING" | "PROCESS" | "REPORTS">("INCOMING");
    const [inspections, setInspections] = useState<Inspection[]>([]);
    const [isDraftSaving, setIsDraftSaving] = useState(false);
    const [loading, setLoading] = useState(true);
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const [attachments, setAttachments] = useState<{ name: string; size: number }[]>([]);
    const [uploading, setUploading] = useState(false);
    const total = inspections.length;
    const processInspections = inspections.filter(i => i.type === "Üretim Kontrol");
    const approved = inspections.filter(i => i.status === "Onaylandı").length;
    const rejected = inspections.filter(i => i.status === "Reddedildi").length;
    const pending = inspections.filter(i => i.status === "Bekliyor").length;
    const inProgress = inspections.filter(i => i.status === "İnceleniyor").length;
    const [selectedId, setSelectedId] = useState<string>("");
    const [searchTerm, setSearchTerm] = useState("");



    // --- FİLTRELEME MANTIĞI (YENİ) ---
    const filteredInspections = inspections.filter(item => {
        const matchesSearch = 
            item.productName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            item.batchNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
            item.supplier.toLowerCase().includes(searchTerm.toLowerCase());

        if (activeTab === "INCOMING") {
            return item.type === "Giriş Kontrol" && matchesSearch;
        }
        if (activeTab === "PROCESS") {
            return item.type === "Üretim Kontrol" && matchesSearch;
        }
        return false; // Rapor ekranı için listeyi kullanmıyoruz
    });

// SEÇİLEN KAYDIN DETAYLARINI DOLDUR (DÜZELTİLDİ)
    useEffect(() => {
        if (!selectedId) return;

        const currentInsp = inspections.find(i => i.id === selectedId);
        
        if (currentInsp) {
            // Varsa kayıttaki notu, yoksa boş getir
            setNotes(currentInsp.notes || "");
            
            // Varsa kayıttaki değerleri, yoksa varsayılanı getir
            setChecklist(currentInsp.checklist || {
                visual: "Uygun",
                thickness: "", // Varsayılanı boş bırak ki kullanıcı kendi girsin
                hardness: "",
                packaging: "Uygun"
            });
            
            // Not: Dosyalar için backend'e ayrı istek atmak gerekebilir, şimdilik sıfırlıyoruz.
            setAttachments([]); 
        }
    }, [selectedId, inspections]);

    const approvalRate = total > 0 ? ((approved / total) * 100).toFixed(1) : "0.0";

    const lastNDaysCounts = (n: number) => {
        const today = new Date();
        const days: { label: string; count: number; dateKey: string }[] = [];

        for (let i = n - 1; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(today.getDate() - i);
            const dateKey = d.toISOString().slice(0, 10); // YYYY-MM-DD
            days.push({ label: dateKey.slice(5), count: 0, dateKey });
        }

        for (const insp of inspections) {
            const idx = days.findIndex(x => x.dateKey === insp.date);
            if (idx >= 0) days[idx].count += 1;
        }

        return days;
        };

        const trend = lastNDaysCounts(7);
        const maxTrend = Math.max(1, ...trend.map(t => t.count));



    const dist = [
    { label: "Reddedildi", val: rejected },
    { label: "Bekliyor", val: pending },
    { label: "İnceleniyor", val: inProgress },
    { label: "Onaylandı", val: approved },
    ].filter(x => x.val > 0);

    const distTotal = dist.reduce((s, x) => s + x.val, 0) || 1;

    const distPct = dist
    .map(x => ({ ...x, pct: Math.round((x.val / distTotal) * 100) }))
    .sort((a, b) => b.pct - a.pct);
    type SupplierStat = {
    name: string;
    total: number;
    rejected: number;
    rejectRate: number;
    score: number;
    };

    const supplierStats: SupplierStat[] = (() => {
    const map = new Map<string, { total: number; rejected: number }>();

    for (const insp of inspections) {
        const key = insp.supplier || "Bilinmeyen";
        const cur = map.get(key) ?? { total: 0, rejected: 0 };
        cur.total += 1;
        if (insp.status === "Reddedildi") cur.rejected += 1;
        map.set(key, cur);
    }

    return Array.from(map.entries())
        .map(([name, v]) => {
        const rejectRate = v.total > 0 ? (v.rejected / v.total) * 100 : 0;
        const score = Math.max(0, Math.round(100 - rejectRate * 2)); // basit skor
        return { name, total: v.total, rejected: v.rejected, rejectRate, score };
        })
        .sort((a, b) => b.score - a.score);
    })();
    


    const loadInspections = async () => {
    setLoading(true);
    try {
        const res = await fetchWithAuth(`${API_BASE}/api/quality/inspections`, { cache: "no-store" });
        if (!res.ok) {
        const t = await res.text();
        throw new Error(`HTTP ${res.status}: ${t}`);
        }
        const data = await res.json();

        setInspections(Array.isArray(data) ? data : []);
} catch (e: unknown) {
    console.error(e);
    setInspections([]);
    if (typeof e === "object" && e !== null && "message" in e) {
        if (String((e as { message?: string }).message || "").includes("Not authenticated")) {
            // login sayfan neredeyse ona at:
            router.push("/login");
        }
    }
} finally {
    setLoading(false);
}
    };


    useEffect(() => {
        loadInspections();
    }, []);  
    useEffect(() => {
    if (!loading && inspections.length > 0) {
        setSelectedId((prev) => (inspections.some(i => i.id === prev) ? prev : inspections[0].id));
    }
    }, [loading, inspections]);

    const [notification, setNotification] = useState<string | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false); // Modal State

    // Checklist State
    const [checklist, setChecklist] = useState({
        visual: "Uygun",
        thickness: "5.02",
        hardness: "42",
        packaging: "Uygun"
    });
    const [notes, setNotes] = useState("");


    // inspections dizisi boşsa veya id bulunamazsa selectedInspection null döner
    const selectedInspection: Inspection | null =
     inspections.find(i => i.id === selectedId) ?? (inspections[0] ?? null);


    // --- FONKSİYONLAR ---
    const showNotification = (msg: string) => {
        setNotification(msg);
        setTimeout(() => setNotification(null), 3000);
    };

    const [createForm, setCreateForm] = useState({
        type: "Giriş Kontrol" as "Giriş Kontrol" | "Üretim Kontrol",
        productName: "",
        batchNo: "",
        supplier: "",
    });



const handleSaveDraft = async () => {
  if (!selectedInspection) return;
  setIsDraftSaving(true);
  try {
    const res = await fetchWithAuth(`${API_BASE}/api/quality/inspections/${selectedId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: selectedInspection.status, // status değiştirmeden kaydet
        checklist,
        notes,
      }),
    });

    if (!res.ok) {
      const t = await res.text();
      console.error("Draft save failed:", res.status, t);
      showNotification("❌ Taslak kaydedilemedi.");
      return;
    }

    showNotification("💾 Taslak kaydedildi.");
  } catch (e) {
    console.error(e);
    showNotification("❌ Taslak kaydedilemedi (auth?).");
  } finally {
    setIsDraftSaving(false);
  }
};


const handleStatusUpdate = async (newStatus: QCStatus) => {
  try {
    const res = await fetchWithAuth(
      `${API_BASE}/api/quality/inspections/${selectedId}`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus, checklist, notes }),
      }
    );

    if (!res.ok) {
      const t = await res.text();
      console.error("Update failed:", res.status, t);
      showNotification("❌ Güncelleme başarısız.");
      return;
    }

    showNotification(`✅ Durum güncellendi: ${newStatus}`);
    loadInspections();
  } catch (e) {
    console.error(e);
    showNotification("❌ Güncelleme başarısız (auth?).");
  }
};



        const handleCreateRecord = async () => {
        try {
            if (!createForm.productName.trim() || !createForm.batchNo.trim() || !createForm.supplier.trim()) {
            showNotification("❌ Ürün / Lot No / Tedarikçi zorunlu.");
            return;
            }

            const now = new Date();
            const y = now.getFullYear();
            const rand = Math.floor(100 + Math.random() * 900);
            const id = `QC-${y}-${rand}`;

            const payload = {
            id,
            productName: createForm.productName,
            supplier: createForm.supplier,
            type: createForm.type,
            date: now.toISOString().slice(0, 10),
            inspector: "Personel", // şimdilik placeholder, sonra backend’den user adı alırız
            status: "Bekliyor" as QCStatus,
            batchNo: createForm.batchNo,
            };

            const res = await fetchWithAuth(`${API_BASE}/api/quality/inspections`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
            });

            if (!res.ok) {
            const t = await res.text();
            console.error("Create failed:", res.status, t);
            showNotification("❌ Kayıt oluşturulamadı.");
            return;
            }

            setIsModalOpen(false);
            setCreateForm({ type: "Giriş Kontrol", productName: "", batchNo: "", supplier: "" });

            showNotification("✅ Yeni kalite kaydı oluşturuldu.");
            await loadInspections();
            setSelectedId(id);
        } catch (e) {
            console.error(e);
            showNotification("❌ Kayıt oluşturma başarısız (auth?).");
        }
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
                                    <select
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-purple-500 bg-white"
                                    value={createForm.type}
                                    onChange={(e) => setCreateForm(p => ({ ...p, type: e.target.value as "Giriş Kontrol" | "Üretim Kontrol" }))}
                                    >
                                    <option value="Giriş Kontrol">Giriş Kontrol</option>
                                    <option value="Üretim Kontrol">Üretim Kontrol</option>
                                    </select>

                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Ürün / Hammadde</label>
                                 <input
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-purple-500"
                                    placeholder="Örn: Çelik Levha"
                                    value={createForm.productName}
                                    onChange={(e) => setCreateForm(p => ({ ...p, productName: e.target.value }))}
                                    />

                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Parti / Lot No</label>
                                   <input
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-purple-500"
                                    placeholder="LOT-123"
                                    value={createForm.batchNo}
                                    onChange={(e) => setCreateForm(p => ({ ...p, batchNo: e.target.value }))}
                                    />

                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Tedarikçi</label>
                                   <input
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-purple-500"
                                    placeholder="Firma Adı"
                                    value={createForm.supplier}
                                    onChange={(e) => setCreateForm(p => ({ ...p, supplier: e.target.value }))}
                                    />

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
                    <div><p className="text-xs font-bold uppercase text-gray-400">Günlük Denetim</p><h3 className="mt-1 text-2xl font-bold text-gray-900">{total}</h3></div>
                    <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><ClipboardCheck size={20} /></div>
                </div>
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-start justify-between">
                    <div><p className="text-xs font-bold uppercase text-gray-400">Onay Oranı</p><h3 className="mt-1 text-2xl font-bold text-gray-900">%{approvalRate}</h3></div>
                    <div className="p-2 bg-green-50 text-green-600 rounded-lg"><CheckCircle size={20} /></div>
                </div>
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-start justify-between">
                    <div><p className="text-xs font-bold uppercase text-gray-400">Reddedilen</p><h3 className="mt-1 text-2xl font-bold text-gray-900">{rejected}</h3></div>
                    <div className="p-2 bg-red-50 text-red-600 rounded-lg"><XCircle size={20} /></div>
                </div>
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-start justify-between">
                    <div><p className="text-xs font-bold uppercase text-gray-400">Bekleyen Numune</p><h3 className="mt-1 text-2xl font-bold text-gray-900">{pending + inProgress}</h3></div>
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
                               <input 
                                className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-9 pr-3 py-2 text-sm outline-none focus:ring-2 focus:ring-purple-100" 
                                placeholder="İş emri, ürün veya tedarikçi ara..." 
                                value={searchTerm} // <-- EKLENDİ
                                onChange={(e) => setSearchTerm(e.target.value)} // <-- EKLENDİ
                            />
                            </div>
                        </div>
                        <div className="overflow-y-auto flex-1 p-2 space-y-2">
                        {filteredInspections.map((insp) => (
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
                    {!selectedInspection ? (
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 flex items-center justify-center h-[650px] text-gray-400">
                        {loading ? "Yükleniyor..." : "Kayıt bulunamadı."}
                    </div>
                    ) : (
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 flex flex-col h-[650px] overflow-y-auto relative">
                        <div className="flex justify-between items-start border-b border-gray-100 pb-6 mb-6">
                        <div>
                            <div className="flex items-center gap-3 mb-1">
                            <h2 className="text-xl font-bold text-gray-900">{selectedInspection?.productName ?? ""}</h2>
                            <span className="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded border border-gray-200 font-mono">
                                Parti: {selectedInspection?.batchNo ?? "N/A"}
                            </span>
                            </div>
                            <p className="text-sm text-gray-500 flex items-center gap-2">
                            <FileText size={14} /> Tedarikçi:{" "}
                            <span className="font-medium text-gray-800">{selectedInspection?.supplier??"N/A"}</span>
                            </p>
                        </div>
                        <div className="text-right">
                            <span className={`px-3 py-1 rounded-full text-sm font-bold ${getStatusBadge(selectedInspection.status)}`}>
                            {selectedInspection.status}
                            </span>
                        </div>
                        </div>
                        {/* KONTROL PARAMETRELERİ */}
                        <div className="mb-6">
                        <h3 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2">
                            <ClipboardCheck size={16} className="text-purple-600" /> Kontrol Parametreleri
                        </h3>

                        <div className="border border-gray-200 rounded-xl overflow-hidden">
                            <table className="w-full text-sm">
                            <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
                                <tr>
                                <th className="px-4 py-3 text-left">Kriter</th>
                                <th className="px-4 py-3 text-left">Ölçülen</th>
                                <th className="px-4 py-3 text-center">Durum</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-gray-100">
                                <tr className="hover:bg-gray-50">
                                <td className="px-4 py-3 font-medium">Görsel Kontrol</td>
                                <td className="px-4 py-3">
                                    <select
                                    className="border border-gray-300 rounded px-2 py-1 text-xs bg-white outline-none"
                                    value={checklist.visual}
                                    onChange={(e) => setChecklist({ ...checklist, visual: e.target.value })}
                                    >
                                    <option value="Uygun">Uygun</option>
                                    <option value="Uygun Değil">Uygun Değil</option>
                                    </select>
                                </td>
                                <td className="px-4 py-3 text-center">
                                    {checklist.visual === "Uygun" ? (
                                    <CheckCircle size={16} className="text-green-500 inline" />
                                    ) : (
                                    <XCircle size={16} className="text-red-500 inline" />
                                    )}
                                </td>
                                </tr>

                                <tr className="hover:bg-gray-50">
                                <td className="px-4 py-3 font-medium">Kalınlık (mm)</td>
                                <td className="px-4 py-3">
                                    <input
                                    className="border border-gray-300 rounded px-2 py-1 text-xs w-24 outline-none"
                                    value={checklist.thickness}
                                    onChange={(e) => setChecklist({ ...checklist, thickness: e.target.value })}
                                    placeholder="örn: 5.02"
                                    />
                                </td>
                                <td className="px-4 py-3 text-center">
                                    <CheckCircle size={16} className="text-green-500 inline" />
                                </td>
                                </tr>

                                <tr className="hover:bg-gray-50">
                                <td className="px-4 py-3 font-medium">Sertlik (HRC)</td>
                                <td className="px-4 py-3">
                                    <input
                                    className="border border-gray-300 rounded px-2 py-1 text-xs w-24 outline-none"
                                    value={checklist.hardness}
                                    onChange={(e) => setChecklist({ ...checklist, hardness: e.target.value })}
                                    placeholder="örn: 42"
                                    />
                                </td>
                                <td className="px-4 py-3 text-center">
                                    <CheckCircle size={16} className="text-green-500 inline" />
                                </td>
                                </tr>
                            </tbody>
                            </table>
                        </div>
                        </div>


                        <div className="grid grid-cols-2 gap-4 mb-6">
                        {/* NOTLAR */}
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 mb-2">Notlar</label>
                            <textarea
                            className="w-full border border-gray-300 rounded-xl p-3 text-sm h-24 outline-none resize-none"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Not gir..."
                            />
                        </div>

                        {/* EK DOSYALAR */}
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 mb-2">Ek Dosyalar</label>

                            <input
                            ref={fileInputRef}
                            type="file"
                            className="hidden"
                            onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file || !selectedInspection) return;

                                setUploading(true);
                                try {
                                const form = new FormData();
                                form.append("file", file);

                                const token = getToken();
                                const res = await fetch(`${API_BASE}/api/quality/inspections/${selectedId}/attachments`, {
                                    method: "POST",
                                    headers: { Authorization: `Bearer ${token}` },
                                    body: form,
                                });

                                if (!res.ok) {
                                    const t = await res.text();
                                    console.error("Upload failed:", res.status, t);
                                    showNotification("❌ Dosya yüklenemedi.");
                                    return;
                                }

                                setAttachments((prev) => [...prev, { name: file.name, size: file.size }]);
                                showNotification(`📎 Yüklendi: ${file.name}`);
                                } catch (err) {
                                console.error(err);
                                showNotification("❌ Dosya yüklenemedi (auth?).");
                                } finally {
                                setUploading(false);
                                if (fileInputRef.current) fileInputRef.current.value = "";
                                }
                            }}
                            />

                            <div
                            onClick={() => fileInputRef.current?.click()}
                            className="border border-dashed border-gray-300 rounded-xl h-24 flex flex-col items-center justify-center text-gray-400 bg-gray-50 hover:bg-purple-50 hover:border-purple-300 cursor-pointer transition"
                            >
                            <Upload size={20} />
                            <span className="text-xs mt-1">{uploading ? "Yükleniyor..." : "Dosya Yükle"}</span>
                            </div>

                            {attachments.length > 0 && (
                            <div className="mt-2 space-y-1">
                                {attachments.map((a, i) => (
                                <div key={i} className="text-xs text-gray-600 flex justify-between">
                                    <span className="truncate">{a.name}</span>
                                    <span className="text-gray-400">{Math.round(a.size / 1024)} KB</span>
                                </div>
                                ))}
                            </div>
                            )}
                        </div>
                        </div>


                        <div className="mt-auto pt-4 border-t border-gray-100 flex justify-end gap-3">
                            <button
                            onClick={handleSaveDraft}
                            disabled={isDraftSaving || !selectedInspection}
                            className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-600 text-sm font-semibold hover:bg-gray-50 flex items-center gap-2 transition disabled:opacity-50"
                            >
                            <Save size={16} /> Taslak
                            </button>
                            <button onClick={() => handleStatusUpdate("Reddedildi")} className="px-5 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-bold flex items-center gap-2 transition shadow-lg shadow-red-100 active:scale-95"><XCircle size={18} /> Reddet</button>
                            <button onClick={() => handleStatusUpdate("Onaylandı")} className="px-5 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-sm font-bold flex items-center gap-2 transition shadow-lg shadow-green-100 active:scale-95"><CheckCircle size={18} /> Onayla & Stokla</button>
                        </div>
                    </div>
                    )}
             </div>
            )}

            {/* --- 2. ÜRETİM KONTROL SEKMESİ (YENİ EKLENDİ) --- */}
            
            {activeTab === "PROCESS" && (
            <div className="grid gap-6 lg:grid-cols-[1.2fr,2fr] animate-in fade-in slide-in-from-bottom-2">
                {/* SOL: Üretim kontrol listesi */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 flex flex-col h-[650px]">
                <div className="p-4 border-b border-gray-100 flex justify-between items-center">
                    <h2 className="text-sm font-bold text-gray-800">Üretim Kontrol Kayıtları</h2>
                    <button
                    onClick={() => { setIsModalOpen(true); setCreateForm(p => ({ ...p, type: "Üretim Kontrol" })); }}
                    className="text-xs bg-gray-100 hover:bg-purple-100 hover:text-purple-700 px-3 py-1 rounded-lg text-gray-600 font-bold transition flex items-center gap-1"
                    >
                    <Plus size={12} /> Yeni Kayıt
                    </button>
                </div>

                <div className="overflow-y-auto flex-1 p-2 space-y-2">
                    {processInspections.length === 0 ? (
                    <div className="p-6 text-sm text-gray-400">Üretim kontrol kaydı yok.</div>
                    ) : (
                    processInspections.map((insp) => (
                        <div
                        key={insp.id}
                        onClick={() => { setSelectedId(insp.id); setActiveTab("INCOMING"); }}
                        className="p-3 rounded-xl cursor-pointer border transition-all bg-white hover:bg-gray-50 hover:border-gray-200"
                        >
                        <div className="flex justify-between items-start mb-1">
                            <span className="text-xs font-mono font-medium text-gray-500">{insp.id}</span>
                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${getStatusBadge(insp.status)}`}>
                            {getStatusIcon(insp.status)} {insp.status}
                            </span>
                        </div>
                        <h3 className="text-sm font-bold text-gray-800">{insp.productName}</h3>
                        <div className="flex justify-between items-center mt-2 text-xs text-gray-500">
                            <span>{insp.supplier}</span><span>{insp.date}</span>
                        </div>
                        </div>
                    ))
                    )}
                </div>
                </div>

                {/* SAĞ: bilgi */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 h-[650px]">
                <h3 className="text-sm font-bold text-gray-800 mb-2">Not</h3>
                <p className="text-sm text-gray-500">
                    Üretim kontrol kayıtları da aynı “kayıt detayı” ekranında yönetilir. Soldan kayıt seçince otomatik Giriş Kontrol ekranına yönlendiriyorum.
                </p>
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
                                {trend.map((t, i) => (
                                <div key={i} className="flex-1 flex flex-col justify-end items-center gap-2 group">
                                    <span className="text-xs text-gray-500 opacity-0 group-hover:opacity-100 transition">{t.count}</span>
                                    <div
                                    className="w-full bg-purple-500 rounded-t-md hover:bg-purple-600 transition"
                                    style={{ height: `${(t.count / maxTrend) * 100}%` }}
                                    />
                                    <span className="text-xs text-gray-400">{t.label}</span>
                                </div>
                                ))}
                            </div>
                        </div>

                        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
                            <h3 className="font-bold text-gray-800 mb-6">Hata Dağılımı (Pareto)</h3>
                            <div className="space-y-4">
                            {distPct.length === 0 ? (
                            <div className="text-sm text-gray-400">Veri yok.</div>
                            ) : (
                            distPct.map((item, i) => (
                                <div key={i}>
                                <div className="flex justify-between text-sm mb-1">
                                    <span className="text-gray-600">{item.label}</span>
                                    <span className="font-bold text-gray-800">%{item.pct}</span>
                                </div>
                                <div className="w-full bg-gray-100 rounded-full h-2">
                                    <div className="h-2 rounded-full bg-purple-500" style={{ width: `${item.pct}%` }} />
                                </div>
                                </div>
                            ))
                            )}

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
                                {supplierStats.length === 0 ? (
                                <tr>
                                    <td className="px-6 py-4 text-sm text-gray-400" colSpan={5}>Veri yok.</td>
                                </tr>
                                ) : (
                                supplierStats.map((sup, i) => (
                                    <tr key={i} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 font-medium text-gray-800">{sup.name}</td>
                                    <td className="px-6 py-4">{sup.total}</td>
                                    <td className="px-6 py-4 text-red-600">%{sup.rejectRate.toFixed(1)}</td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-2">
                                        <div className="w-16 bg-gray-200 rounded-full h-1.5">
                                            <div className="h-1.5 rounded-full bg-purple-500" style={{ width: `${sup.score}%` }} />
                                        </div>
                                        <span className="font-bold">{sup.score}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <button className="text-gray-400 hover:text-purple-600"><ArrowUpRight size={18} /></button>
                                    </td>
                                    </tr>
                                ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

        </DashboardLayout>
    );
}