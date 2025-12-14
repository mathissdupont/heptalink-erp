"use client";

import React, { useState, useEffect } from "react";
import {
  createSale,
  listSales,
  getSaleDetail,
  refundSale,
  type CreateSaleRequest,
  type Sale,
  type SaleDetail,
  type Invoice,
  type InvoiceStatus,
  listInvoices,
} from "@/app/sales/api-client";
import DashboardLayout from "@/components/DashboardLayout";
import {
  ShoppingCart, Receipt, FileText, Search, Plus, Trash2, CreditCard,
  Banknote, Printer, Save, X, Filter, Wallet, Archive, ChevronRight,
  CheckCircle, Download, Tag, Percent, Loader2, RotateCcw,ChevronDown
} from "lucide-react";

// --- TİP TANIMLARI ---
type Category = "Tümü" | "Elektronik" | "Mobilya" | "Aksesuar";

type MetricsPeriod = "Günlük" | "Aylık" | "Toplam";

type Product = {
  id: number;
  code: string;
  name: string;
  stock: number;
  unitPrice: number;
  category: Category;
};

type CartItem = {
  productId: number;
  name: string;
  quantity: number;
  unitPrice: number;
};

type SalesTab = "POS" | "RECORDS" | "INVOICE";

// --- MOCK ÜRÜN VERİSİ ---
const mockProducts: Product[] = [
  { id: 1, code: "PRD-001", name: "Ofis Sandalyesi", stock: 24, unitPrice: 1850, category: "Mobilya" },
  { id: 2, code: "PRD-002", name: "Masaüstü Bilgisayar", stock: 5, unitPrice: 24500, category: "Elektronik" },
  { id: 3, code: "PRD-003", name: "Kablosuz Klavye", stock: 32, unitPrice: 650, category: "Elektronik" },
  { id: 4, code: "PRD-004", name: "USB-C Kablo", stock: 100, unitPrice: 120, category: "Aksesuar" },
  { id: 5, code: "PRD-005", name: "Monitör 27 inç", stock: 12, unitPrice: 4500, category: "Elektronik" },
  { id: 6, code: "PRD-006", name: "Mouse Pad", stock: 50, unitPrice: 80, category: "Aksesuar" },
  { id: 7, code: "PRD-007", name: "Çalışma Masası", stock: 10, unitPrice: 3200, category: "Mobilya" },
];

// --- YARDIMCI FONKSİYONLAR ---
function formatCurrency(value: number): string {
  return value.toLocaleString("tr-TR") + "₺";
}

function getSaleStatusClasses(status: string): string {
  switch (status) {
    case "Tamamlandı":
      return "px-3 py-1 rounded-full text-xs font-bold bg-green-100 text-green-700 flex items-center gap-1 w-fit";
    case "İade Edildi":
      return "px-3 py-1 rounded-full text-xs font-bold bg-yellow-100 text-yellow-700 flex items-center gap-1 w-fit";
    case "İptal":
      return "px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700 flex items-center gap-1 w-fit";
    default:
      return "px-3 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-700 w-fit";
  }
}

function getInvoiceStatusClasses(status: InvoiceStatus): string {
  switch (status) {
    case "Kesildi":
      return "px-3 py-1 rounded-full text-xs font-bold bg-green-100 text-green-700";
    case "Taslak":
      return "px-3 py-1 rounded-full text-xs font-bold bg-orange-100 text-orange-700";
    default:
      return "px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700";
  }
}

