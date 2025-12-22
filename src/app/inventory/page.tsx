"use client";
import React, { useState, useEffect, useCallback  } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { Package, Box, QrCode, Plus, Minus, Search, AlertTriangle, Monitor, Truck, X, Printer, UserPlus, TrendingUp, TrendingDown, BarChart3, Download } from 'lucide-react';
import { useRouter } from "next/navigation";
// Tip Tanımları (Types)
interface StockItem {
  id: number;
  barcode: string;
  name: string;
  category: string;
  quantity: number;
  minStock: number;
  price: string; // Deprecated, kept for form compatibility
  unit_price: number;
  unit_cost: number;
  is_sellable?: boolean;
  location?: string;
  supplier?: string;
}

interface Asset {
  id: number;
  name: string;
  serial: string;
  category: string; // IT, Araç, Mobilya
  assignedTo: string; // Personel adı veya "-"
  status: 'Kullanımda' | 'Boşta' | 'Bakımda';
  purchaseDate: string;
  value?: string;
}

type StockMovement = {
  id: number;
  itemName: string;
  type: 'Giriş' | 'Çıkış';
  quantity: number;
  date: string;
  user: string;
};

// Python API'den gelen ürün tipi (products tablosu)
interface ApiProduct {
  id: number;
  sku: string;
  name: string;
  category_id: number | null;
  supplier_id: number | null;
  unit: string;
  barcode: string | null;
  min_stock: number;
  is_active: boolean;
  created_at: string;
  quantity: number;
  unit_price: number;
  unitCost: number;
  is_sellable: boolean;
}

export default function InventoryPage() {
  // Sekme Yönetimi (Stoklar vs Demirbaşlar vs Hareketler)
  const [activeTab, setActiveTab] = useState<'stocks' | 'assets' | 'movements'>('stocks');
  const router = useRouter();

  // Modal Yönetimi
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isAssetAssignModalOpen, setIsAssetAssignModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<StockItem | null>(null);
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Tümü');

  // API yükleme durumu
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);


  //JWT AUTH CHECK
const cleanToken = (t: string | null) => {
  if (!t) return null;
  const v = t.trim();
  if (!v) return null;
  if (v === "undefined" || v === "null") return null;
  return v;
};

const getToken = useCallback(() =>
  cleanToken(localStorage.getItem("admin_token")) ||
  cleanToken(localStorage.getItem("token")) ||
  cleanToken(localStorage.getItem("access_token"))
, []);

const getAuthHeader = useCallback((): Record<string, string> => {
  const t = getToken();
  return t ? { Authorization: `Bearer ${t}` } : {};
}, [getToken]);

useEffect(() => {
  const t = getToken();
  if (!t) router.replace("/login?next=/inventory");
}, [router, getToken]);







  // --- STOK VERİLERİ VE YÖNETİMİ ---
  // Artık mock değil, backend'den gelecek:
  const [stocks, setStocks] = useState<StockItem[]>([]);





  // Backend'den stokları çek
  useEffect(() => {
    async function loadStocks() {
      try {
        setLoading(true);
        setError(null);

        const INVENTORY_API_BASE =
          process.env.NEXT_PUBLIC_INVENTORY_API_URL ?? "http://localhost:5002";
        const t = getToken();
        if (!t) {
          router.replace("/login?next=/inventory");
          return;
        }

        //bunu silmeyi unutmayalım
        console.log("TOKEN:", getToken());
        console.log("AUTH HEADER:", getAuthHeader());

        const res = await fetch(`${INVENTORY_API_BASE}/inventory/products`, {
          headers: getAuthHeader(),
        });
        if (res.status === 401) {
          router.replace("/login?next=/inventory");
          return;
        }

        if (!res.ok) {
          throw new Error(`API hata: ${res.status}`);
        }

        const data: ApiProduct[] = await res.json();

        // API'den gelen ürünleri UI'ın beklediği StockItem tipine çevir
        const mapped: StockItem[] = data.map((p: ApiProduct) => ({
          id: p.id,
          barcode: p.barcode ?? "",
          name: p.name,
          // Şimdilik kategori, lokasyon, tedarikçi DB'de yok → placeholder
          category: "Genel",
          quantity: p.quantity,
          minStock: p.min_stock,
          price: typeof (p as { unit_price?: number }).unit_price !== "undefined" ? String((p as { unit_price?: number }).unit_price) : "0", // If unit_price is not in ApiProduct, keep this fallback
          unit_price: (p as { unit_price?: number }).unit_price ?? 0.0,
          unit_cost: (p as { unitCost?: number }).unitCost ?? 0.0,
          is_sellable: Boolean(p.is_sellable),
          location: "",
          supplier: ""
        }));

        setStocks(mapped);
      } catch (err) {
        if (err instanceof Error) {
          console.error("Stoklar yüklenirken hata:", err);
          setError(err.message ?? "Bilinmeyen hata");
        } else {
          setError("Bilinmeyen hata");
        }
      } finally {
        setLoading(false);
      }
    }

    loadStocks();
  }, [getAuthHeader, getToken, router]);

  // --- STOK HAREKETLERİ ---
  const [movements, setMovements] = useState<StockMovement[]>([]);

  const loadMovements = useCallback(async () => {
    try {
      const INVENTORY_API_BASE =
        process.env.NEXT_PUBLIC_INVENTORY_API_URL ?? "http://localhost:5002";
      const t = getToken();
      if (!t) return;

      const res = await fetch(`${INVENTORY_API_BASE}/inventory/movements?days=30&limit=200`, {
        headers: getAuthHeader(),
      });
      if (res.status === 401) {
        router.replace("/login?next=/inventory");
        return;
      }
      if (!res.ok) {
        throw new Error(`Hareketler yüklenemedi: ${res.status}`);
      }

      const data: StockMovement[] = await res.json();
      setMovements(data);
    } catch (err) {
      console.error("Stok hareketleri yüklenirken hata:", err);
    }
  }, [getAuthHeader, getToken, router]);

  useEffect(() => {
    if (activeTab === "movements") {
      loadMovements();
    }
  }, [activeTab, loadMovements]);

  // Hızlı Stok Giriş/Çıkış Fonksiyonu
