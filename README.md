# 🚀 Heptalink ERP - Kurumsal Kaynak Planlama Sistemi

Modern, kullanıcı dostu ve modüler ERP sistemi. Next.js 14+, React, TypeScript ve Tailwind CSS ile geliştirilmiştir.

![Next.js](https://img.shields.io/badge/Next.js-14+-black?style=for-the-badge&logo=next.js)
![React](https://img.shields.io/badge/React-18+-blue?style=for-the-badge&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5+-blue?style=for-the-badge&logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3+-38B2AC?style=for-the-badge&logo=tailwind-css)

---

## 📋 İçindekiler

- [Özellikler](#-özellikler)
- [Kurulum](#-kurulum)
- [Kullanım](#-kullanım)
- [Modüller](#-modüller)
- [Proje Yapısı](#-proje-yapısı)
- [Component Kullanımı](#-component-kullanımı)
- [Geliştirme](#-geliştirme)
- [Deployment](#-deployment)

---

## ✨ Özellikler

### 🎯 Ana Özellikler
- ✅ **Modüler Mimari** - Her modül bağımsız çalışabilir
- ✅ **Responsive Tasarım** - Mobil, tablet ve masaüstü uyumlu
- ✅ **TypeScript** - Tip güvenliği ve IntelliSense desteği
- ✅ **Real-time Updates** - State yönetimi ile canlı veri güncellemeleri
- ✅ **Modern UI/UX** - Gradient'ler, animasyonlar ve smooth transitions
- ✅ **Modal Sistemleri** - Backdrop click, ESC tuşu ile kapatma
- ✅ **Filtreleme & Arama** - Gerçek zamanlı veri filtreleme
- ✅ **CRUD İşlemleri** - Tüm modüllerde ekle, düzenle, sil fonksiyonları

### 📦 Aktif Modüller
1. **Personnel (Personel Yönetimi)** - Personel, vardiya, izin takibi
2. **Inventory (Stok & Demirbaş)** - Stok yönetimi, demirbaş takibi, hareketler
3. **Accounting (Muhasebe)** - Gelir/gider, kategori analizi, finansal raporlar

---

## 🚀 Kurulum

### Gereksinimler
- Node.js 18+ 
- npm, yarn veya pnpm

### 1. Projeyi Klonlayın
```bash
git clone https://github.com/your-username/heptalink-erp.git
cd heptalink-erp
```

### 2. Bağımlılıkları Yükleyin
```bash
# npm kullanarak
npm install

# veya yarn
yarn install

# veya pnpm
pnpm install
```

yarn dev
### 3. Backend'leri Tek Komutla Başlatın
```bash
# Varsayılan: Flask 5000, Accounting (FastAPI) 5001, diğer modüller kapalı
python backend/start_all.py

# Port değiştir / modül aç-kapa örneği:
# FLASK_PORT=5002 ACCOUNTING_PORT=5003 ENABLE_ACCOUNTING=false ENABLE_INVENTORY=true INVENTORY_PORT=5004 python backend/start_all.py
```

### 4. Frontend Geliştirme Sunucusunu Başlatın
```bash
npm run dev
# veya
yarn dev
# veya
pnpm dev
```

Tarayıcınızda [http://localhost:3000](http://localhost:3000) adresini açın.

### 5. Modül Bazında Backend Çalıştırma
- Sadece Flask (personnel dahil):
```bash
cd backend
$env:PYTHONPATH="c:\Users\samet\Desktop\heptalink-erp"
python app.py
```
- Sadece Accounting (FastAPI):
```bash
cd src/app/accounting/backend
$env:PYTHONPATH="c:\Users\samet\Desktop\heptalink-erp\src\app\accounting\backend"
uvicorn main:app --reload --host 0.0.0.0 --port 5001
```

### Ortam Değişkenleri (örnek)
- FLASK_PORT=5000
- ACCOUNTING_PORT=5001
- ENABLE_ACCOUNTING=true
- INVENTORY_PORT=5002
- ENABLE_INVENTORY=false
- SALES_PORT=5003
- ENABLE_SALES=false
- QUALITY_PORT=5004
- ENABLE_QUALITY=false
- MAINTENANCE_PORT=5005
- ENABLE_MAINTENANCE=false
- AUTH_PORT=5006
- ENABLE_AUTH=false
- NEXT_PUBLIC_API_BASE=http://127.0.0.1:5000
- NEXT_PUBLIC_ADMIN_API_URL=http://127.0.0.1:5000
- NEXT_PUBLIC_ACCOUNTING_API_URL=http://127.0.0.1:5001
- NEXT_PUBLIC_INVENTORY_API_URL=http://127.0.0.1:5002
- NEXT_PUBLIC_SALES_API_URL=http://127.0.0.1:5003
- NEXT_PUBLIC_QUALITY_API_URL=http://127.0.0.1:5004
- NEXT_PUBLIC_MAINTENANCE_API_URL=http://127.0.0.1:5005
- NEXT_PUBLIC_AUTH_API_URL=http://127.0.0.1:5006

---

## 💻 Kullanım

### İlk Çalıştırma
1. Geliştirme sunucusu başlatıldıktan sonra ana sayfa açılacaktır
2. Sol menüden istediğiniz modülü seçin
3. Her modülde demo veriler mevcuttur

### Temel İşlemler

#### Yeni Kayıt Eklemek
```typescript
// Örnek: Personnel modülünde yeni personel ekle
1. "Personel Ekle" butonuna tıklayın
2. Modal formda bilgileri doldurun
3. "Kaydet" butonuna basın
4. Kayıt otomatik olarak listeye eklenecektir
```

#### Kayıt Düzenlemek
```typescript
// Tabloda "Düzenle" (Edit) ikonuna tıklayın
// Modal açılacak ve mevcut veriler dolu gelecektir
// Değişiklikleri yapıp kaydedin
```

#### Kayıt Silmek
```typescript
// Tabloda "Sil" (Trash) ikonuna tıklayın
// Onay mesajı gelecektir
// "OK" dediğinizde kayıt silinir
```

---

## 📦 Modüller

### 1. 👥 Personnel (Personel Yönetimi) ⭐ FULLY FUNCTIONAL
**Dosya:** `src/app/personnel/page.tsx`
**Backend:** `src/app/personnel/backend/`
**Database:** SQLite with better-sqlite3

#### Özellikler:
- ✅ Personel CRUD (Ekle, Düzenle, Sil)
- ✅ Vardiya planı (otomatik ve manuel)
- ✅ İzin yönetimi (talep, onay, red, iptal)
- ✅ Vardiya presetleri (şablon yönetimi)
- ✅ Otomatik vardiya planlama (date range)
- ✅ Çakışma kontrolü (overlap detection)
- ✅ İzin durumu ↔ Çalışan durumu sync
- ✅ İstatistikler widget
- ✅ RESTful API (GET, POST, PUT, DELETE)
- ✅ Responsive tasarım

#### Backend Services:
- `employees.ts` - CRUD, stats, filtering
- `shifts.ts` - CRUD, overlap detection, auto-plan
- `leaves.ts` - CRUD, status sync with employees
- `shiftPresets.ts` - CRUD, active toggle
- `connection.ts` - DB singleton, WAL mode
- `database.ts` - Schema, enums, interfaces

#### API Endpoints:
- `GET|POST /api/personnel/employees`
- `GET|PUT|DELETE /api/personnel/employees/[id]`
- `GET|POST|DELETE /api/personnel/shifts`
- `POST /api/personnel/shifts/auto`
- `GET|POST|PUT|DELETE /api/personnel/leaves`
- `GET|POST|PUT|DELETE /api/personnel/shift-presets`
- `GET /api/personnel/stats`

#### Tab'lar:
1. **Personel Listesi** - Tüm çalışanları görüntüle (search, filter)
2. **Vardiya Planı** - Otomatik/manuel vardiya planlama
3. **İzinler** - İzin talepleri yönetimi

**📖 Detaylı dokümantasyon:** [PERSONNEL_DOCS.md](./PERSONNEL_DOCS.md)

---

### 2. 📦 Inventory (Stok & Demirbaş Yönetimi)
**Dosya:** `src/app/inventory/page.tsx`

#### Özellikler:
- ✅ Ürün stok takibi (barkod, kategori, lokasyon)
- ✅ Kritik stok uyarıları
- ✅ Hızlı stok giriş/çıkış (+/- butonları)
- ✅ Demirbaş yönetimi (zimmet takibi)
- ✅ Stok hareketleri geçmişi

#### Kullanım:
```typescript
// State yapısı
type StockItem = {
  id: number;
  barcode: string;
  name: string;
  category: string;
  quantity: number;
  minStock: number;
  price: string;
  location?: string;
  supplier?: string;
};

// Stok güncelleme
const updateStock = (id: number, change: number) => {
  setStocks(stocks.map(item => 
    item.id === id ? { ...item, quantity: item.quantity + change } : item
  ));
};
```

#### Tab'lar:
1. **Ürün Stokları** - Stok kartları ve yönetim
2. **Demirbaşlar** - IT, araç, mobilya takibi
3. **Stok Hareketleri** - Giriş/çıkış geçmişi

---

### 3. 💰 Accounting (Muhasebe/Finans)
**Dosya:** `src/app/accounting/page.tsx`

#### Özellikler:
- ✅ Gelir/gider kayıtları
- ✅ Kategori bazlı analiz (%)
- ✅ Canlı toplam hesaplamalar
- ✅ Ödeme yöntemi takibi
- ✅ Finansal raporlama

#### Kullanım:
```typescript
// State yapısı
type Transaction = {
  id: number;
  date: string;
  type: 'Gelir' | 'Gider';
  category: string;
  desc: string;
  method: string;
  amount: number;
};

// İşlem ekleme
const handleAddTransaction = (formData) => {
  const newTrans = {
    id: Date.now(),
    date: new Date().toISOString().split('T')[0],
    ...formData
  };
  setTransactions([newTrans, ...transactions]);
};
```

#### Görünümler:
1. **Tablo Görünümü** - Tüm işlemleri listele
2. **Kategori Analizi** - Gelir/gider dağılımı (%)

---

## 📁 Proje Yapısı

```
heptalink-erp/
├── src/
│   ├── app/
│   │   ├── layout.tsx              # Ana layout
│   │   ├── page.tsx                # Ana sayfa (Dashboard)
│   │   ├── globals.css             # Global stiller & animasyonlar
│   │   ├── personnel/
│   │   │   └── page.tsx           # Personel modülü (462 satır)
│   │   ├── inventory/
│   │   │   └── page.tsx           # Stok modülü (550+ satır)
│   │   ├── accounting/
│   │   │   └── page.tsx           # Muhasebe modülü (350+ satır)
│   │   ├── crm/
│   │   ├── sales/
│   │   ├── procurement/
│   │   ├── projects/
│   │   ├── quality/
│   │   ├── maintenance/
│   │   └── documents/
│   ├── components/
│   │   ├── DashboardLayout.tsx    # Layout component
│   │   └── EmptyModule.tsx        # Boş modül placeholder
│   └── public/
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── next.config.ts
└── README.md
```

---

## 🧩 Component Kullanımı

### DashboardLayout Component
Tüm sayfalarda kullanılan ana layout component.

```typescript
import DashboardLayout from '@/components/DashboardLayout';

export default function MyPage() {
  return (
    <DashboardLayout title="Sayfa Başlığı">
      {/* İçerik buraya */}
    </DashboardLayout>
  );
}
```

**Props:**
- `title: string` - Sayfa başlığı (zorunlu)

---

### Modal Yapısı
Tüm modüllerde standart modal yapısı:

```typescript
{isModalOpen && (
  <div 
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" 
    onClick={() => setIsModalOpen(false)} // Backdrop click
  >
    <div 
      className="bg-white rounded-2xl w-full max-w-lg shadow-2xl animate-in zoom-in duration-200" 
      onClick={(e) => e.stopPropagation()} // İç tıklamayı engelle
    >
      {/* Modal içeriği */}
    </div>
  </div>
)}
```

**Özellikler:**
- ✅ Backdrop click ile kapatma
- ✅ Animasyonlu açılış (zoom-in, fade-in)
- ✅ Responsive (mobil uyumlu)
- ✅ Scroll desteği (`max-h-[70vh] overflow-y-auto`)

---

### KPI Kartları
Dashboard kartları için standart yapı:

```typescript
<div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
  <div className="flex items-center justify-between mb-3">
    <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
      <Icon size={24} />
    </div>
  </div>
  <p className="text-gray-500 text-xs font-bold uppercase">Başlık</p>
  <h3 className="text-3xl font-bold text-gray-900">{value}</h3>
</div>
```

---

### Tablo Yapısı
Standart tablo komponenti:

```typescript
<div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
  <table className="min-w-full divide-y divide-gray-200">
    <thead className="bg-gray-50">
      <tr>
        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">
          Kolon Başlığı
        </th>
      </tr>
    </thead>
    <tbody className="divide-y divide-gray-200">
      {data.map((item) => (
        <tr key={item.id} className="hover:bg-gray-50 transition">
          <td className="px-6 py-4">{item.value}</td>
        </tr>
      ))}
    </tbody>
  </table>
</div>
```

---

## 🛠️ Geliştirme

### Yeni Modül Eklemek

1. **Yeni Klasör Oluştur:**
```bash
mkdir src/app/yeni-modul
```

2. **page.tsx Dosyası Oluştur:**
```typescript
"use client";
import React, { useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';

export default function YeniModulPage() {
  return (
    <DashboardLayout title="Yeni Modül">
      {/* İçerik */}
    </DashboardLayout>
  );
}
```

3. **Menüye Ekle:**
`src/components/DashboardLayout.tsx` dosyasında menü array'ine ekleyin.

---

### State Yönetimi

```typescript
// useState ile local state
const [data, setData] = useState<DataType[]>([]);

// Ekleme
const handleAdd = (item: DataType) => {
  setData([...data, item]);
};

// Güncelleme
const handleUpdate = (id: number, updates: Partial<DataType>) => {
  setData(data.map(item => 
    item.id === id ? { ...item, ...updates } : item
  ));
};

// Silme
const handleDelete = (id: number) => {
  setData(data.filter(item => item.id !== id));
};
```

---

### Styling Guidelines

#### Tailwind Sınıfları
```typescript
// Buttons
"bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-bold transition"

// Cards
"bg-white p-6 rounded-2xl shadow-sm border border-gray-200"

// Inputs
"w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"

// Badges
"px-3 py-1 rounded-full text-xs font-bold bg-green-100 text-green-700"
```

#### Animasyonlar (globals.css)
```css
.animate-in { animation-fill-mode: both; }
.fade-in { animation: fadeIn 0.3s ease-out; }
.slide-in-from-bottom-4 { animation: slideInFromBottom 0.3s ease-out; }
.zoom-in { animation: zoomIn 0.2s ease-out; }
```

---

## 📝 Kodlama Standartları

### TypeScript
```typescript
// Tip tanımlamaları her zaman interface veya type ile
type Employee = {
  id: number;
  name: string;
  // ...
};

// Props için interface kullan
interface ComponentProps {
  title: string;
  onClose: () => void;
}

// Function components
export default function MyComponent({ title, onClose }: ComponentProps) {
  // ...
}
```

### Naming Conventions
- **Components:** PascalCase (`DashboardLayout.tsx`)
- **Functions:** camelCase (`handleAddEmployee`)
- **Constants:** UPPER_SNAKE_CASE (`API_URL`)
- **Types/Interfaces:** PascalCase (`Employee`, `StockItem`)

---

## 🚢 Deployment

### Vercel (Önerilen)
```bash
# Vercel CLI ile
npm i -g vercel
vercel

# veya GitHub'a push edin, Vercel otomatik deploy eder
```

### Build & Export
```bash
# Production build
npm run build

# Build dosyaları `.next` klasöründe
npm run start
```

### Environment Variables
`.env.local` dosyası oluşturun:
```env
NEXT_PUBLIC_API_URL=https://api.example.com
NEXT_PUBLIC_APP_NAME=Heptalink ERP
```

---

## 🔧 Troubleshooting

### Port Çakışması
```bash
# Farklı port kullan
PORT=3001 npm run dev
```

### Cache Temizleme
```bash
rm -rf .next
npm run dev
```

### TypeScript Hataları
```bash
# Type check
npm run type-check

# Strict mode kapalıysa tsconfig.json'da açın
```

---

## 📚 Kaynaklar

- [Next.js Dokümantasyonu](https://nextjs.org/docs)
- [React Dokümantasyonu](https://react.dev)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [TypeScript Handbook](https://www.typescriptlang.org/docs)
- [Lucide Icons](https://lucide.dev)

---

## 👥 Katkıda Bulunma

1. Fork edin
2. Feature branch oluşturun (`git checkout -b feature/amazing-feature`)
3. Commit edin (`git commit -m 'feat: Add amazing feature'`)
4. Push edin (`git push origin feature/amazing-feature`)
5. Pull Request açın

---

## 💬 İletişim

**Proje Sahibi:** Heptapus Group Inc. 
**Email:** contact@heptapusgroup.com  
**Website:** [https://heptapusgroup.com](https://heptapusgroup.com)

---

**Not:** Bu proje aktif geliştirme aşamasındadır. Backend entegrasyonu ve ek modüller yakında eklenecektir.
