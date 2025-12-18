"use client";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import React, { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import {
    ShoppingCart, Receipt, FileText, Search, Plus, Minus, Trash2,
    CreditCard, Banknote, Printer, Save, X, Filter,
    Wallet, Archive, ChevronRight, AlertCircle, CheckCircle, Download,
    Tag, Percent
} from 'lucide-react';

// Error boundary for icon rendering
class IconErrorBoundary extends React.Component<{children: React.ReactNode}, {hasError: boolean}> {
    constructor(props: {children: React.ReactNode}) {
        super(props);
        this.state = { hasError: false };
    }
    static getDerivedStateFromError() { return { hasError: true }; }
    componentDidCatch() {}
    render() {
        if (this.state.hasError) {
            return <span style={{color: 'red', fontSize: 12}}>Icon error</span>;
        }
        return this.props.children;
    }
}

// --- TİP TANIMLARI ---
type Category = "Tümü" | "Elektronik" | "Mobilya" | "Aksesuar";

type Product = {
    id: number;
    code: string;
    name: string;
    stock: number;
    unitPrice: number;
    category: Category;
    // Optionally, add unit_price for clarity if needed
};

type CartItem = { productId: number; name: string; quantity: number; unitPrice: number; kdv: number; };
type SaleStatus = "Tamamlandı" | "İade Edildi" | "İptal";
type BackendSale = {
  id: number;
  sale_code?: string | null;
  date_time?: string | null;
  cashier?: string | null;
  total_amount?: number | null;
  payment_method?: string | null;
  status?: string | null;
};

const normalizePaymentType = (v: unknown): PaymentType => {
  if (v === "Nakit" || v === "Cari" || v === "Kredi Kartı") return v;
  return "Nakit";
};

const normalizeSaleStatus = (v: unknown): SaleStatus => {
  if (v === "Tamamlandı" || v === "İade Edildi" || v === "İptal") return v;
  return "Tamamlandı";
};

type Sale = {
  id: string;                 // backend id
  saleCode: string;           // sale_code
  dateTime: string;           // date_time
  cashier: string;
  totalAmount: number;        // total_amount
  paymentMethod: PaymentType; // "Nakit" | "Cari" | "Kredi Kartı"
  status: SaleStatus;
};

type InvoiceStatus = "Taslak" | "Kesildi" | "İptal";
type Invoice = { id: string; saleId: string; date: string; customer: string; amount: number; type: "E-Fatura" | "Normal"; status: InvoiceStatus; };
type SalesTab = "POS" | "RECORDS" | "INVOICE";
type PaymentType = "Nakit" | "Cari" | "Kredi Kartı";
type HeldCart = { id: number; cart: CartItem[]; paymentType: PaymentType; note?: string };
type SaleDetail = Sale & { items?: { name: string; quantity: number; unitPrice: number; }[] };
type InvoiceDetail = Invoice & { items?: { description: string; quantity: number; unitPrice: number; total: number; }[] };

// ENV'den inventory API base url al
const INVENTORY_API_URL = process.env.NEXT_PUBLIC_INVENTORY_API_URL || "http://localhost:5002";
const SALES_API_URL = process.env.NEXT_PUBLIC_SALES_API_URL || "http://localhost:5003";
const ACCOUNTING_API_URL = process.env.NEXT_PUBLIC_ACCOUNTING_API_URL || "http://localhost:5001";

// --- MOCK VERİLER ---


// --- YARDIMCI FONKSİYONLAR ---
function formatCurrency(value: number | undefined | null): string {
    if (typeof value !== "number" || isNaN(value)) return "0₺";
    return value.toLocaleString("tr-TR") + "₺";
}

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

// --- KDV PRESETLERİ ---
const KDV_PRESETS: Record<Category, number> = {
    "Tümü": 0.18,
    "Elektronik": 0.20,
    "Mobilya": 0.18,
    "Aksesuar": 0.18,
    // Gıda gibi yeni kategori eklenirse buraya eklenebilir
};

const SalesPage: React.FC = () => {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    // --- YENİ STATE: Kullanıcı Bilgisi ---
    const [currentUser, setCurrentUser] = useState<{ full_name?: string; username?: string } | null>(null);

    // --- Kullanıcı bilgilerini çek ---
    useEffect(() => {
        fetchWithAuth(`${process.env.NEXT_PUBLIC_AUTH_API_URL || "http://localhost:5006"}/auth/me`)
            .then(res => res.json())
            .then(data => setCurrentUser(data))
            .catch(err => console.error("Kullanıcı bilgisi alınamadı", err));
    }, []);

    const currentUrl = `${pathname}${searchParams?.toString() ? `?${searchParams.toString()}` : ""}`;

    const getToken = () => {
        if (typeof window === "undefined") return null;
        return localStorage.getItem("token") || 
            localStorage.getItem("admin_token") || 
            localStorage.getItem("access_token"); // Bunu eklediğinden emin ol
    };

    const redirectToLogin = () => {
    router.replace(`/login?returnTo=${encodeURIComponent(currentUrl)}`);
    };
    const authHeaders = (): Record<string, string> => {
        const t = getToken();
        return t ? { Authorization: `Bearer ${t}` } : {};
    };

    const fetchWithAuth = async (url: string, init: RequestInit = {}) => {
    const token = getToken();
    if (!token) {
        redirectToLogin();
        throw new Error("Not authenticated");
    }

    const res = await fetch(url, {
        ...init,
        headers: {
            ...(init.headers as HeadersInit || {}),
            Authorization: `Bearer ${token}`,
        } as HeadersInit,
    });

    if (res.status === 401) {
        // token bozuldu/expired olabilir
        localStorage.removeItem("token");
        localStorage.removeItem("admin_token");
        localStorage.removeItem("access_token");
        redirectToLogin();
        throw new Error("Not authenticated");
    }

    return res;
    };
    // --- STATE YÖNETİMİ ---
    const [activeTab, setActiveTab] = useState<SalesTab>("POS");
    const [selectedSaleId, setSelectedSaleId] = useState<string>("");
    const [notification, setNotification] = useState<string | null>(null);
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");

    // YENİ STATE'LER
    const [selectedCategory, setSelectedCategory] = useState<Category>("Tümü");
    const [discountAmount, setDiscountAmount] = useState(0);
    const [cart, setCart] = useState<CartItem[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [loadingProducts, setLoadingProducts] = useState(false);
    const [paymentType, setPaymentType] = useState<PaymentType>("Nakit");
    const [heldCarts, setHeldCarts] = useState<HeldCart[]>([]);
    const [heldCartCounter, setHeldCartCounter] = useState(1);
    const [salesData, setSalesData] = useState<Sale[]>([]);
    const [loadingSales, setLoadingSales] = useState(false);
    const [invoices, setInvoices] = useState<Invoice[]>([]);
    const [loadingInvoices, setLoadingInvoices] = useState(false);
    const [selectedSale, setSelectedSale] = useState<SaleDetail | null>(null);
    const [selectedInvoice, setSelectedInvoice] = useState<InvoiceDetail | null>(null);
    const [showInvoiceModal, setShowInvoiceModal] = useState(false);


    // Held carts: sayfa yenilenince kaybolmasın
    useEffect(() => {
    try {
        const raw = localStorage.getItem("pos_held_carts");
        const rawCounter = localStorage.getItem("pos_held_counter");
        if (raw) setHeldCarts(JSON.parse(raw));
        if (rawCounter) setHeldCartCounter(Number(rawCounter));
    } catch {}
    }, []);

    useEffect(() => {
    try {
        localStorage.setItem("pos_held_carts", JSON.stringify(heldCarts));
        localStorage.setItem("pos_held_counter", String(heldCartCounter));
    } catch {}
    }, [heldCarts, heldCartCounter]);


    const refreshSales = async () => {
    setLoadingSales(true);
    try {
        const r = await fetchWithAuth(`${SALES_API_URL}/api/sales?limit=50`);
        if (!r.ok) throw new Error(await r.text());

        const d = (await r.json()) as BackendSale[];

        const mapped: Sale[] = (Array.isArray(d) ? d : []).map((s) => ({
        id: String(s.id),
        saleCode: s.sale_code ?? String(s.id),
        dateTime: s.date_time ?? "",
        cashier: s.cashier ?? "",
        totalAmount: s.total_amount ?? 0,
        paymentMethod: normalizePaymentType(s.payment_method),
        status: normalizeSaleStatus(s.status),
        }));

        setSalesData(mapped);
    } catch (e) {
        console.error("Sales list fetch error:", e);
    } finally {
        setLoadingSales(false);
    }
    };

    useEffect(() => {
    refreshSales();
    }, []);
    // Ürünleri inventory backend'den çek
    useEffect(() => {
        setLoadingProducts(true);
        fetchWithAuth(`${INVENTORY_API_URL}/inventory/products?sellable_only=true`)
            .then(res => res.json())
            .then((data) => {
                // Map backend products to Product type
                type BackendProduct = {
                    id: number;
                    sku?: string;
                    code?: string;
                    name: string;
                    quantity: number;
                    unit_price?: number;
                    category?: string;
                };
                const allowedCategories: Category[] = ["Tümü", "Elektronik", "Mobilya", "Aksesuar"];
                const mapped = (Array.isArray(data) ? data : []).map((p: BackendProduct) => ({
                    id: p.id,
                    code: p.sku || p.code || '',
                    name: p.name,
                    stock: p.quantity,
                    unitPrice: p.unit_price ?? 0,
                    category: allowedCategories.includes(p.category as Category) ? (p.category as Category) : "Tümü",
                }));
                setProducts(mapped);
                setLoadingProducts(false);
            })
            .catch(() => setLoadingProducts(false));
    }, []);

    
    // Faturaları accounting backend'den çek
useEffect(() => {
  refreshInvoices();
}, []);


    // FİLTRELEME
    const filteredProducts = products.filter(p => {
        const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || p.code.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCategory = selectedCategory === "Tümü" || p.category === selectedCategory;
        return matchesSearch && matchesCategory;
    });

    // Bugünkü satışlar ve ciro hesaplama
    const today = new Date().toISOString().slice(0, 10);
    const todaysSales = salesData.filter(s => s.dateTime && s.dateTime.startsWith(today));
    const todaysSalesCount = todaysSales.length;
    const todaysTurnover = todaysSales.reduce((sum, s) => sum + (s.totalAmount || 0), 0);

    // HESAPLAMALAR
    const subtotal = cart.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
    const kdvTotal = cart.reduce((sum, item) => sum + item.quantity * item.unitPrice * item.kdv, 0);
    const total = Math.max(0, subtotal + kdvTotal - discountAmount);
    const selectedSaleMock = salesData.find((s) => s.id === selectedSaleId) ?? salesData[0];

    // Satış detayını backend'den çek
const fetchSaleDetail = async (saleId: string) => {
  try {
    const res = await fetchWithAuth(`${SALES_API_URL}/api/sales/${saleId}`);
    if (!res.ok) throw new Error(await res.text());
    const data = await res.json();

    // Sale item type for backend response
    type BackendSaleItem = {
      name?: string;
      product_name?: string;
      product?: { name?: string };
      product_id?: number;
      quantity?: number | string;
      unitPrice?: number | string;
      unit_price?: number | string;
      unit_price_try?: number | string;
    };

    // items alanını normalize et
    const items = Array.isArray(data?.items) ? data.items.map((it: BackendSaleItem) => ({
      name: it.name ?? it.product_name ?? it.product?.name ?? `Ürün #${it.product_id ?? ""}`,
      quantity: Number(it.quantity ?? 0),
      unitPrice: Number(it.unitPrice ?? it.unit_price ?? it.unit_price_try ?? 0),
    })) : [];

    setSelectedSale({
      id: String(data?.id ?? saleId),
      saleCode: data?.sale_code ?? data?.saleCode ?? String(data?.id ?? saleId),
      dateTime: data?.date_time ?? data?.dateTime ?? "",
      cashier: data?.cashier ?? "",
      totalAmount: Number(data?.total_amount ?? data?.totalAmount ?? 0),
      paymentMethod: normalizePaymentType(data?.payment_method ?? data?.paymentMethod),
      status: normalizeSaleStatus(data?.status),
      items,
    });
  } catch (e) {
    console.error("Sale detail fetch error:", e);
    setSelectedSale(null);
  }
};


const refreshInvoices = async () => {
  setLoadingInvoices(true);
  try {
    const res = await fetchWithAuth(`${SALES_API_URL}/api/invoices?limit=50`);
    if (!res.ok) throw new Error(await res.text());
    const data = await res.json();

    type BackendInvoice = {
      id: string | number;
      invoice_no?: string | number;
      date?: string;
      customer_name?: string;
      customer?: string;
      amount?: number;
      total_amount?: number;
      sale_id?: string | number;
      saleId?: string | number;
      saleID?: string | number;
      sale?: string | number;
      type?: "E-Fatura" | "Normal";
      status: InvoiceStatus;
    };

    const mapped: Invoice[] = (Array.isArray(data) ? data : []).map((inv: BackendInvoice) => ({
      id: String(inv.id),
      saleId: String(inv.sale_id ?? inv.saleId ?? inv.saleID ?? inv.sale ?? ""),
      date: inv.date ?? "",
      customer: inv.customer_name ?? inv.customer ?? "-",
      amount: inv.amount ?? inv.total_amount ?? 0,
      type: inv.type ?? "Normal",
      status: inv.status ?? "Taslak"
    }));
    setInvoices(mapped);
  } catch (e) {
    console.error("Invoice list fetch error:", e);
  } finally {
    setLoadingInvoices(false);
  }
};


    // Fatura detayını backend'den çek
    const fetchInvoiceDetail = (invoiceId: string) => {
        fetchWithAuth(`${SALES_API_URL}/api/invoices/${invoiceId}`)
            .then(res => res.json())
            .then(data => { setSelectedInvoice(data); setShowInvoiceModal(true); })
            .catch(() => setShowInvoiceModal(false));
    };

    // --- ETKİLEŞİM FONKSİYONLARI ---
    const showNotification = (msg: string) => {
        setNotification(msg);
        setTimeout(() => setNotification(null), 3000);
    };


   const handlePrintReceipt = async (saleId: string) => {
    if (!saleId) return;
    
    try {
        const token = getToken(); // LocalStorage'dan token'ı alan fonksiyonun
        const res = await fetch(`${SALES_API_URL}/api/sales/${saleId}/invoice`, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (res.status === 401) {
            showNotification("❌ Yetkisiz erişim. Lütfen tekrar giriş yapın.");
            return;
        }

        if (!res.ok) throw new Error("PDF oluşturulamadı");

        // Gelen veriyi tarayıcıda indirilebilir dosyaya çevir
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `fatura-${saleId}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        a.remove();
        
        showNotification("✅ Fatura başarıyla indirildi.");
    } catch (e) {
        console.error("İndirme hatası:", e);
        showNotification("❌ Fatura indirilirken bir hata oluştu.");
    }
};

    const handleAddToCart = (product: Product) => {
        const kdv = KDV_PRESETS[product.category] ?? 0.18;
        setCart(prevCart => {
            const existingItem = prevCart.find(item => item.productId === product.id);
            if (existingItem) {
                return prevCart.map(item => item.productId === product.id ? { ...item, quantity: item.quantity + 1 } : item);
            }
            return [...prevCart, { productId: product.id, name: product.name, quantity: 1, unitPrice: product.unitPrice, kdv }];
        });
        showNotification(`✅ ${product.name} sepete eklendi!`);
    };

    const handleRemoveFromCart = (productId: number) => {
        setCart(prevCart => prevCart.filter(item => item.productId !== productId));
    };

const handleRefundSale = async () => {
  if (!selectedSaleId) return;

  try {
    // ⚠️ Endpoint ismi backend’inde farklı olabilir.
    // Repo içinde "refund" aratıp doğru path’i netleştir:
    // ör: POST /api/sales/{id}/refund  veya POST /api/sales/refund/{id}

    const res = await fetchWithAuth(`${SALES_API_URL}/api/sales/${selectedSaleId}/refund`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: "UI refund" }),
    });

    if (!res.ok) throw new Error(await res.text());

    showNotification("✅ İade işlemi tamamlandı");
    await refreshSales();
    await refreshInvoices();        // aşağıda ekleyeceğiz
    await fetchSaleDetail(selectedSaleId);
  } catch (e) {
    console.error("Refund failed:", e);
    showNotification("❌ İade işlemi başarısız (backend endpoint'i kontrol et)");
  }
};



const handleCompletePayment = async () => {
  if (cart.length === 0) return;
  const token = getToken();
  if (!token) {
    showNotification("❌ Oturum süreniz dolmuş, lütfen tekrar giriş yapın.");
    redirectToLogin();
    return;
  }

  try {
    // Backend'in beklediği payload: items[{product_id, quantity, unit_price}], payment_method, discount_amount, cashier
    const payload = {
      items: cart.map(it => ({
        product_id: it.productId,
        quantity: it.quantity,
        unit_price: it.unitPrice,
        product_name: it.name
      })),
      payment_method: paymentType,          // "Nakit" | "Cari" | "Kredi Kartı"
      discount_amount: discountAmount ?? 0,
      cashier: currentUser?.full_name || currentUser?.username || "Bilinmeyen Kasiyer",
    };

    const res = await fetchWithAuth(`${SALES_API_URL}/api/sales`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`Sale create failed: ${res.status} ${txt}`);
    }

    const data = await res.json();
    showNotification(`🎉 Satış oluşturuldu: ${data.sale_code} (${formatCurrency(data.total_amount)})`);
    handlePrintReceipt(data.sale_id);

    await refreshSales();
    await refreshInvoices();


    setIsPaymentModalOpen(false);
    setCart([]);
    setDiscountAmount(0);
  } catch (e) {
    console.error(e);
    showNotification("❌ Satış kaydedilemedi (backend). Console'a bak.");
  }
};


    const applyDiscount = (type: 'percent', value: number) => {
        if (type === 'percent') {
            const disc = subtotal * (value / 100);
            setDiscountAmount(disc);
            showNotification(`🏷️ %${value} indirim uygulandı!`);
        }
    };

    // Beklemeye al fonksiyonu
    const handleHoldCart = (note?: string) => {
        if (cart.length === 0) return;
        setHeldCarts(prev => [...prev, { id: heldCartCounter, cart: [...cart], paymentType, note }]);
        setHeldCartCounter(c => c + 1);
        setCart([]);
        showNotification("Sepet beklemeye alındı!");
    };
    // Beklemedeki sepeti geri yükle
    const handleRestoreHeldCart = (id: number) => {
        const found = heldCarts.find(h => h.id === id);
        if (found) {
            setCart(found.cart);
            setPaymentType(found.paymentType);
            setHeldCarts(prev => prev.filter(h => h.id !== id));
            showNotification("Beklemedeki sepet geri yüklendi!");
        }
    };

    // Sepette ürün adedini değiştir
    const handleChangeCartItemQty = (productId: number, newQty: number, maxStock?: number) => {
        if (newQty < 1) return;
        if (typeof maxStock === "number" && newQty > maxStock) return;
        setCart(prevCart =>
        prevCart.map(item =>
            item.productId === productId ? { ...item, quantity: newQty } : item
        )
        );
    };

    // Satış listesinde satıra tıklayınca fetchSaleDetail(sale.id) çağrılır
    useEffect(() => {
        if (activeTab === "RECORDS" && selectedSaleId) {
            fetchSaleDetail(selectedSaleId);
        }
    }, [activeTab, selectedSaleId]);

    // Fatura detayını sadece satıra tıklayınca fetchInvoiceDetail çağrılır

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
                                <div className="flex justify-between mb-2"><span>İndirim:</span> <span>-{formatCurrency(discountAmount)}</span></div>
                                <div className="flex justify-between mb-2"><span>KDV:</span> <span>{formatCurrency(kdvTotal)}</span></div>
                                <div className="flex justify-between mb-2"><span>Ödeme Tipi:</span> <span>{paymentType}</span></div>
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

            {/* FATURA DETAY MODALI */}
            {showInvoiceModal && selectedInvoice && (
                <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center">
                    <div className="bg-white rounded-xl p-6 w-full max-w-lg relative">
                        <button onClick={() => { setShowInvoiceModal(false); setSelectedInvoice(null); }} className="absolute top-2 right-2 text-gray-400 hover:text-red-500"><X size={20} /></button>
                        <div className="bg-gray-100 p-6">
                            <h3 className="text-lg font-bold text-gray-800">Fatura Detayı</h3>
                            <p className="text-sm text-gray-500 mb-4">{selectedInvoice.id} · {selectedInvoice.date} · {selectedInvoice.customer}</p>
                            <div className="grid grid-cols-2 gap-4 text-sm">
                                <div>
                                    <p className="font-medium text-gray-700">Toplam Tutar</p>
                                    <p className="text-gray-500">{formatCurrency(selectedInvoice.amount)}</p>
                                </div>
                                <div>
                                    <p className="font-medium text-gray-700">Durum</p>
                                    <p className={getInvoiceStatusClasses(selectedInvoice.status)}>{selectedInvoice.status}</p>
                                </div>
                                <div>
                                    <p className="font-medium text-gray-700">Tip</p>
                                    <p className="text-gray-500">{selectedInvoice.type}</p>
                                </div>
                                <div>
                                    <p className="font-medium text-gray-700">Tarih</p>
                                    <p className="text-gray-500">{selectedInvoice.date}</p>
                                </div>
                            </div>
                        </div>
                        <div className="p-6 border-t border-gray-200">
                            <h4 className="text-sm font-semibold text-gray-700 mb-4">Fatura Kalemleri</h4>
                            <div className="space-y-3">
                                {selectedInvoice.items?.map((item, idx) => (
                                    <div key={idx} className="flex justify-between items-center text-sm p-2 bg-gray-50 rounded-lg">
                                        <div className="flex items-center gap-3">
                                            <div className="bg-white p-2 rounded border border-gray-200"><ShoppingCart size={16} className="text-gray-500" /></div>
                                            <div><p className="font-medium text-gray-800">{item.description}</p><p className="text-xs text-gray-500">{item.quantity} x {formatCurrency(item.unitPrice)}</p></div>
                                        </div>
                                        <span className="font-bold text-gray-800">{formatCurrency(item.total)}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                        <div className="p-6 border-t border-gray-200">
                        <button
                        onClick={() => {
                            if (!selectedInvoice?.saleId || Number.isNaN(Number(selectedInvoice.saleId))) {
                            showNotification("❌ Bu faturada saleId yok.");
                            return;
                            }
                            window.open(`${SALES_API_URL}/api/sales/${selectedInvoice.saleId}/invoice`, "_blank");
                        }}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-bold transition flex items-center justify-center gap-2"
                        >
                        <Download size={16} /> PDF İndir
                        </button>

                            <button onClick={() => setShowInvoiceModal(false)} className="w-full text-gray-500 hover:bg-gray-100 py-2 rounded-xl font-medium transition">
                                Kapat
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
                        <h3 className="mt-1 text-2xl font-bold text-gray-900">{loadingSales ? "..." : todaysSalesCount}</h3>
                        <p className="text-xs text-green-500 mt-1 flex items-center gap-1"><Plus size={12} /> Düne göre artış</p>
                    </div>
                    <div className="p-3 bg-blue-50 rounded-xl text-blue-600"><ShoppingCart size={24} /></div>
                </div>
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-start justify-between">
                    <div>
                        <p className="text-xs font-bold uppercase text-gray-400">Bugünkü Ciro</p>
                        <h3 className="mt-1 text-2xl font-bold text-gray-900">{loadingSales ? "..." : formatCurrency(todaysTurnover)}</h3>
                        <p className="text-xs text-gray-500 mt-1">POS & satış kayıtlarına göre.</p>
                    </div>
                    <div className="p-3 bg-green-50 rounded-xl text-green-600"><Wallet size={24} /></div>
                </div>
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-start justify-between">
                    <div>
                        <p className="text-xs font-bold uppercase text-gray-400">Açık Fatura</p>
                        <h3 className="mt-1 text-2xl font-bold text-gray-900">{invoices.filter((i) => i.status === "Taslak").length}</h3>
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
                                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>Kasiyer: {currentUser?.full_name || "Yükleniyor..."}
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
                                                <th className="px-4 py-3 text-left">KDV</th>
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
                                                            <div className="flex items-center justify-center gap-2">
                                                                <button onClick={() => handleChangeCartItemQty(item.productId, item.quantity - 1, products.find(p => p.id === item.productId)?.stock)} className="w-8 h-8 flex items-center justify-center text-gray-500 hover:bg-gray-100 rounded-lg transition">
                                                                    <Minus size={16} />
                                                                </button>
                                                                <input
                                                                    type="number"
                                                                    min={1}
                                                                    max={products.find(p => p.id === item.productId)?.stock || 99}
                                                                    value={item.quantity}
                                                                    onChange={e => handleChangeCartItemQty(item.productId, Number(e.target.value), products.find(p => p.id === item.productId)?.stock)}
                                                                    className="w-12 border border-gray-300 rounded-md px-1 py-1 text-center text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                                                                />
                                                                <button onClick={() => handleChangeCartItemQty(item.productId, item.quantity + 1, products.find(p => p.id === item.productId)?.stock)} className="w-8 h-8 flex items-center justify-center text-gray-500 hover:bg-gray-100 rounded-lg transition">
                                                                    <Plus size={16} />
                                                                </button>
                                                            </div>
                                                        </td>
                                                        <td className="px-4 py-3 font-medium text-gray-800">{formatCurrency(lineTotal)}</td>
                                                        <td className="px-4 py-3">{item.kdv * 100}%</td>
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
                                    <button
                                        onClick={() => setPaymentType("Kredi Kartı")}
                                        className={`border py-2 rounded-lg text-xs font-bold flex flex-col items-center gap-1
                                        ${paymentType === "Kredi Kartı" ? "border-blue-500 bg-blue-50 text-blue-700" : "border-gray-200 text-gray-600 hover:bg-gray-50"}`}
                                    >
                                        <CreditCard size={16} /> Kredi Kartı
                                    </button>

                                    <button
                                        onClick={() => setPaymentType("Nakit")}
                                        className={`border py-2 rounded-lg text-xs font-bold flex flex-col items-center gap-1
                                        ${paymentType === "Nakit" ? "border-blue-500 bg-blue-50 text-blue-700" : "border-gray-200 text-gray-600 hover:bg-gray-50"}`}
                                    >
                                        <Banknote size={16} /> Nakit
                                    </button>

                                    <button
                                        onClick={() => setPaymentType("Cari")}
                                        className={`border py-2 rounded-lg text-xs font-bold flex flex-col items-center gap-1
                                        ${paymentType === "Cari" ? "border-blue-500 bg-blue-50 text-blue-700" : "border-gray-200 text-gray-600 hover:bg-gray-50"}`}
                                    >
                                        <Wallet size={16} /> Cari
                                    </button>
                                    </div>

                                </div>
                            </div>
                            <div className="space-y-2">
                                <button onClick={() => setIsPaymentModalOpen(true)} className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl text-sm font-bold transition flex items-center justify-center gap-2 shadow-lg shadow-blue-200 active:scale-95">
                                    <CheckCircle size={18} /> Ödemeyi Tamamla
                                </button>
                                <div className="grid grid-cols-2 gap-2">
                                    <button onClick={() => { setCart([]); setDiscountAmount(0); }} className="bg-red-50 hover:bg-red-100 text-red-600 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 border border-red-100"><X size={16} /> İptal Et</button>
                                    <button onClick={() => handleHoldCart()} className="bg-gray-50 hover:bg-gray-100 text-gray-700 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 border border-gray-200">
                                        <Save size={16} /> Beklemeye Al
                                    </button>
                                </div>
                            </div>
                            {/* BEKLEMEDEKİ SEPETLER LİSTESİ */}
                                    {heldCarts.length > 0 && (
                                    <div className="mt-3 bg-white rounded-xl border border-gray-200 p-3">
                                        <div className="text-xs font-bold text-gray-500 uppercase mb-2">
                                        Beklemedeki Sepetler
                                        </div>

                                        <div className="space-y-2">
                                        {heldCarts.map((h) => (
                                            <button
                                            key={h.id}
                                            onClick={() => handleRestoreHeldCart(h.id)}
                                            className="w-full flex items-center justify-between p-2 rounded-lg border border-gray-200 hover:bg-gray-50"
                                            >
                                            <div className="text-left">
                                                <div className="text-sm font-semibold text-gray-800">
                                                Sepet #{h.id} • {h.paymentType}
                                                </div>
                                                <div className="text-xs text-gray-500">
                                                {h.note ?? `${h.cart.length} kalem`}
                                                </div>
                                            </div>

                                            <span className="text-xs font-bold text-blue-600">Geri Yükle</span>
                                            </button>
                                        ))}
                                        </div>
                                    </div>
                                    )}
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
                                        {salesData.map((sale) => (
                                            <tr key={sale.id} className={`hover:bg-blue-50 cursor-pointer transition ${sale.id === selectedSaleId ? "bg-blue-50/60 ring-1 ring-blue-200" : ""}`} onClick={() => setSelectedSaleId(sale.id)}>
                                                <td className="px-4 py-3 font-mono text-xs text-blue-600 font-medium">{sale.saleCode}</td>
                                                <td className="px-4 py-3 text-gray-600">
                                                    {sale.dateTime ? (
                                                        <>{sale.dateTime.split(' ')[1]} <span className="text-gray-400 text-xs">{sale.dateTime.split(' ')[0]}</span></>
                                                    ) : "-"}
                                                </td>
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
                                <div><h2 className="text-lg font-bold text-gray-800">{selectedSale?.id}</h2><p className="text-xs text-gray-500">{selectedSale?.dateTime} · {selectedSale?.cashier}</p></div>
                                <span className={getSaleStatusClasses(selectedSaleMock.status)}>{selectedSaleMock.status}</span>
                            </div>
                            <div className="flex-1 overflow-auto">
                                <h3 className="text-xs font-bold text-gray-400 uppercase mb-3">Satış Kalemleri</h3>
                                <div className="space-y-3">
                                    {selectedSale?.items?.map((item, idx) => (
                                        <div key={idx} className="flex justify-between items-center text-sm p-2 bg-gray-50 rounded-lg">
                                            <div className="flex items-center gap-3">
                                                <div className="bg-white p-2 rounded border border-gray-200"><ShoppingCart size={16} className="text-gray-500" /></div>
                                                <div><p className="font-medium text-gray-800">{item.name}</p><p className="text-xs text-gray-500">{item.quantity} x {formatCurrency(item.unitPrice)}</p></div>
                                            </div>
                                            <span className="font-bold text-gray-800">{formatCurrency(item.quantity * item.unitPrice)}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div className="mt-4 grid grid-cols-2 gap-3">
                                <button
                                onClick={() => handlePrintReceipt(selectedSaleId)}
                                disabled={!selectedSaleId}
                                className="flex items-center justify-center gap-2 border border-gray-300 text-gray-700 py-2.5 rounded-xl text-sm font-semibold hover:bg-gray-50 disabled:opacity-50"
                                >
                                <Printer size={16} /> Fiş Yazdır
                                </button>

                                  <button
                                    onClick={handleRefundSale}
                                    disabled={!selectedSaleId || selectedSaleMock.status !== "Tamamlandı"}
                                    className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition
                                    ${selectedSaleMock.status === "Tamamlandı"
                                        ? "bg-red-50 text-red-700 border border-red-200 hover:bg-red-100"
                                        : "bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed"}`}
                                >
                                    İade Yap
                                </button>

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
                                    {invoices.map((inv) => (
                                        <tr key={inv.id} className="hover:bg-blue-50 transition" onClick={() => fetchInvoiceDetail(inv.id)}>
                                            <td className="px-4 py-3 font-mono text-xs text-blue-600 font-medium">{inv.id}</td>
                                            <td className="px-4 py-3 font-mono text-xs text-gray-500">{inv.saleId}</td>
                                            <td className="px-4 py-3 font-medium text-gray-800">{inv.customer}</td>
                                            <td className="px-4 py-3">{formatCurrency(inv.amount)}</td>
                                            <td className="px-4 py-3 text-xs">{inv.type}</td>
                                            <td className="px-4 py-3"><span className={getInvoiceStatusClasses(inv.status)}>{inv.status}</span></td>
                                            <td className="px-4 py-3 text-right">
                                            <button
                                            className="text-gray-400 hover:text-red-500 transition"
                                            onClick={(e) => {
                                                e.stopPropagation();

                                                if (!inv.saleId || Number.isNaN(Number(inv.saleId))) {
                                                showNotification("❌ Bu faturada saleId yok (invoice mapping düzelt).");
                                                return;
                                                }

                                                window.open(`${SALES_API_URL}/api/sales/${inv.saleId}/invoice`, "_blank");
                                            }}
                                            >
                                            <Download size={16} />
                                            </button>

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
