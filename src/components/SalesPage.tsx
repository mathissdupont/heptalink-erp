"use client";

import React, { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import {
    ShoppingCart, Receipt, FileText, Search, Plus, Trash2,
    CreditCard, Banknote, Printer, Save, X, Filter,
    Wallet, Archive, ChevronRight, AlertCircle, CheckCircle, Download,
    Tag, Percent
} from 'lucide-react';

// --- TİP TANIMLARI ---
type Category = "Tümü" | "Elektronik" | "Mobilya" | "Aksesuar";

type Product = {
    id: number;
    code: string;
    name: string;
    stock: number;
    unitPrice: number;
    category: Category;
};

type CartItem = { productId: number; name: string; quantity: number; unitPrice: number; };
type SaleStatus = "Tamamlandı" | "İade Edildi" | "İptal";
type Sale = { id: string; dateTime: string; cashier: string; totalAmount: number; paymentMethod: string; status: SaleStatus; };
type InvoiceStatus = "Taslak" | "Kesildi" | "İptal";
type Invoice = { id: string; saleId: string; date: string; customer: string; amount: number; type: "E-Fatura" | "Normal"; status: InvoiceStatus; };
type SalesTab = "POS" | "RECORDS" | "INVOICE";

// --- MOCK VERİLER ---
const mockProducts: Product[] = [
    { id: 1, code: "PRD-001", name: "Ofis Sandalyesi", stock: 24, unitPrice: 1850, category: "Mobilya" },
    { id: 2, code: "PRD-002", name: "Masaüstü Bilgisayar", stock: 5, unitPrice: 24500, category: "Elektronik" },
    { id: 3, code: "PRD-003", name: "Kablosuz Klavye", stock: 32, unitPrice: 650, category: "Elektronik" },
    { id: 4, code: "PRD-004", name: "USB-C Kablo", stock: 100, unitPrice: 120, category: "Aksesuar" },
    { id: 5, code: "PRD-005", name: "Monitör 27 inç", stock: 12, unitPrice: 4500, category: "Elektronik" },
    { id: 6, code: "PRD-006", name: "Mouse Pad", stock: 50, unitPrice: 80, category: "Aksesuar" },
    { id: 7, code: "PRD-007", name: "Çalışma Masası", stock: 10, unitPrice: 3200, category: "Mobilya" },
];

const mockSalesData: Sale[] = [
    { id: "S000123", dateTime: "2025-11-23 14:32", cashier: "Demo User", totalAmount: 1100, paymentMethod: "Kredi Kartı", status: "Tamamlandı" },
    { id: "S000124", dateTime: "2025-11-23 15:10", cashier: "Demo User", totalAmount: 540, paymentMethod: "Nakit", status: "İade Edildi" },
    { id: "S000125", dateTime: "2025-11-23 16:02", cashier: "Demo User", totalAmount: 3250, paymentMethod: "Havale", status: "Tamamlandı" },
];

const mockInvoicesData: Invoice[] = [
    { id: "INV-2025-001", saleId: "S000123", date: "2025-11-23", customer: "Demo Ltd. Şti.", amount: 1100, type: "E-Fatura", status: "Taslak" },
    { id: "INV-2025-002", saleId: "S000124", date: "2025-11-23", customer: "Bireysel Müşteri", amount: 540, type: "Normal", status: "Kesildi" },
];

// --- YARDIMCI FONKSİYONLAR ---
function formatCurrency(value: number): string { return value.toLocaleString("tr-TR") + "₺"; }

function getSaleStatusClasses(status: SaleStatus): string {
    switch (status) {
        case "Tamamlandı": return "px-3 py-1 rounded-full text-xs font-bold bg-green-100 text-green-700 flex items-center gap-1 w-fit";
        case "İade Edildi": return "px-3 py-1 rounded-full text-xs font-bold bg-yellow-100 text-yellow-700 flex items-center gap-1 w-fit";
        case "İptal": return "px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700 flex items-center gap-1 w-fit";
        default: return "px-3 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-700 w-fit";
    }
}

function getInvoiceStatusClasses(status: InvoiceStatus): string {
    switch (status) {
        case "Kesildi": return "px-3 py-1 rounded-full text-xs font-bold bg-green-100 text-green-700";
        case "Taslak": return "px-3 py-1 rounded-full text-xs font-bold bg-orange-100 text-orange-700";
        default: return "px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700";
    }
}

const SalesPage: React.FC = () => {
    // --- STATE YÖNETİMİ ---
    const [activeTab, setActiveTab] = useState<SalesTab>("POS");
    const [selectedSaleId, setSelectedSaleId] = useState<string>("S000123");
    const [notification, setNotification] = useState<string | null>(null);
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");

    // YENİ STATE'LER
    const [selectedCategory, setSelectedCategory] = useState<Category>("Tümü");
    const [discountAmount, setDiscountAmount] = useState(0);
    const [cart, setCart] = useState<CartItem[]>([]);

    // FİLTRELEME
    const filteredProducts = mockProducts.filter(p => {
        const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || p.code.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCategory = selectedCategory === "Tümü" || p.category === selectedCategory;
        return matchesSearch && matchesCategory;
    });

    // HESAPLAMALAR
    const subtotal = cart.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
    const total = Math.max(0, subtotal - discountAmount);
    const selectedSale = mockSalesData.find((s) => s.id === selectedSaleId) ?? mockSalesData[0];

    // --- ETKİLEŞİM FONKSİYONLARI ---
    const showNotification = (msg: string) => {
        setNotification(msg);
        setTimeout(() => setNotification(null), 3000);
    };

    const handleAddToCart = (product: Product) => {
        setCart(prevCart => {
            const existingItem = prevCart.find(item => item.productId === product.id);
            if (existingItem) {
                return prevCart.map(item => item.productId === product.id ? { ...item, quantity: item.quantity + 1 } : item);
            }
            return [...prevCart, { productId: product.id, name: product.name, quantity: 1, unitPrice: product.unitPrice }];
        });
        showNotification(`✅ ${product.name} sepete eklendi!`);
    };

    const handleRemoveFromCart = (productId: number) => {
        setCart(prevCart => prevCart.filter(item => item.productId !== productId));
    };

    const handleCompletePayment = () => {
        setIsPaymentModalOpen(false);
        showNotification("🎉 Ödeme başarıyla alındı ve fatura oluşturuldu!");
        setCart([]);
        setDiscountAmount(0);
    };

    const applyDiscount = (type: 'percent', value: number) => {
        if (type === 'percent') {
            const disc = subtotal * (value / 100);
            setDiscountAmount(disc);
            showNotification(`🏷️ %${value} indirim uygulandı!`);
        }
    };

    return (
        <DashboardLayout title="Satış & Faturalandırma">

            {/* BİLDİRİM */}
            {notification && (
                <div className="fixed top-5 right-5 bg-slate-800 text-white px-6 py-3 rounded-xl shadow-xl z-50 animate-bounce font-medium flex items-center gap-2 border border-slate-700">
                    <CheckCircle size={20} className="text-green-400" /> {notification}
                </div>
            )}

            {/* ÖDEME MODALI */}
            {isPaymentModalOpen && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden scale-100 animate-in zoom-in-95">
                        <div className="bg-blue-600 p-6 text-white text-center">
                            <CheckCircle size={48} className="mx-auto mb-3 opacity-90" />
                            <h3 className="text-xl font-bold">Ödeme Onayı</h3>
                            <p className="text-blue-100 text-sm">Toplam Tutar</p>
                            <p className="text-3xl font-bold mt-1">{formatCurrency(total)}</p>
                        </div>
                        <div className="p-6 space-y-4">
                            <div className="bg-gray-50 p-3 rounded-lg border border-gray-100 text-sm">
                                <div className="flex justify-between mb-2"><span>Müşteri:</span> <span className="font-bold">Misafir</span></div>
                                <div className="flex justify-between mb-2"><span>Ara Toplam:</span> <span>{formatCurrency(subtotal)}</span></div>
                                <div className="flex justify-between text-red-500"><span>İndirim:</span> <span>-{formatCurrency(discountAmount)}</span></div>
                            </div>
                            <button onClick={handleCompletePayment} className="w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-xl font-bold transition shadow-lg shadow-green-200">
                                Onayla ve Fiş Yazdır
                            </button>
                            <button onClick={() => setIsPaymentModalOpen(false)} className="w-full text-gray-500 hover:bg-gray-100 py-2 rounded-xl font-medium transition">
                                İptal
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* TABLAR */}
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                    {/* DÜZELTİLEN BAŞLIK BURADA */}
                    <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                        <ShoppingCart className="text-blue-600" /> Satış & POS Yönetimi
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">Satış ekranı (POS), satış kayıtları ve fatura yönetimi paneli.</p>
                </div>

                <div className="inline-flex items-center gap-2 rounded-xl bg-white p-1.5 border border-gray-200 shadow-sm">
                    <button onClick={() => setActiveTab("POS")} className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition ${activeTab === "POS" ? "bg-blue-50 text-blue-700 border border-blue-100" : "text-gray-500 hover:text-gray-800 hover:bg-gray-50"}`}>
                        <ShoppingCart size={16} /> POS Terminal
                    </button>
                    <button onClick={() => setActiveTab("RECORDS")} className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition ${activeTab === "RECORDS" ? "bg-blue-50 text-blue-700 border border-blue-100" : "text-gray-500 hover:text-gray-800 hover:bg-gray-50"}`}>
                        <Receipt size={16} /> Satış Kayıtları
                    </button>
                    <button onClick={() => setActiveTab("INVOICE")} className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition ${activeTab === "INVOICE" ? "bg-blue-50 text-blue-700 border border-blue-100" : "text-gray-500 hover:text-gray-800 hover:bg-gray-50"}`}>
                        <FileText size={16} /> Faturalar
                    </button>
                </div>
            </div>

            {/* KPI */}
            <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-start justify-between">
                    <div>
                        <p className="text-xs font-bold uppercase text-gray-400">Bugünkü Satış Adedi</p>
                        <h3 className="mt-1 text-2xl font-bold text-gray-900">{mockSalesData.length}</h3>
                        <p className="text-xs text-green-500 mt-1 flex items-center gap-1"><Plus size={12} /> Düne göre artış</p>
                    </div>
                    <div className="p-3 bg-blue-50 rounded-xl text-blue-600"><ShoppingCart size={24} /></div>
                </div>
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-start justify-between">
                    <div>
                        <p className="text-xs font-bold uppercase text-gray-400">Bugünkü Ciro</p>
                        <h3 className="mt-1 text-2xl font-bold text-gray-900">{formatCurrency(mockSalesData.reduce((sum, s) => sum + s.totalAmount, 0))}</h3>
                        <p className="text-xs text-gray-500 mt-1">POS & satış kayıtlarına göre.</p>
                    </div>
                    <div className="p-3 bg-green-50 rounded-xl text-green-600"><Wallet size={24} /></div>
                </div>
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-start justify-between">
                    <div>
                        <p className="text-xs font-bold uppercase text-gray-400">Açık Fatura</p>
                        <h3 className="mt-1 text-2xl font-bold text-gray-900">{mockInvoicesData.filter((i) => i.status === "Taslak").length}</h3>
                        <p className="text-xs text-orange-500 mt-1">Onay bekleyen taslaklar.</p>
                    </div>
                    <div className="p-3 bg-orange-50 rounded-xl text-orange-600"><FileText size={24} /></div>
                </div>
            </div>

            {/* -------------------- POS TAB -------------------- */}
            {activeTab === "POS" && (
                <section className="space-y-4 animate-in fade-in slide-in-from-bottom-2">

                    {/* ARAMA VE KATEGORİ ALANI */}
                    <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap gap-3 flex-1">
                                <div className="relative w-full md:w-96">
                                    <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
                                    <input
                                        className="w-full border border-gray-300 rounded-xl pl-10 pr-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                                        placeholder="Barkod tara veya ürün ara..."
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                </div>
                            </div>
                            <div className="flex flex-wrap gap-2 text-xs">
                                <span className="px-3 py-1.5 rounded-full bg-gray-50 border border-gray-200 text-gray-700 flex items-center gap-2">
                                    <div className="w-2 h-2 bg-green-500 rounded-full"></div> Kasiyer: Demo User
                                </span>
                            </div>
                        </div>

                        {/* KATEGORİ FİLTRELERİ */}
                        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
                            {["Tümü", "Elektronik", "Mobilya", "Aksesuar"].map((cat) => (
                                <button
                                    key={cat}
                                    onClick={() => setSelectedCategory(cat as Category)}
                                    className={`px-4 py-1.5 rounded-lg text-xs font-bold transition border ${selectedCategory === cat
                                            ? "bg-gray-800 text-white border-gray-800"
                                            : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                                        }`}
                                >
                                    {cat}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="grid gap-4 lg:grid-cols-[2.1fr,2.1fr,1.4fr]">
                        {/* Ürün Listesi */}
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4 flex flex-col h-[500px]">
                            <div className="flex items-center justify-between mb-3">
                                <h2 className="text-sm font-semibold text-gray-800 flex items-center gap-2"><Archive size={16} className="text-gray-500" /> Ürün Listesi</h2>
                                <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">{filteredProducts.length} Sonuç</span>
                            </div>
                            <div className="overflow-auto rounded-xl border border-gray-200 flex-1">
                                <table className="min-w-full text-sm">
                                    <thead className="bg-gray-50 sticky top-0">
                                        <tr className="text-xs text-gray-500 uppercase">
                                            <th className="px-4 py-3 text-left">Ürün</th>
                                            <th className="px-4 py-3 text-left">Kat.</th>
                                            <th className="px-4 py-3 text-left">Stok</th>
                                            <th className="px-4 py-3 text-left">Fiyat</th>
                                            <th className="px-4 py-3 text-right"></th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {filteredProducts.map((p) => (
                                            <tr key={p.id} className="hover:bg-blue-50/50 transition group">
                                                <td className="px-4 py-3 font-medium text-gray-800">
                                                    {p.name}
                                                    <div className="text-[10px] text-gray-400 font-mono">{p.code}</div>
                                                </td>
                                                <td className="px-4 py-3 text-xs text-gray-500">{p.category}</td>
                                                <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded text-xs ${p.stock < 10 ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>{p.stock}</span></td>
                                                <td className="px-4 py-3">{formatCurrency(p.unitPrice)}</td>
                                                <td className="px-4 py-3 text-right">
                                                    <button onClick={() => handleAddToCart(p)} className="bg-white border border-gray-200 hover:border-blue-500 text-gray-600 hover:text-blue-600 p-1.5 rounded-lg transition shadow-sm active:scale-90">
                                                        <Plus size={14} />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Sepet */}
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4 flex flex-col h-[500px]">
                            <div className="flex items-center justify-between mb-3">
                                <h2 className="text-sm font-semibold text-gray-800 flex items-center gap-2"><ShoppingCart size={16} className="text-gray-500" /> Satış Sepeti</h2>
                                <span className="bg-blue-100 text-blue-700 text-[10px] font-bold px-2 py-0.5 rounded-full">{cart.length} Ürün</span>
                            </div>
                            <div className="overflow-auto rounded-xl border border-gray-200 flex-1">
                                {cart.length === 0 ? (
                                    <div className="h-full flex flex-col items-center justify-center text-gray-400">
                                        <ShoppingCart size={48} className="mb-2 opacity-20" />
                                        <p className="text-xs">Sepet boş, ürün ekleyin.</p>
                                    </div>
                                ) : (
                                    <table className="min-w-full text-sm">
                                        <thead className="bg-gray-50 sticky top-0">
                                            <tr className="text-xs text-gray-500 uppercase">
                                                <th className="px-4 py-3 text-left">Ürün</th>
                                                <th className="px-4 py-3 text-center">Adet</th>
                                                <th className="px-4 py-3 text-left">Tutar</th>
                                                <th className="px-4 py-3 text-right"></th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100">
                                            {cart.map((item) => {
                                                const lineTotal = item.quantity * item.unitPrice;
                                                return (
                                                    <tr key={item.productId} className="hover:bg-gray-50">
                                                        <td className="px-4 py-3">
                                                            <div className="font-medium text-gray-800">{item.name}</div>
                                                            <div className="text-xs text-gray-400">{formatCurrency(item.unitPrice)}</div>
                                                        </td>
                                                        <td className="px-4 py-3 text-center">
                                                            <input defaultValue={item.quantity} className="w-12 border border-gray-300 rounded-md px-1 py-1 text-center text-xs focus:ring-2 focus:ring-blue-500 outline-none" />
                                                        </td>
                                                        <td className="px-4 py-3 font-medium text-gray-800">{formatCurrency(lineTotal)}</td>
                                                        <td className="px-4 py-3 text-right">
                                                            <button onClick={() => handleRemoveFromCart(item.productId)} className="text-gray-400 hover:text-red-500 transition p-1"><Trash2 size={16} /></button>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                )}
                            </div>

                            {/* İNDİRİM BUTONLARI */}
                            <div className="mt-4 pt-4 border-t border-gray-100">
                                <div className="flex items-center justify-between mb-2">
                                    <label className="text-xs font-bold text-gray-500 uppercase flex items-center gap-1"><Tag size={12} /> İndirim Uygula</label>
                                    {discountAmount > 0 && <span className="text-xs text-red-500 font-bold">-{formatCurrency(discountAmount)}</span>}
                                </div>
                                <div className="grid grid-cols-3 gap-2">
                                    <button onClick={() => applyDiscount('percent', 5)} className="border border-gray-200 hover:bg-orange-50 hover:border-orange-200 hover:text-orange-600 text-gray-600 rounded-lg py-1.5 text-xs font-bold transition flex items-center justify-center gap-1">
                                        <Percent size={12} /> 5
                                    </button>
                                    <button onClick={() => applyDiscount('percent', 10)} className="border border-gray-200 hover:bg-orange-50 hover:border-orange-200 hover:text-orange-600 text-gray-600 rounded-lg py-1.5 text-xs font-bold transition flex items-center justify-center gap-1">
                                        <Percent size={12} /> 10
                                    </button>
                                    <button onClick={() => applyDiscount('percent', 20)} className="border border-gray-200 hover:bg-orange-50 hover:border-orange-200 hover:text-orange-600 text-gray-600 rounded-lg py-1.5 text-xs font-bold transition flex items-center justify-center gap-1">
                                        <Percent size={12} /> 20
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Özeti kartı */}
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5 flex flex-col justify-between h-[500px]">
                            <div>
                                <h2 className="text-sm font-semibold text-gray-800 mb-4 flex items-center gap-2"><CreditCard size={16} className="text-gray-500" /> Ödeme Özeti</h2>
                                <div className="space-y-3 text-sm">
                                    <div className="flex items-center justify-between"><span className="text-gray-500">Ara Toplam</span><span className="font-semibold text-gray-800">{formatCurrency(subtotal)}</span></div>
                                    <div className="flex items-center justify-between"><span className="text-gray-500">İndirim</span><span className="font-semibold text-red-500">-{formatCurrency(discountAmount)}</span></div>
                                    <div className="flex items-center justify-between"><span className="text-gray-500">KDV (%18)</span><span className="font-semibold text-gray-800">{formatCurrency(total * 0.18)}</span></div>
                                    <div className="border-t border-dashed border-gray-300 pt-3 mt-2 flex items-center justify-between"><span className="text-gray-900 font-bold text-lg">Genel Toplam</span><span className="text-2xl font-bold text-blue-600">{formatCurrency(total)}</span></div>
                                </div>
                                <div className="mt-6">
                                    <label className="block text-xs font-semibold text-gray-500 mb-2">Ödeme Yöntemi</label>
                                    <div className="grid grid-cols-3 gap-2">
                                        <button className="border border-blue-500 bg-blue-50 text-blue-700 py-2 rounded-lg text-xs font-bold flex flex-col items-center gap-1"><CreditCard size={16} /> Kredi Kartı</button>
                                        <button className="border border-gray-200 text-gray-600 py-2 rounded-lg text-xs font-medium hover:bg-gray-50 flex flex-col items-center gap-1"><Banknote size={16} /> Nakit</button>
                                        <button className="border border-gray-200 text-gray-600 py-2 rounded-lg text-xs font-medium hover:bg-gray-50 flex flex-col items-center gap-1"><Wallet size={16} /> Cari</button>
                                    </div>
                                </div>
                            </div>
                            <div className="space-y-2">
                                <button onClick={() => setIsPaymentModalOpen(true)} className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl text-sm font-bold transition flex items-center justify-center gap-2 shadow-lg shadow-blue-200 active:scale-95">
                                    <CheckCircle size={18} /> Ödemeyi Tamamla
                                </button>
                                <div className="grid grid-cols-2 gap-2">
                                    <button onClick={() => { setCart([]); setDiscountAmount(0); }} className="bg-red-50 hover:bg-red-100 text-red-600 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 border border-red-100"><X size={16} /> İptal Et</button>
                                    <button className="bg-gray-50 hover:bg-gray-100 text-gray-700 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 border border-gray-200"><Save size={16} /> Beklemeye Al</button>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            )}

            {/* -------------------- RECORDS TAB -------------------- */}
            {activeTab === "RECORDS" && (
                <section className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
                    <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-xl border border-gray-200 shadow-sm">
                        <div className="flex flex-wrap gap-2 items-center">
                            <Filter size={16} className="text-gray-400 mr-2" />
                            <select className="border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none bg-transparent">
                                <option>Durum: Tümü</option>
                                <option>Tamamlandı</option>
                                <option>İade</option>
                            </select>
                        </div>
                        <button onClick={() => setActiveTab("POS")} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 shadow-md transition active:scale-95">
                            <Plus size={16} /> Yeni Satış
                        </button>
                    </div>

                    <div className="grid gap-4 lg:grid-cols-[1.8fr,1.2fr]">
                        {/* Satış Listesi */}
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4 flex flex-col h-[600px]">
                            <div className="overflow-auto rounded-xl border border-gray-200">
                                <table className="min-w-full text-sm">
                                    <thead className="bg-gray-50 sticky top-0">
                                        <tr className="text-xs text-gray-500 uppercase">
                                            <th className="px-4 py-3 text-left">Satış No</th>
                                            <th className="px-4 py-3 text-left">Tarih</th>
                                            <th className="px-4 py-3 text-left">Tutar</th>
                                            <th className="px-4 py-3 text-left">Ödeme</th>
                                            <th className="px-4 py-3 text-left">Durum</th>
                                            <th className="px-4 py-3 text-right"></th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {mockSalesData.map((sale) => (
                                            <tr key={sale.id} className={`hover:bg-blue-50 cursor-pointer transition ${sale.id === selectedSaleId ? "bg-blue-50/60 ring-1 ring-blue-200" : ""}`} onClick={() => setSelectedSaleId(sale.id)}>
                                                <td className="px-4 py-3 font-mono text-xs text-blue-600 font-medium">{sale.id}</td>
                                                <td className="px-4 py-3 text-gray-600">{sale.dateTime.split(' ')[1]} <span className="text-gray-400 text-xs">{sale.dateTime.split(' ')[0]}</span></td>
                                                <td className="px-4 py-3 font-bold text-gray-800">{formatCurrency(sale.totalAmount)}</td>
                                                <td className="px-4 py-3 text-xs">{sale.paymentMethod}</td>
                                                <td className="px-4 py-3">
                                                    <span className={getSaleStatusClasses(sale.status)}>
                                                        {sale.status}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 text-right text-gray-400"><ChevronRight size={16} /></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Detay */}
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 flex flex-col h-[600px]">
                            <div className="flex items-center justify-between border-b border-gray-100 pb-4 mb-4">
                                <div><h2 className="text-lg font-bold text-gray-800">{selectedSale.id}</h2><p className="text-xs text-gray-500">{selectedSale.dateTime} · {selectedSale.cashier}</p></div>
                                <span className={getSaleStatusClasses(selectedSale.status)}>{selectedSale.status}</span>
                            </div>
                            <div className="flex-1 overflow-auto">
                                <h3 className="text-xs font-bold text-gray-400 uppercase mb-3">Satış Kalemleri</h3>
                                <div className="space-y-3">
                                    <div className="flex justify-between items-center text-sm p-2 bg-gray-50 rounded-lg">
                                        <div className="flex items-center gap-3">
                                            <div className="bg-white p-2 rounded border border-gray-200"><ShoppingCart size={16} className="text-gray-500" /></div>
                                            <div><p className="font-medium text-gray-800">Ofis Sandalyesi</p><p className="text-xs text-gray-500">2 x 1.850₺</p></div>
                                        </div>
                                        <span className="font-bold text-gray-800">3.700₺</span>
                                    </div>
                                </div>
                            </div>
                            <div className="mt-4 grid grid-cols-2 gap-3">
                                <button className="flex items-center justify-center gap-2 border border-gray-300 text-gray-700 py-2.5 rounded-xl text-sm font-semibold hover:bg-gray-50"><Printer size={16} /> Fiş Yazdır</button>
                            </div>
                        </div>
                    </div>
                </section>
            )}

            {/* -------------------- INVOICE TAB -------------------- */}
            {activeTab === "INVOICE" && (
                <section className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4 flex flex-col h-[600px]">
                        <div className="flex items-center justify-between mb-3">
                            <h2 className="text-sm font-semibold text-gray-800 flex items-center gap-2"><FileText size={16} className="text-gray-500" /> Fatura Listesi</h2>
                        </div>
                        <div className="overflow-auto rounded-xl border border-gray-200">
                            <table className="min-w-full text-sm">
                                <thead className="bg-gray-50 sticky top-0">
                                    <tr className="text-xs text-gray-500 uppercase">
                                        <th className="px-4 py-3 text-left">Fatura No</th>
                                        <th className="px-4 py-3 text-left">Satış No</th>
                                        <th className="px-4 py-3 text-left">Müşteri</th>
                                        <th className="px-4 py-3 text-left">Tutar</th>
                                        <th className="px-4 py-3 text-left">Tip</th>
                                        <th className="px-4 py-3 text-left">Durum</th>
                                        <th className="px-4 py-3 text-right">PDF</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {mockInvoicesData.map((inv) => (
                                        <tr key={inv.id} className="hover:bg-blue-50 transition">
                                            <td className="px-4 py-3 font-mono text-xs text-blue-600 font-medium">{inv.id}</td>
                                            <td className="px-4 py-3 font-mono text-xs text-gray-500">{inv.saleId}</td>
                                            <td className="px-4 py-3 font-medium text-gray-800">{inv.customer}</td>
                                            <td className="px-4 py-3">{formatCurrency(inv.amount)}</td>
                                            <td className="px-4 py-3 text-xs">{inv.type}</td>
                                            <td className="px-4 py-3"><span className={getInvoiceStatusClasses(inv.status)}>{inv.status}</span></td>
                                            <td className="px-4 py-3 text-right">
                                                <button className="text-gray-400 hover:text-red-500 transition"><Download size={16} /></button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </section>
            )}
        </DashboardLayout>
    );
};

export default SalesPage;