const updateStock = async (id: number, change: number) => {
  // Önce ilgili ürünü bul
  const target = stocks.find((item) => item.id === id);
  if (!target) return;

  const newQty = Math.max(target.quantity + change, 0);

  // Optimistic update: önce ekranda göster, sonra API'ye yaz
  setStocks((prev) =>
    prev.map((i) => (i.id === id ? { ...i, quantity: newQty } : i))
  );




  // Hareket kaydı ekle (lokal)
  if (change !== 0) {
    const newMovement: StockMovement = {
      id: Date.now(),
      itemName: target.name,
      type: change > 0 ? 'Giriş' : 'Çıkış',
      quantity: Math.abs(change),
      date: new Date().toISOString().split('T')[0],
      user: 'Admin'
    };
    setMovements((prev) => [newMovement, ...prev]);
  }

  try {
    const INVENTORY_API_BASE =
     process.env.NEXT_PUBLIC_INVENTORY_API_URL ?? "http://localhost:5002";

    const res = await fetch(`${INVENTORY_API_BASE}/inventory/products/${id}/quantity`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeader(),
      },
      body: JSON.stringify({
        quantity: newQty,
        reason: "manual_adjustment",
        docType: "INVENTORY_ADJUSTMENT",
        docId: String(Date.now()),
        unitCost: target.unit_cost ?? 0,
      }),
    });

    if (!res.ok) {
      console.error("API quantity update failed", res.status);
      // Hata olursa eski değeri geri yüklemek istersen:
      // setStocks(stocks);  // (gerek görürsen ekleyebilirsin)
    } else {
      // Backend hareket kaydı yazıyor; hareket sekmesi açıksa yenile
      if (activeTab === "movements") {
        loadMovements();
      }
      // İstersen response'tan gelen son halle state'i senkronize edebilirsin:
      // const updated = await res.json();
      // setStocks(prev => prev.map(item => item.id === id ? { ...item, quantity: updated.quantity } : item));
    }
  } catch (err) {
    if (err instanceof Error) {
      console.error("Quantity update error:", err);
    }
    // İstersen revert logic
  }
};


  // Stok Düzenleme Modal Aç
  const handleEditStock = (item: StockItem) => {
    setSelectedItem(item);
    setStockForm({
      name: item.name,
      barcode: item.barcode,
      category: item.category,
      price: String(item.unit_price ?? 0),
      minStock: String(item.minStock),
      quantity: String(item.quantity),
      location: item.location || '',
      supplier: item.supplier || '',
      isSellable: Boolean(item.is_sellable), // Varsayılan, backend'den gelen değer kullanılacak
      unitCost: item.unit_cost !== undefined ? String(item.unit_cost) : ''
    });
    setIsEditModalOpen(true);
  };

  // Stok Düzenleme Kaydet
  const handleUpdateStock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    
    // Backend'e güncelleme gönder
    const INVENTORY_API_BASE =
      process.env.NEXT_PUBLIC_INVENTORY_API_URL ?? "http://localhost:5002";

    fetch(`${INVENTORY_API_BASE}/inventory/products/${selectedItem.id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeader(),
      },
      body: JSON.stringify({
        name: stockForm.name,
        is_sellable: stockForm.isSellable,
        unit: "pcs",
        min_stock: Number(stockForm.minStock),
        quantity: Number(stockForm.quantity) || 0,
        unit_price: Number(stockForm.price) || 0,
        unitCost: Number(stockForm.unitCost) || 0,
      })
    }).catch(err => console.error("Ürün güncelleme hatası:", err));
    
    setStocks(stocks.map(item => item.id === selectedItem.id ? {
      ...item,
      name: stockForm.name,
      barcode: stockForm.barcode,
      category: stockForm.category,
      price: stockForm.price,
      minStock: Number(stockForm.minStock),
      quantity: Number(stockForm.quantity),
      location: stockForm.location,
      supplier: stockForm.supplier
    } : item));
    setIsEditModalOpen(false);
    setSelectedItem(null);
    setStockForm({ name: '', barcode: '', category: '', price: '', minStock: '', quantity: '', location: '', supplier: '', isSellable: true, unitCost: '' });
  };

  // Stok Silme Modal Aç
  const handleDeleteStock = (item: StockItem) => {
    setSelectedItem(item);
    setIsDeleteModalOpen(true);
  };

  // Stok Silme Onayla
  const confirmDeleteStock = async () => {
    
    if (!selectedItem) return;
    const INVENTORY_API_BASE =
      process.env.NEXT_PUBLIC_INVENTORY_API_URL ?? "http://localhost:5002";
    await fetch(`${INVENTORY_API_BASE}/inventory/products/${selectedItem.id}`, {
      method: "DELETE",
      headers: { ...getAuthHeader() },
    });
    setStocks(stocks.filter(item => item.id !== selectedItem.id));
    setIsDeleteModalOpen(false);
    setSelectedItem(null);
    
  };

  // Demirbaş Zimmet Modal Aç
  const handleAssetAssign = (asset: Asset) => {
    setSelectedAsset(asset);
    setAssetForm({
      name: asset.name,
      serial: asset.serial,
      category: asset.category,
      assignedTo: asset.assignedTo === '-' ? '' : asset.assignedTo,
      status: asset.status,
      value: asset.value || ''
    });
    setIsAssetAssignModalOpen(true);
  };

  // Demirbaş Güncelleme Kaydet
  const handleUpdateAsset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAsset) return;
    const INVENTORY_API_BASE =
      process.env.NEXT_PUBLIC_INVENTORY_API_URL ?? "http://localhost:5002";

    fetch(`${INVENTORY_API_BASE}/inventory/assets/${selectedAsset.id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeader(),
      },
      body: JSON.stringify({
        name: assetForm.name,
        serial: assetForm.serial,
        category: assetForm.category,
        assigned_to: assetForm.assignedTo || '-',
        status: assetForm.status,
        purchase_date: selectedAsset.purchaseDate,
        value: Number(assetForm.value) || 0
      })
    })
      .then(res => res.json())
      .then((updated) => {
        setAssets(assets.map(asset => asset.id === selectedAsset.id ? {
          id: updated.id,
          name: updated.name,
          serial: updated.serial,
          category: updated.category,
          assignedTo: updated.assigned_to || '-',
          status: updated.status,
          purchaseDate: updated.purchase_date,
          value: String(updated.value ?? 0)
        } : asset));
      })
      .catch(err => console.error("Demirbaş güncelleme hatası:", err));
    setIsAssetAssignModalOpen(false);
    setSelectedAsset(null);
    setAssetForm({ name: '', serial: '', category: '', assignedTo: '', status: 'Boşta', value: '' });
  };

  // --- DEMİRBAŞ (ASSET) VERİLERİ ---
  const [assets, setAssets] = useState<Asset[]>([]);

  // API'den gelen demirbaş tipi (assets tablosu)
  interface ApiAsset {
    id: number;
    name: string;
    serial: string;
    category: string;
    assigned_to?: string;
    status: 'Kullanımda' | 'Boşta' | 'Bakımda';
    purchase_date: string;
    value?: number;
  }

  // Backend'den demirbaşları çek
  // Backend'den demirbaşları çek