const SalesPage: React.FC = () => {
  // --- STATE YÖNETİMİ ---
  const [activeTab, setActiveTab] = useState<SalesTab>("POS");
  const [selectedSaleId, setSelectedSaleId] = useState<number | null>(null);

  const [notification, setNotification] = useState<string | null>(null);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<Category>("Tümü");
  const [discountAmount, setDiscountAmount] = useState(0);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<"Kredi Kartı" | "Nakit" | "Cari">("Kredi Kartı");

  const [sales, setSales] = useState<Sale[]>([]);
  const [saleDetailLoading, setSaleDetailLoading] = useState(false);
  const [saleDetail, setSaleDetail] = useState<SaleDetail | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const [invoices, setInvoices] = useState<Invoice[]>([]);

  const selectedSale: Sale | null =
    sales.length > 0
      ? sales.find((s) => s.id === selectedSaleId) ?? null
      : null;

  const isRefundDisabled =
    !selectedSale || selectedSale.status === "İade Edildi";
  const [metricsPeriod, setMetricsPeriod] = useState<"Günlük" | "Aylık" | "Toplam">("Günlük");
  const [selectedStatus, setSelectedStatus] = useState<string>("Tümü");
  const [selectedInvoiceStatus, setSelectedInvoiceStatus] = useState<string>("Tümü");


  // --- DATA LOADERS ---

  const loadSales = async () => {
    try {
      const data = await listSales();
      setSales(data);
      if (data.length > 0 && !selectedSaleId) {
        setSelectedSaleId(data[0].id);
      }
    } catch (err) {
      console.error("Satışlar yüklenirken hata:", err);
    }
  };

  const loadSaleDetail = async (id: number) => {
    try {
      setSaleDetailLoading(true);
      const detail = await getSaleDetail(id);
      setSaleDetail(detail);
    } catch (err) {
      console.error("Detay yüklenirken hata:", err);
      setSaleDetail(null);
    } finally {
      setSaleDetailLoading(false);
    }
  };

  const loadInvoices = async () => {
    try {
      const data = await listInvoices();
      setInvoices(data);
    } catch (err) {
      console.error("Faturalar yüklenirken hata:", err);
    }
  };

  useEffect(() => {
    loadSales();
    loadInvoices();
  }, []);

  useEffect(() => {
    if (selectedSaleId != null) {
      loadSaleDetail(selectedSaleId);
    }
  }, [selectedSaleId]);

  // --- FİLTRE / HESAPLAMALAR ---
/*  const filteredProducts = mockProducts.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.code.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory =
      selectedCategory === "Tümü" || p.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const subtotal = cart.reduce(
    (sum, item) => sum + item.quantity * item.unitPrice,
    0
  );
  const total = Math.max(0, subtotal - discountAmount);

  const todaysSalesCount = sales.length;
  const todaysRevenue = sales.reduce(
    (sum, s) => sum + s.total_amount,
    0
  );
  const draftInvoicesCount = invoices.filter(
    (i) => i.status === "Taslak"
  ).length;    BİR ONCEKİ KPI MANTIGI 


  // --- KPI FİLTRELEME MANTIĞI ---
  const filteredMetricsSales = sales.filter((sale) => {
    if (metricsPeriod === "Toplam") return true;

    const saleDate = new Date(sale.date_time); // Tarih formatının düzgün parselandığından emin ol
    const today = new Date();

    if (metricsPeriod === "Günlük") {
      return (
        saleDate.getDate() === today.getDate() &&
        saleDate.getMonth() === today.getMonth() &&
        saleDate.getFullYear() === today.getFullYear()
      );
    }

    if (metricsPeriod === "Aylık") {
      return (
        saleDate.getMonth() === today.getMonth() &&
        saleDate.getFullYear() === today.getFullYear()
      );
    }
    return true;
  });

  // Ekrana basılacak değerler artık filtrelenmiş listeden geliyor
  const displaySalesCount = filteredMetricsSales.length;
  const displayRevenue = filteredMetricsSales.reduce(
    (sum, s) => sum + s.total_amount,
    0
  );

  // Taslak faturalar (bu değişmedi)
  const draftInvoicesCount = invoices.filter(
    (i) => i.status === "Taslak"
  ).length;*/

  // --- FİLTRE / HESAPLAMALAR ---
  
  // 1. BU KISIM GERİ GELMELİ (Arama ve filtreleme için lazım)
  const filteredProducts = mockProducts.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.code.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory =
      selectedCategory === "Tümü" || p.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // 2. BU KISIM GERİ GELMELİ (Sepet tutarını hesaplamak için lazım)
  // Sepetteki ürünlerin toplam ADEDİNİ hesaplar
  const totalItemsInCart = cart.reduce((acc, item) => acc + item.quantity, 0);

  const subtotal = cart.reduce(
    (sum, item) => sum + item.quantity * item.unitPrice,
    0
  );
  const total = Math.max(0, subtotal - discountAmount);

  // 3. YENİ KPI MANTIĞI (Burayı zaten eklemiştin, burası doğru)
  const filteredMetricsSales = sales.filter((sale) => {
    if (metricsPeriod === "Toplam") return true;

    const saleDate = new Date(sale.date_time); 
    const today = new Date();

    if (metricsPeriod === "Günlük") {
      return (
        saleDate.getDate() === today.getDate() &&
        saleDate.getMonth() === today.getMonth() &&
        saleDate.getFullYear() === today.getFullYear()
      );
    }

    if (metricsPeriod === "Aylık") {
      return (
        saleDate.getMonth() === today.getMonth() &&
        saleDate.getFullYear() === today.getFullYear()
      );
    }
    return true;
  });

  // Yeni değişkenler
  const displaySalesCount = filteredMetricsSales.length;
  const displayRevenue = filteredMetricsSales.reduce(
    (sum, s) => sum + s.total_amount,
    0
  );

  // Taslak faturalar (Değişmedi)
  const draftInvoicesCount = invoices.filter(
    (i) => i.status === "Taslak"
  ).length;
  
  // --- SON TABLO VERİSİ (Zamana ve Duruma göre filtreler) ---
  const finalSalesForTable = filteredMetricsSales.filter((sale) => {
    // 1. Durum filtresi "Tümü" ise filtreleme yapma
    if (selectedStatus === "Tümü") { 
        return true;
    }
    // 2. Aksi takdirde, satışın durumuna göre filtrele
    return sale.status === selectedStatus; 
  });
  // --- FATURA FİLTRELEME ---
    const finalInvoicesForTable = invoices.filter((inv) => {
        if (selectedInvoiceStatus === "Tümü") return true;
        return inv.status === selectedInvoiceStatus;
    });

  // --- UI HELPERS ---
  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3000);
  };

  const handleDownloadInvoice = async (saleIdParam?: number) => {
    const targetId = saleIdParam ?? selectedSaleId;
    if (!targetId) return;

    try {
      const baseUrl =
        process.env.NEXT_PUBLIC_SALES_API_URL ?? "http://127.0.0.1:8000";

      const res = await fetch(
        `${baseUrl}/api/sales/${targetId}/invoice`,
        { method: "GET" }
      );

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `invoice-${targetId}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      showNotification("🧾 Fatura indirildi.");
    } catch (err) {
      console.error(err);
      showNotification("❌ Fatura indirilemedi.");
    }
  };

  // --- POS LOGİĞİ ---
  const handleAddToCart = (product: Product) => {
    setCart((prevCart) => {
      const existingItem = prevCart.find(
        (item) => item.productId === product.id
      );
      if (existingItem) {
        return prevCart.map((item) =>
          item.productId === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [
        ...prevCart,
        {
          productId: product.id,
          name: product.name,
          quantity: 1,
          unitPrice: product.unitPrice,
        },
      ];
    });
    showNotification(`✅ ${product.name} sepete eklendi!`);
  };

  const handleRemoveFromCart = (productId: number) => {
    setCart((prevCart) =>
      prevCart.filter((item) => item.productId !== productId)
    );
  };

  const handleCompletePayment = async () => {
    if (cart.length === 0) {
      showNotification("❌ Sepet boş, satış oluşturulamadı.");
      return;
    }

    setIsLoading(true);
    try {
      const payload: CreateSaleRequest = {
        cashier: "Demo User",
        payment_method: paymentMethod,
        discount_amount: discountAmount,
        items: cart.map((item) => ({
          product_id: item.productId,
          quantity: item.quantity,
          unit_price: item.unitPrice,
        })),
      };

      await createSale(payload);
      setIsPaymentModalOpen(false);
      showNotification("🎉 Ödeme alındı ve satış kaydedildi!");

      setCart([]);
      setDiscountAmount(0);
      await loadSales();
      await loadInvoices();
    } catch (err) {
      console.error(err);
      showNotification("❌ Satış hatası oluştu.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefund = async () => {
    if (!selectedSaleId) return;

    const confirmRefund = window.confirm(
      "Bu satışı iade edilmiş olarak işaretlemek istiyor musun?"
    );
    if (!confirmRefund) return;

    try {
      setSaleDetailLoading(true);

      const updated = await refundSale(selectedSaleId);

      showNotification("🔁 Satış iade edildi.");

      setSales((prev) =>
        prev.map((s) =>
          s.id === updated.id ? { ...s, status: updated.status } : s
        )
      );

      setSaleDetail(updated);
    } catch (err) {
      console.error(err);
      showNotification("❌ İade işlemi sırasında bir hata oluştu.");
    } finally {
      setSaleDetailLoading(false);
    }
  };

  const applyDiscount = (type: "percent", value: number) => {
    if (subtotal === 0) return;
    if (type === "percent") {
      const disc = subtotal * (value / 100);
      setDiscountAmount(disc);
      showNotification(`🏷️ %${value} indirim uygulandı!`);
    }
  };

  // --- RENDER ---
  return (
    <DashboardLayout title="Satış & Faturalandırma">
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
              <p className="text-3xl font-bold mt-1">
                {formatCurrency(total)}
              </p>
            </div>
            <div className="p-6 space-y-4">
              <div className="bg-gray-50 p-3 rounded-lg border border-gray-100 text-sm">
                <div className="flex justify-between mb-2">
                  <span className="text-gray-600">Müşteri:</span>
                  <span className="font-bold text-gray-800">Misafir</span>
                </div>
                <div className="flex justify-between mb-2">
                  <span className="text-gray-600">Ara Toplam:</span>
                  <span className="text-gray-800">
                    {formatCurrency(subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-red-500">
                  <span>İndirim:</span>
                  <span>-{formatCurrency(discountAmount)}</span>
                </div>
              </div>
              <button
                onClick={handleCompletePayment}
                disabled={isLoading}
                className="w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-xl font-bold transition shadow-lg shadow-green-200 flex justify-center items-center gap-2"
              >
                {isLoading ? (
                  <Loader2 className="animate-spin" />
                ) : (
                  "Onayla ve Fiş Yazdır"
                )}
              </button>
              <button
                onClick={() => setIsPaymentModalOpen(false)}
                disabled={isLoading}
                className="w-full text-gray-500 hover:bg-gray-100 py-2 rounded-xl font-medium transition"
              >
                İptal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TABLAR */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <ShoppingCart className="text-blue-600" /> Satış & POS Yönetimi
          </h1>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl bg-white p-1.5 border border-gray-200 shadow-sm">
          <button
            onClick={() => setActiveTab("POS")}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition ${
              activeTab === "POS"
                ? "bg-blue-50 text-blue-700 border border-blue-100"
                : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
            }`}
          >
            <ShoppingCart size={16} /> POS Terminal
          </button>
          <button
            onClick={() => setActiveTab("RECORDS")}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition ${
              activeTab === "RECORDS"
                ? "bg-blue-50 text-blue-700 border border-blue-100"
                : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
            }`}
          >
            <Receipt size={16} /> Satış Kayıtları
          </button>
          <button
            onClick={() => setActiveTab("INVOICE")}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition ${
              activeTab === "INVOICE"
                ? "bg-blue-50 text-blue-700 border border-blue-100"
                : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
            }`}
          >
            <FileText size={16} /> Faturalar
          </button>
        </div>
      </div>

      {/* KPI */}
      {/* 1. FİLTRELEME KUTUSU (Bunu ekledik) */}
      <div className="flex justify-end mb-2">
        <div className="flex items-center gap-2 bg-white p-1 rounded-lg border border-gray-200 shadow-sm">
          <span className="text-[10px] uppercase font-bold text-gray-500 pl-2">Zaman:</span>
          <select
            value={metricsPeriod}
            onChange={(e) => setMetricsPeriod(e.target.value as "Günlük" | "Aylık" | "Toplam")}
            className="appearance-none w-full text-xs font-bold text-gray-700 bg-transparent py-1 px-2 outline-none cursor-pointer z-10"
          >
            <option value="Günlük">Günlük</option>
            <option value="Aylık">Bu Ay</option>
            <option value="Toplam">Tüm Zamanlar</option>
          </select>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* KART 1: SATIŞ ADEDİ */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-start justify-between">
          <div>
            <p className="text-xs font-bold uppercase text-gray-600">
              {metricsPeriod} Satış Adedi {/* Başlık Dinamik Oldu */}
            </p>
            <h3 className="mt-1 text-2xl font-bold text-gray-900">
              {displaySalesCount} {/* Yeni Değişken */}
            </h3>
            <p className="text-xs text-green-500 mt-1 flex items-center gap-1">
              <Plus size={12} /> Seçili dönem verisi
            </p>
          </div>
          <div className="p-3 bg-blue-50 rounded-xl text-blue-600">
            <ShoppingCart size={24} />
          </div>
        </div>

        {/* KART 2: CİRO */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-start justify-between">
          <div>
            <p className="text-xs font-bold uppercase text-gray-600">
              {metricsPeriod} Ciro {/* Başlık Dinamik Oldu */}
            </p>
            <h3 className="mt-1 text-2xl font-bold text-gray-900">
              {formatCurrency(displayRevenue)} {/* Yeni Değişken */}
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              POS & satış kayıtlarına göre.
            </p>
          </div>
          <div className="p-3 bg-green-50 rounded-xl text-green-600">
            <Wallet size={24} />
          </div>
        </div>

        {/* KART 3: AÇIK FATURA (Burası Sabit Kaldı) */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-start justify-between">
          <div>
            <p className="text-xs font-bold uppercase text-gray-600">
              Açık Fatura
            </p>
            <h3 className="mt-1 text-2xl font-bold text-gray-900">
              {draftInvoicesCount}
            </h3>
            <p className="text-xs text-orange-500 mt-1">
              Onay bekleyen taslaklar.
            </p>
          </div>
          <div className="p-3 bg-orange-50 rounded-xl text-orange-600">
            <FileText size={24} />
          </div>
        </div>
      </div>

      {/* POS TAB */}
      {activeTab === "POS" && (
        <section className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
          <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-3 flex-1">
                <div className="relative w-full md:w-96">
                  <Search
                    className="absolute left-3 top-2.5 text-gray-500"
                    size={18}
                  />
                  <input
                    className="w-full border border-gray-300 rounded-xl pl-10 pr-3 py-2 text-sm text-gray-800 placeholder:text-gray-500 focus:ring-2 focus:ring-blue-500 outline-none"
                    placeholder="Barkod tara veya ürün ara..."
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
                {["Tümü", "Elektronik", "Mobilya", "Aksesuar"].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat as Category)}
                    className={`px-4 py-1.5 rounded-lg text-xs font-bold transition border ${
                      selectedCategory === cat
                        ? "bg-gray-800 text-white border-gray-800"
                        : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-[2.1fr,2.1fr,1.4fr] mt-4">
              {/* Ürün Listesi */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4 flex flex-col h-[500px]">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
                    <Archive size={16} className="text-gray-600" /> Ürün
                    Listesi
                  </h2>
                  <span className="text-[10px] text-gray-600 uppercase font-bold tracking-wider">
                    {filteredProducts.length} Sonuç
                  </span>
                </div>
                <div className="overflow-auto rounded-xl border border-gray-200 flex-1">
                  <table className="min-w-full text-sm">
                    <tbody className="divide-y divide-gray-100">
                      {filteredProducts.map((p) => (
                        <tr
                          key={p.id}
                          className="hover:bg-blue-50/50 transition"
                        >
                          <td className="px-4 py-3 font-medium text-gray-900">
                            {p.name}
                          </td>
                          <td className="px-4 py-3 text-gray-700 font-semibold">
                            {formatCurrency(p.unitPrice)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              onClick={() => handleAddToCart(p)}
                              className="bg-white border border-gray-200 hover:border-blue-500 text-gray-600 hover:text-blue-600 p-1.5 rounded-lg"
                            >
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
                  <h2 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
                    <ShoppingCart size={16} className="text-gray-600" /> Sepet
                  </h2>
                  
                  {/* 👇 GÜNCELLENDİ: DAHA BÜYÜK VE BELİRGİN ETİKET 👇 */}
                  <span className="bg-blue-100 text-blue-700 text-xs font-bold px-3 py-1 rounded-full">
                    {totalItemsInCart} Ürün
                  </span>
                </div>

                <div className="overflow-auto rounded-xl border border-gray-200 flex-1">
                  {cart.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-gray-400">
                      <ShoppingCart
                        size={48}
                        className="mb-2 opacity-20"
                      />
                      <p className="text-xs text-gray-500">Sepet boş.</p>
                    </div>
                  ) : (
                    <table className="min-w-full text-sm">
                      <tbody className="divide-y divide-gray-100">
                        {cart.map((item) => (
                          <tr
                            key={item.productId}
                            className="hover:bg-gray-50"
                          >
                            <td className="px-4 py-3">
                              <div className="text-gray-900 font-medium">
                                {item.name}
                              </div>
                              <div className="text-xs text-gray-500">
                                {formatCurrency(item.unitPrice)}
                              </div>
                            </td>
                            
                            {/* 👇 GÜNCELLENDİ: SİYAH KUTU ARTIK DOĞRU SAYIYI GÖSTERİYOR 👇 */}
                            <td className="px-4 py-3 text-center">
                              <input
                                value={item.quantity} // <-- defaultValue yerine value kullandık!
                                type="text"
                                className="w-10 border border-gray-300 text-center text-sm font-bold text-gray-800 rounded py-1 bg-white"
                                readOnly
                              />
                            </td>

                            <td className="px-4 py-3 font-bold text-gray-900">
                              {formatCurrency(
                                item.quantity * item.unitPrice
                              )}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                onClick={() =>
                                  handleRemoveFromCart(item.productId)
                                }
                                className="text-gray-400 hover:text-red-500 transition"
                              >
                                <Trash2 size={16} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
                
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold text-gray-600 uppercase flex items-center gap-1">
                      <Tag size={12} /> İndirim
                    </label>
                    {discountAmount > 0 && (
                      <span className="text-xs text-red-500 font-bold">
                        -{formatCurrency(discountAmount)}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      onClick={() => applyDiscount("percent", 5)}
                      className="border border-gray-200 text-gray-700 rounded-lg py-1.5 text-xs font-bold hover:bg-gray-50"
                    >
                      5%
                    </button>
                    <button
                      onClick={() => applyDiscount("percent", 10)}
                      className="border border-gray-200 text-gray-700 rounded-lg py-1.5 text-xs font-bold hover:bg-gray-50"
                    >
                      10%
                    </button>
                    <button
                      onClick={() => applyDiscount("percent", 20)}
                      className="border border-gray-200 text-gray-700 rounded-lg py-1.5 text-xs font-bold hover:bg-gray-50"
                    >
                      20%
                    </button>
                  </div>
                </div>
              </div>

              {/* Özet */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5 flex flex-col justify-between h-[500px]">
                <div>
                  <h2 className="text-sm font-semibold text-gray-800 mb-4 flex items-center gap-2">
                    <CreditCard size={16} /> Ödeme Özeti
                  </h2>
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between text-gray-600">
                      <span>Ara Toplam</span>
                      <span className="font-semibold text-gray-900">
                        {formatCurrency(subtotal)}
                      </span>
                    </div>
                    <div className="flex justify-between text-red-500">
                      <span>İndirim</span>
                      <span>-{formatCurrency(discountAmount)}</span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span>KDV (%18)</span>
                      <span>{formatCurrency(total * 0.18)}</span>
                    </div>
                    <div className="border-t pt-2 mt-2 flex justify-between">
                      <span className="font-bold text-lg text-gray-800">
                        Toplam
                      </span>
                      <span className="text-2xl font-bold text-blue-600">
                        {formatCurrency(total)}
                      </span>
                    </div>
                  </div>
                  <div className="mt-6">
                    <label className="block text-xs font-semibold text-gray-600 mb-2">
                      Ödeme Yöntemi
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        onClick={() => setPaymentMethod("Kredi Kartı")}
                        className={`py-2 rounded-lg text-xs font-bold border ${
                          paymentMethod === "Kredi Kartı"
                            ? "border-blue-500 bg-blue-50 text-blue-700"
                            : "border-gray-200 text-gray-600"
                        }`}
                      >
                        Kredi Kartı
                      </button>
                      <button
                        onClick={() => setPaymentMethod("Nakit")}
                        className={`py-2 rounded-lg text-xs font-bold border ${
                          paymentMethod === "Nakit"
                            ? "border-blue-500 bg-blue-50 text-blue-700"
                            : "border-gray-200 text-gray-600"
                        }`}
                      >
                        Nakit
                      </button>
                      <button
                        onClick={() => setPaymentMethod("Cari")}
                        className={`py-2 rounded-lg text-xs font-bold border ${
                          paymentMethod === "Cari"
                            ? "border-blue-500 bg-blue-50 text-blue-700"
                            : "border-gray-200 text-gray-600"
                        }`}
                      >
                        Cari
                      </button>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setIsPaymentModalOpen(true)}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl text-sm font-bold"
                >
                  Ödemeyi Tamamla
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* RECORDS TAB */}
      {activeTab === "RECORDS" && (
        <section className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-xl border border-gray-200 shadow-sm">
  <div className="flex flex-wrap gap-2 items-center">
                {/* Sol taraftaki Filtre İkonu */}
                <Filter size={16} className="text-gray-500 mr-2" />
                
                {/* Select KUTUSU (Relative: Okun buna göre konumlanmasını sağlar) */}
                <div className="relative flex items-center border border-gray-300 rounded-lg bg-white min-w-[160px]">
                    
                    <select 
                      value={selectedStatus} 
                      onChange={(e) => setSelectedStatus(e.target.value)} 
                      className="appearance-none w-full py-2 pl-3 pr-8 text-sm font-medium outline-none bg-transparent text-gray-700 cursor-pointer z-10"
                    >
                      <option value="Tümü">Durum: Tümü</option>
                      <option value="Tamamlandı">Tamamlandı</option>
                      <option value="İade Edildi">İade</option>
                    </select>
                    
                    {/* Ok İkonu (Absolute: Kutu içinde sağa sabitlenir) */}
                    <ChevronDown size={14} className="text-gray-500 absolute right-3 pointer-events-none" />
                    
                </div>
            </div>
            <button
              onClick={() => setActiveTab("POS")}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 shadow-md"
            >
              <Plus size={16} /> Yeni Satış
            </button>
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.8fr,1.2fr]">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4 flex flex-col h-[600px]">
              <div className="overflow-auto rounded-xl border border-gray-200">
                <table className="min-w-full text-sm">
                  <thead className="bg-gray-50 sticky top-0">
                    <tr className="text-xs text-gray-600 uppercase">
                      <th className="px-4 py-3 text-left">Kod</th>
                      <th className="px-4 py-3 text-left">Tarih</th>
                      <th className="px-4 py-3 text-left">Tutar</th>
                      <th className="px-4 py-3 text-left">Ödeme</th>
                      <th className="px-4 py-3 text-left">Durum</th>
                      <th className="px-4 py-3 text-right"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {finalSalesForTable.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-4 py-6 text-center text-xs text-gray-500"
                        >
                          Seçili filtreye uygun satış kaydı yok.
                        </td>
                      </tr>
                    ) : (
                      finalSalesForTable.map((sale) => (
                        <tr
                          key={sale.id}
                          className={`hover:bg-blue-50 cursor-pointer transition ${
                            sale.id === selectedSaleId
                              ? "bg-blue-50/60 ring-1 ring-blue-200"
                              : ""
                          }`}
                          onClick={() => setSelectedSaleId(sale.id)}
                        >
                          <td className="px-4 py-3 font-mono text-xs text-blue-600 font-medium">
                            {sale.sale_code}
                          </td>
                          <td className="px-4 py-3 text-gray-700">
                            {sale.date_time}
                          </td>
                          <td className="px-4 py-3 font-bold text-gray-800">
                            {formatCurrency(sale.total_amount)}
                          </td>
                          <td className="px-4 py-3 text-xs text-gray-600">
                            {sale.payment_method}
                          </td>
                          <td className="px-4 py-3">
                            <span className={getSaleStatusClasses(sale.status)}>
                              {sale.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right text-gray-400">
                            <ChevronRight size={16} />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 flex flex-col h-[600px]">
              {selectedSale ? (
                <>
                  {/* Üst başlık */}
                  <div className="flex items-center justify-between border-b border-gray-100 pb-4 mb-4">
                    <div>
                      <h2 className="text-lg font-bold text-gray-800">
                        {selectedSale.sale_code}
                      </h2>
                      <p className="text-xs text-gray-500">
                        {selectedSale.date_time} · {selectedSale.cashier}
                      </p>
                    </div>
                    <span className={getSaleStatusClasses(selectedSale.status)}>
                      {selectedSale.status}
                    </span>
                  </div>

                  {/* Detay gövdesi */}
                  <div className="flex-1 overflow-auto">
                    <h3 className="text-xs font-bold text-gray-400 uppercase mb-3">
                      Satış Detayları
                    </h3>

                    {saleDetailLoading ? (
                      <div className="text-center text-xs text-gray-400 py-10">
                        Detay yükleniyor...
                      </div>
                    ) : !saleDetail ? (
                      <div className="text-center text-xs text-gray-400 py-10">
                        Bu satışın detayı bulunamadı.
                      </div>
                    ) : (saleDetail.items?.length ?? 0) === 0 ? (
                      <div className="text-center text-xs text-gray-400 py-10">
                        Bu satışta satır kalemi yok.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {(saleDetail.items ?? []).map((item, idx) => (
                          <div
                            key={idx}
                            className="flex justify-between items-center text-sm p-2 bg-gray-50 rounded-lg"
                          >
                            <div className="flex items-center gap-3">
                              <div className="bg-white p-2 rounded border border-gray-200">
                                <ShoppingCart
                                  size={16}
                                  className="text-gray-500"
                                />
                              </div>
                              <div>
                                <p className="font-medium text-gray-800">
                                  Ürün ID: {item.product_id}
                                </p>
                                <p className="text-xs text-gray-500">
                                  {item.quantity} x{" "}
                                  {formatCurrency(item.unit_price)}
                                </p>
                              </div>
                            </div>
                            <span className="font-bold text-gray-800">
                              {formatCurrency(item.line_total)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Alt butonlar */}
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <button
                      onClick={() => handleDownloadInvoice()}
                      disabled={!selectedSaleId}
                      className="flex items-center justify-center gap-2 border border-gray-300 text-gray-700 py-2.5 rounded-xl text-sm font-semibold hover:bg-gray-50"
                    >
                      <Printer size={16} /> Fiş Yazdır
                    </button>

                    <button
                      onClick={isRefundDisabled ? undefined : handleRefund}
                      disabled={isRefundDisabled}
                      title={
                        isRefundDisabled
                          ? "Bu satış zaten iade edilmiş."
                          : "Satışı iade et"
                      }
                      className={
                        "flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold border " +
                        (isRefundDisabled
                          ? "border-gray-200 text-gray-400 bg-gray-50 cursor-not-allowed"
                          : "border-red-300 text-red-600 hover:bg-red-50")
                      }
                    >
                      <RotateCcw size={16} />
                      İade Et
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center text-xs text-gray-500">
                  Görüntülenecek satış seçilmedi.
                </div>
              )}
            </div>
          </div>
        </section>
      )}

{/* INVOICE TAB */}
      {activeTab === "INVOICE" && (
        <section className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
          
          {/* YENİ EKLENEN FİLTRE ÇUBUĞU */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-xl border border-gray-200 shadow-sm">
            <div className="flex flex-wrap gap-2 items-center">
              <Filter size={16} className="text-gray-500 mr-2" />
              <select
                value={selectedInvoiceStatus}
                onChange={(e) => setSelectedInvoiceStatus(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none bg-transparent text-gray-700"
              >
                <option value="Tümü">Durum: Tümü</option>
                <option value="Taslak">Taslak</option>
                <option value="Kesildi">Kesildi</option>
                <option value="İptal">İptal</option>
              </select>
            </div>
            {/* Buraya istersen 'Yeni Fatura Oluştur' butonu da eklenebilir */}
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4 flex flex-col h-[600px]">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
                <FileText size={16} className="text-gray-600" /> Fatura Listesi
              </h2>
              <span className="text-xs text-gray-500">
                 {finalInvoicesForTable.length} Kayıt
              </span>
            </div>
            <div className="overflow-auto rounded-xl border border-gray-200">
              <table className="min-w-full text-sm">
                <thead className="bg-gray-50 sticky top-0">
                  <tr className="text-xs text-gray-600 uppercase">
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
                  {/* BURAYI GÜNCELLEDİK: invoices -> finalInvoicesForTable */}
                  {finalInvoicesForTable.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-6 text-center text-xs text-gray-500"
                      >
                        Seçili filtreye uygun fatura yok.
                      </td>
                    </tr>
                  ) : (
                    finalInvoicesForTable.map((inv) => (
                      <tr
                        key={inv.id}
                        className="hover:bg-blue-50 transition"
                      >
                        <td className="px-4 py-3 font-mono text-xs text-blue-600 font-medium">
                          {inv.invoice_code}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-gray-600">
                          {inv.sale_code}
                        </td>
                        <td className="px-4 py-3 font-medium text-gray-900">
                          {inv.customer}
                        </td>
                        <td className="px-4 py-3 text-gray-800">
                          {formatCurrency(inv.amount)}
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-600">
                          {inv.invoice_type}
                        </td>
                        <td className="px-4 py-3">
                          <span className={getInvoiceStatusClasses(inv.status)}>
                            {inv.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() =>
                              handleDownloadInvoice(inv.sale_id)
                            }
                            className="text-gray-400 hover:text-red-500 transition"
                          >
                            <Download size={16} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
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