useEffect(() => {
  async function loadAssets() {
    try {
      const t = getToken();
      if (!t) {
        router.replace("/login?next=/inventory");
        return;
      }

      const INVENTORY_API_BASE =
        process.env.NEXT_PUBLIC_INVENTORY_API_URL ?? "http://localhost:5002";

      const res = await fetch(`${INVENTORY_API_BASE}/inventory/assets`, {
        headers: getAuthHeader(),
      });

      if (res.status === 401) {
        router.replace("/login?next=/inventory");
        return;
      }

      if (!res.ok) throw new Error(`Asset API hata: ${res.status}`);

      const data: ApiAsset[] = await res.json();

      const mapped: Asset[] = data.map((a: ApiAsset) => ({
        id: a.id,
        name: a.name,
        serial: a.serial,
        category: a.category,
        assignedTo: a.assigned_to || "-",
        status: a.status,
        purchaseDate: a.purchase_date,
        value: String(a.value ?? 0),
      }));

      setAssets(mapped);
    } catch (err) {
      console.error("Demirbaşlar yüklenirken hata:", err);
    }
  }

  loadAssets();
}, [router, getAuthHeader, getToken]);


  // --- FORM STATE ---
  const [stockForm, setStockForm] = useState({ name: '', barcode: '', category: '', price: '', minStock: '', quantity: '', location: '', supplier: '', isSellable: true, unitCost: '', });
  const [assetForm, setAssetForm] = useState({ name: '', serial: '', category: '', assignedTo: '', status: 'Boşta', value: '' });

  // Filtrelenmiş stoklar
  const filteredStocks = stocks.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          item.barcode.includes(searchQuery);
    const matchesCategory = selectedCategory === 'Tümü' || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Kategoriler
  const categories = ['Tümü', ...Array.from(new Set(stocks.map(s => s.category)))];

  // İstatistikler
  const criticalStockCount = stocks.filter(s => s.quantity <= s.minStock).length;
  const totalStockValue = stocks.reduce((acc, s) => acc + (s.quantity * (s.unit_price ?? 0)), 0);
  const totalAssetValue = assets.reduce((acc, a) => acc + Number(a.value || 0), 0);

  // Yeni Kayıt Ekleme
  const handleAddItem = (e: React.FormEvent) => {
          e.preventDefault();
          if (activeTab === 'stocks') {
            const newItem: StockItem = {
              id: Date.now(),
              name: stockForm.name,
              barcode: stockForm.barcode,
              category: stockForm.category,
              price: stockForm.price,
              minStock: Number(stockForm.minStock),
              quantity: Number(stockForm.quantity),
              location: stockForm.location,
              supplier: stockForm.supplier,
              is_sellable: stockForm.isSellable,
              unit_price: Number(stockForm.price) || 0,
              unit_cost: Number(stockForm.unitCost) || 0
            };
            setStocks([...stocks, newItem]);
            
            // Backend'e yeni ürün gönder
            const INVENTORY_API_BASE = process.env.NEXT_PUBLIC_INVENTORY_API_URL ?? "http://localhost:5002";
            fetch(`${INVENTORY_API_BASE}/inventory/products`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                ...getAuthHeader(),
              },
              body: JSON.stringify({
                sku: stockForm.barcode,
                name: stockForm.name,
                quantity: Number(stockForm.quantity),
                is_sellable: stockForm.isSellable,
                unit: "pcs",
                unitCost: Number(stockForm.unitCost) || 0,
                min_stock: Number(stockForm.minStock) || 0,
                unit_price: Number(stockForm.price)
              })
            }).catch((err: unknown) => {
              if (err instanceof Error) {
                console.error("Ürün ekleme hatası:", err);
              }
            });
            
            // Hareket kaydı ekle
            const newMovement: StockMovement = {
              id: Date.now(),
              itemName: stockForm.name,
              type: 'Giriş',
              quantity: Number(stockForm.quantity),
              date: new Date().toISOString().split('T')[0],
              user: 'Admin'
            };
            setMovements((prev) => [newMovement, ...prev]);
          } else {
            // Backend'e yeni demirbaş gönder
            const INVENTORY_API_BASE = process.env.NEXT_PUBLIC_INVENTORY_API_URL ?? "http://localhost:5002";
            fetch(`${INVENTORY_API_BASE}/inventory/assets`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                ...getAuthHeader(),
              },
              body: JSON.stringify({
                name: assetForm.name,
                serial: assetForm.serial,
                category: assetForm.category,
                assigned_to: assetForm.assignedTo || '-',
                status: assetForm.status,
                purchase_date: new Date().toISOString().split('T')[0],
                value: Number(assetForm.value) || 0
              })
            })
              .then(res => res.json())
              .then((created) => {
                setAssets([...assets, {
                  id: created.id,
                  name: created.name,
                  serial: created.serial,
                  category: created.category,
                  assignedTo: created.assigned_to || '-',
                  status: created.status,
                  purchaseDate: created.purchase_date,
                  value: String(created.value ?? 0)
                }]);
              })
              .catch(err => console.error("Demirbaş ekleme hatası:", err));
          }
          setIsModalOpen(false);
          // Formları temizle
          setStockForm({ name: '', barcode: '', category: '', price: '', minStock: '', quantity: '', location: '', supplier: '', isSellable: true, unitCost: '' });
          setAssetForm({ name: '', serial: '', category: '', assignedTo: '', status: 'Boşta', value: '' });
  };

  // API loading / error durumları (UI kırılmasın diye)
  if (loading) {
    return (
      <DashboardLayout title="Varlık ve Stok Yönetimi">
        <div className="p-6">Stok verileri yükleniyor...</div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout title="Varlık ve Stok Yönetimi">
        <div className="p-6 text-red-600">Hata: {error}</div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Varlık ve Stok Yönetimi">
      
      {/* KPI Kartları */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition">
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
              <Package size={24} />
            </div>
            <TrendingUp className="text-green-500" size={20} />
          </div>
          <p className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-1">Toplam Ürün Çeşidi</p>
          <h3 className="text-3xl font-bold text-gray-900">{stocks.length}</h3>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition">
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 bg-red-50 text-red-600 rounded-xl">
              <AlertTriangle size={24} />
            </div>
            <TrendingDown className="text-red-500" size={20} />
          </div>
          <p className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-1">Kritik Stok</p>
          <h3 className="text-3xl font-bold text-red-600">{criticalStockCount}</h3>
        </div>

        <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-6 rounded-2xl shadow-lg text-white">
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 bg-white/20 rounded-xl">
              <BarChart3 size={24} />
            </div>
          </div>
          <p className="text-blue-100 text-xs font-bold uppercase tracking-wider mb-1">Stok Değeri</p>
          <h3 className="text-2xl font-bold">₺{totalStockValue.toLocaleString()}</h3>
        </div>

        <div className="bg-gradient-to-br from-indigo-500 to-indigo-600 p-6 rounded-2xl shadow-lg text-white">
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 bg-white/20 rounded-xl">
              <Monitor size={24} />
            </div>
          </div>
          <p className="text-indigo-100 text-xs font-bold uppercase tracking-wider mb-1">Demirbaş Değeri</p>
          <h3 className="text-2xl font-bold">₺{totalAssetValue.toLocaleString()}</h3>
        </div>
      </div>

      {/* Üst Sekmeler (Tabs) */}
      <div className="flex space-x-1 bg-gray-200 p-1 rounded-xl w-fit mb-6">
        <button 
          onClick={() => setActiveTab('stocks')}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-bold transition-all ${activeTab === 'stocks' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
        >
          <Package size={18} /> Ürün Stokları
        </button>
        <button 
          onClick={() => setActiveTab('assets')}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-bold transition-all ${activeTab === 'assets' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
        >
          <Monitor size={18} /> Demirbaşlar
        </button>
        <button 
          onClick={() => setActiveTab('movements')}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-bold transition-all ${activeTab === 'movements' ? 'bg-white text-green-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
        >
          <TrendingUp size={18} /> Stok Hareketleri
        </button>
      </div>

      {/* Aksiyon Barı */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-6 bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
        <div className="flex gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:flex-initial">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={activeTab === 'stocks' ? "Barkod veya ürün ara..." : activeTab === 'assets' ? "Seri no ara..." : "Hareket ara..."}
              className="pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg md:w-72 w-full focus:outline-none focus:ring-2 focus:ring-blue-500 transition" 
            />
          </div>
          {activeTab === 'stocks' && (
            <select 
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
            </select>
          )}
        </div>
        <div className="flex gap-2 w-full md:w-auto">
          <button className="p-2.5 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 transition">
            <Download size={20} />
          </button>
          {activeTab !== 'movements' && (
            <button 
              onClick={() => setIsModalOpen(true)}
              className={`px-4 py-2.5 rounded-lg text-white font-bold flex items-center gap-2 shadow-lg transition flex-1 md:flex-initial justify-center ${activeTab === 'stocks' ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-200' : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200'}`}
            >
              <Plus size={20} />
              {activeTab === 'stocks' ? 'Yeni Ürün Ekle' : 'Yeni Demirbaş Ekle'}
            </button>
          )}
        </div>
      </div>


      {/* --- STOK TABLOSU GÖRÜNÜMÜ --- */}
      {activeTab === 'stocks' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Ürün Detayı</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Kategori</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Lokasyon</th>
                <th className="px-6 py-4 text-center text-xs font-semibold text-gray-500 uppercase">Satılabilir</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Stok Durumu</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Birim Fiyat</th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase">Hızlı İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredStocks.map((item) => {
                const isCritical = item.quantity <= item.minStock;
                return (
                  <tr key={item.id} className={`hover:bg-gray-50 transition ${isCritical ? 'bg-red-50/30' : ''}`}>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="bg-gray-100 p-2 rounded-lg text-gray-600"><Box size={20} /></div>
                        <div>
                          <div className="font-bold text-gray-900">{item.name}</div>
                          <div className="text-xs text-gray-500 flex items-center gap-1"><QrCode size={12} /> {item.barcode}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 rounded bg-gray-100 text-xs font-medium text-gray-600 border border-gray-200">{item.category}</span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      <div className="flex items-center gap-1">
                        <Package size={14} className="text-gray-400" />
                        {item.location || 'Belirtilmemiş'}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">
                        {item.is_sellable ? "✓ POS" : "—"}

                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <span className={`text-sm font-bold ${isCritical ? 'text-red-600' : 'text-gray-800'}`}>
                          {item.quantity} Adet
                        </span>
                        {isCritical && (
                          <div className="group relative">
                            <AlertTriangle size={16} className="text-red-500 cursor-help" />
                            <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-black text-white text-xs rounded opacity-0 group-hover:opacity-100 transition w-max">
                              Kritik Seviye (Min: {item.minStock})
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="w-24 h-1.5 bg-gray-200 rounded-full mt-1.5 overflow-hidden">
                        <div 
                          className={`h-full rounded-full ${isCritical ? 'bg-red-500' : 'bg-green-500'}`} 
                          style={{ width: `${Math.min((item.quantity / (item.minStock * 3)) * 100, 100)}%` }}
                        ></div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">₺{Number(item.unit_price).toLocaleString()}</td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => updateStock(item.id, -1)} className="p-1.5 rounded-lg border border-gray-300 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition" title="Stok Azalt">
                          <Minus size={16} />
                        </button>
                        <button onClick={() => updateStock(item.id, 1)} className="p-1.5 rounded-lg border border-gray-300 hover:bg-green-50 hover:text-green-600 hover:border-green-200 transition" title="Stok Arttır">
                          <Plus size={16} />
                        </button>
                        <button onClick={() => handleEditStock(item)} className="p-1.5 border rounded-lg hover:bg-blue-50 text-gray-500 hover:text-blue-600 transition" title="Düzenle">
                          <Printer size={16}/>
                        </button>
                        <button onClick={() => handleDeleteStock(item)} className="p-1.5 border rounded-lg hover:bg-red-50 text-gray-500 hover:text-red-600 transition" title="Sil">
                          <X size={16}/>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
          {filteredStocks.length === 0 && (
            <div className="p-12 text-center text-gray-500">
              <Package size={48} className="mx-auto mb-3 text-gray-300" />
              <p className="font-bold">Sonuç bulunamadı</p>
              <p className="text-sm">Arama kriterlerinizi değiştirip tekrar deneyin</p>
            </div>
          )}
        </div>
      )}

      {/* --- DEMİRBAŞ KART GÖRÜNÜMÜ --- */}
      {activeTab === 'assets' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
          {assets.map((asset) => (
            <div key={asset.id} className="bg-white p-5 rounded-2xl shadow-sm border border-gray-200 hover:shadow-md transition group">
              <div className="flex justify-between items-start mb-4">
                <div className={`h-12 w-12 rounded-xl flex items-center justify-center text-white shadow-md ${asset.category === 'Araç' ? 'bg-orange-500' : 'bg-indigo-500'}`}>
                  {asset.category === 'Araç' ? <Truck size={24} /> : <Monitor size={24} />}
                </div>
                <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                  asset.status === 'Kullanımda' ? 'bg-blue-100 text-blue-700' : 
                  asset.status === 'Boşta' ? 'bg-gray-100 text-gray-700' : 'bg-yellow-100 text-yellow-700'
                }`}>
                  {asset.status}
                </span>
              </div>
              <h4 className="font-bold text-lg text-gray-900 mb-1">{asset.name}</h4>
              <p className="text-xs text-gray-400 font-mono mb-4 uppercase">SN: {asset.serial}</p>
              
              <div className="space-y-2 border-t border-gray-100 pt-4">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Zimmetli:</span>
                  <span className="font-medium text-gray-900">{asset.assignedTo}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Alım Tarihi:</span>
                  <span className="font-medium text-gray-900">{asset.purchaseDate}</span>
                </div>
                <div className="flex justify-between text-sm border-t pt-2">
                  <span className="text-gray-500">Değer:</span>
                  <span className="font-bold text-indigo-600">₺{Number(asset.value || 0).toLocaleString()}</span>
                </div>
                <button onClick={() => handleAssetAssign(asset)} className="w-full mt-2 py-2 border border-indigo-200 rounded-lg text-sm font-bold text-indigo-600 hover:bg-indigo-50 flex items-center justify-center gap-2 transition">
                    <UserPlus size={16}/> Zimmetle / Düzenle
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* --- STOK HAREKETLER\u0130 TABLOSU --- */}
      {activeTab === 'movements' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className="p-6 border-b border-gray-100">
            <h3 className="font-bold text-lg text-gray-800">Stok Giriş/Çıkış Hareketleri</h3>
            <p className="text-sm text-gray-500 mt-1">Son 30 gün içinde gerçekleşen tüm stok hareketlerini burada görüntüleyebilirsiniz</p>
          </div>
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Tarih</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Ürün</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Hareket Tipi</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Miktar</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Kullanıcı</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {movements.map((mov) => (
                <tr key={mov.id} className="hover:bg-gray-50 transition">
                  <td className="px-6 py-4 text-sm text-gray-800 font-mono font-semibold">{mov.date}</td>
                  <td className="px-6 py-4 text-sm font-bold text-gray-900">{mov.itemName}</td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                      mov.type === 'Giriş' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    }`}>
                      {mov.type === 'Giriş' ? '↑' : '↓'} {mov.type}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm font-bold text-gray-900">{mov.quantity} Adet</td>
                  <td className="px-6 py-4 text-sm text-gray-800 font-medium">{mov.user}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* --- YENİ ÜRÜN/DEMİRBAŞ EKLEME MODALI --- */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={() => setIsModalOpen(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-200" onClick={(e) => e.stopPropagation()}>
            <div className={`px-6 py-4 border-b flex justify-between items-center ${activeTab === 'stocks' ? 'bg-gradient-to-r from-blue-50 to-blue-100' : 'bg-gradient-to-r from-indigo-50 to-indigo-100'}`}>
              <div>
                <h3 className={`font-bold text-lg ${activeTab === 'stocks' ? 'text-blue-800' : 'text-indigo-800'}`}>
                  {activeTab === 'stocks' ? 'Yeni Stok Kartı' : 'Yeni Demirbaş Kaydı'}
                </h3>
                <p className="text-xs text-gray-600 mt-0.5">Eksik bilgi bırakmayın</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-white/50 rounded-lg transition"><X size={20} className="text-gray-600" /></button>
            </div>
            
            <form onSubmit={handleAddItem} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              {activeTab === 'stocks' ? (
                // STOK FORMU
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Ürün Adı</label>
                    <input required className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" 
                      value={stockForm.name} onChange={e => setStockForm({...stockForm, name: e.target.value})} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Barkod</label>
                      <input required className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" 
                        value={stockForm.barcode} onChange={e => setStockForm({...stockForm, barcode: e.target.value})} />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Kategori</label>
                      <input required className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" 
                        value={stockForm.category} onChange={e => setStockForm({...stockForm, category: e.target.value})} />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Başlangıç Stoğu</label>
                      <input required type="number" className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" 
                        value={stockForm.quantity} onChange={e => setStockForm({...stockForm, quantity: e.target.value})} />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Min. Stok (Uyarı)</label>
                      <input required type="number" className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" 
                        value={stockForm.minStock} onChange={e => setStockForm({...stockForm, minStock: e.target.value})} />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Birim Fiyat (₺)</label>
                      <input required type="number" className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" 
                        value={stockForm.price} onChange={e => setStockForm({...stockForm, price: e.target.value})} />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Alış Fiyat (₺)</label>
                      <input required type="number" className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" 
                        value={stockForm.unitCost} onChange={e => setStockForm({...stockForm, unitCost: e.target.value})} />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Depo Lokasyonu</label>
                      <input placeholder="Örn: Depo A-12" className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" 
                        value={stockForm.location} onChange={e => setStockForm({...stockForm, location: e.target.value})} />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Tedarikçi</label>
                      <input placeholder="Opsiyonel" className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" 
                        value={stockForm.supplier} onChange={e => setStockForm({...stockForm, supplier: e.target.value})} />
                    </div>
                    <div className="flex items-center gap-3 mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                      <input 
                        type="checkbox" 
                        id="isSellableEdit"
                        checked={stockForm.isSellable} 
                        onChange={e => setStockForm({...stockForm, isSellable: e.target.checked})}
                        className="w-4 h-4 rounded cursor-pointer accent-blue-600"
                      />
                      <label htmlFor="isSellableEdit" className="text-sm font-medium text-gray-700 cursor-pointer flex-1">
                        ✓ Bu ürün POS&apos;da satılabilir
                      </label>
                    </div>
                  </div>
                </>
              ) : (
                // DEMİRBAŞ FORMU
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Demirbaş Adı</label>
                    <input required className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500" 
                      value={assetForm.name} onChange={e => setAssetForm({...assetForm, name: e.target.value})} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Seri No</label>
                      <input required className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500" 
                        value={assetForm.serial} onChange={e => setAssetForm({...assetForm, serial: e.target.value})} />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Kategori</label>
                        <select className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
                         value={assetForm.category} onChange={e => setAssetForm({...assetForm, category: e.target.value})}>
                          <option value="">Seçiniz</option>
                          <option value="IT">IT (Bilgisayar/Tablet)</option>
                          <option value="Araç">Araç</option>
                          <option value="Mobilya">Mobilya</option>
                          <option value="Makine">Makine</option>
                        </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Zimmetli Kişi</label>
                      <input placeholder="Opsiyonel" className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500" 
                        value={assetForm.assignedTo} onChange={e => setAssetForm({...assetForm, assignedTo: e.target.value})} />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Durum</label>
                        <select className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
                         value={assetForm.status} onChange={e => setAssetForm({...assetForm, status: e.target.value})}>
                          <option value="Boşta">Boşta</option>
                          <option value="Kullanımda">Kullanımda</option>
                          <option value="Bakımda">Bakımda</option>
                        </select>
                    </div>
                    <div className="col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Demirbaş Değeri (₺)</label>
                      <input type="number" placeholder="Satın alma değeri" className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500" 
                        value={assetForm.value} onChange={e => setAssetForm({...assetForm, value: e.target.value})} />
                    </div>
                  </div>
                </>
              )}

              <button type="submit" className={`w-full py-3 rounded-xl text-white font-bold shadow-lg mt-4 ${activeTab === 'stocks' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-indigo-600 hover:bg-indigo-700'}`}>
                Kaydet
              </button>
            </form>
          </div>
        </div>
      )}

      {/* --- STOK DÜZENLEME MODALI --- */}
      {isEditModalOpen && selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={() => setIsEditModalOpen(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-200" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 border-b flex justify-between items-center bg-gradient-to-r from-blue-50 to-blue-100">
              <div>
                <h3 className="font-bold text-lg text-blue-800">Stok Kartı Düzenle</h3>
                <p className="text-xs text-gray-600 mt-0.5">{selectedItem.name} - {selectedItem.barcode}</p>
              </div>
              <button onClick={() => setIsEditModalOpen(false)} className="p-2 hover:bg-white/50 rounded-lg transition"><X size={20} className="text-gray-600" /></button>
            </div>
            
            <form onSubmit={handleUpdateStock} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Ürün Adı</label>
                <input required className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" 
                  value={stockForm.name} onChange={e => setStockForm({...stockForm, name: e.target.value})} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Barkod</label>
                  <input required className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" 
                    value={stockForm.barcode} onChange={e => setStockForm({...stockForm, barcode: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Kategori</label>
                  <input required className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" 
                    value={stockForm.category} onChange={e => setStockForm({...stockForm, category: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Mevcut Stok</label>
                  <input required type="number" className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" 
                    value={stockForm.quantity} onChange={e => setStockForm({...stockForm, quantity: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Min. Stok (Uyarı)</label>
                  <input required type="number" className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" 
                    value={stockForm.minStock} onChange={e => setStockForm({...stockForm, minStock: e.target.value})} />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Birim Fiyat (₺)</label>
                  <input required type="number" className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" 
                    value={stockForm.price} onChange={e => setStockForm({...stockForm, price: e.target.value})} />
                  <label>Alış / Maliyet (₺)</label>
                  <input
                    value={stockForm.unitCost}
                    onChange={(e) => setStockForm((p) => ({ ...p, unitCost: e.target.value }))}
                    type="number"
                    step="0.01"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Depo Lokasyonu</label>
                  <input placeholder="Örn: Depo A-12" className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" 
                    value={stockForm.location} onChange={e => setStockForm({...stockForm, location: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tedarikçi</label>
                  <input placeholder="Opsiyonel" className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" 
                    value={stockForm.supplier} onChange={e => setStockForm({...stockForm, supplier: e.target.value})} />
                </div>
              </div>
              <div className="flex items-center gap-3 mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                <input 
                  type="checkbox" 
                  id="isSellableEdit"
                  checked={stockForm.isSellable} 
                  onChange={e => setStockForm({...stockForm, isSellable: e.target.checked})}
                  className="w-4 h-4 rounded cursor-pointer accent-blue-600"
                />
                <label htmlFor="isSellableEdit" className="text-sm font-medium text-gray-700 cursor-pointer flex-1">
                  ✓ Bu ürün POS&apos;da satılabilir
                </label>
              </div>
              <button type="submit" className="w-full py-3 rounded-xl text-white font-bold shadow-lg mt-4 bg-blue-600 hover:bg-blue-700">
                Değişiklikleri Kaydet
              </button>
            </form>
          </div>
        </div>
      )}

      {/* --- STOK SİLME ONAY MODALI --- */}
      {isDeleteModalOpen && selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setIsDeleteModalOpen(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 border-b flex justify-between items-center bg-gradient-to-r from-red-50 to-red-100">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-red-500 flex items-center justify-center text-white">
                  <AlertTriangle size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-red-800">Stok Silme Onayı</h3>
                  <p className="text-xs text-gray-600 mt-0.5">Bu işlem geri alınamaz!</p>
                </div>
              </div>
              <button onClick={() => setIsDeleteModalOpen(false)} className="p-2 hover:bg-white/50 rounded-lg transition"><X size={20} className="text-gray-600" /></button>
            </div>
            
            <div className="p-6">
              <div className="bg-gray-50 p-4 rounded-xl mb-6 border border-gray-200">
                <p className="text-sm text-gray-600 mb-2">Silmek istediğiniz ürün:</p>
                <div className="flex items-center gap-3">
                  <div className="bg-blue-100 p-2 rounded-lg text-blue-600"><Box size={20} /></div>
                  <div>
                    <p className="font-bold text-gray-900">{selectedItem.name}</p>
                    <p className="text-xs text-gray-500">Barkod: {selectedItem.barcode} • Stok: {selectedItem.quantity} adet</p>
                  </div>
                </div>
              </div>
              <p className="text-sm text-gray-600 mb-6">Bu ürünü ve tüm stok hareketlerini sistemden kalıcı olarak silmek istediğinizden emin misiniz?</p>
              <div className="flex gap-3">
                <button onClick={() => setIsDeleteModalOpen(false)} className="flex-1 py-2.5 border border-gray-300 rounded-lg font-bold text-gray-700 hover:bg-gray-50 transition">
                  İptal
                </button>
                <button onClick={confirmDeleteStock} className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold transition">
                  Sil
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- DEMİRBAŞ ZİMMET/DÜZENLEME MODALI --- */}
      {isAssetAssignModalOpen && selectedAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={() => setIsAssetAssignModalOpen(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-200" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 border-b flex justify-between items-center bg-gradient-to-r from-indigo-50 to-indigo-100">
              <div>
                <h3 className="font-bold text-lg text-indigo-800">Demirbaş Zimmet & Düzenleme</h3>
                <p className="text-xs text-gray-600 mt-0.5">{selectedAsset.name} - {selectedAsset.serial}</p>
              </div>
              <button onClick={() => setIsAssetAssignModalOpen(false)} className="p-2 hover:bg-white/50 rounded-lg transition"><X size={20} className="text-gray-600" /></button>
            </div>
            
            <form onSubmit={handleUpdateAsset} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Demirbaş Adı</label>
                <input required className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500" 
                  value={assetForm.name} onChange={e => setAssetForm({...assetForm, name: e.target.value})} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Seri No</label>
                  <input required className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500" 
                    value={assetForm.serial} onChange={e => setAssetForm({...assetForm, serial: e.target.value})} />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Kategori</label>
                    <select className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
                     value={assetForm.category} onChange={e => setAssetForm({...assetForm, category: e.target.value})}>
                      <option value="">Seçiniz</option>
                      <option value="IT">IT (Bilgisayar/Tablet)</option>
                      <option value="Araç">Araç</option>
                      <option value="Mobilya">Mobilya</option>
                      <option value="Makine">Makine</option>
                    </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Zimmetli Kişi</label>
                  <input placeholder="Personel adı" className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500" 
                    value={assetForm.assignedTo} onChange={e => setAssetForm({...assetForm, assignedTo: e.target.value})} />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Durum</label>
                    <select className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
                     value={assetForm.status} onChange={e => setAssetForm({...assetForm, status: e.target.value})}>
                      <option value="Boşta">Boşta</option>
                      <option value="Kullanımda">Kullanımda</option>
                      <option value="Bakımda">Bakımda</option>
                    </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Demirbaş Değeri (₺)</label>
                  <input type="number" placeholder="Satın alma değeri" className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500" 
                    value={assetForm.value} onChange={e => setAssetForm({...assetForm, value: e.target.value})} />
                </div>
              </div>
              <div className="bg-indigo-50 p-4 rounded-xl border border-indigo-200">
                <p className="text-xs font-bold text-indigo-800 mb-2">📋 Zimmet Notu</p>
                <p className="text-xs text-gray-600">Bu demirbaşı bir personele zimmetlemek için &quot;Zimmetli Kişi&quot; alanına personel adını yazın ve durumu &quot;Kullanımda&quot; olarak işaretleyin.</p>
              </div>
              <button type="submit" className="w-full py-3 rounded-xl text-white font-bold shadow-lg mt-4 bg-indigo-600 hover:bg-indigo-700">
                Değişiklikleri Kaydet
              </button>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
