# 🧩 Component Dokümantasyonu

Bu dokümanda Heptalink ERP projesinde kullanılan tüm component'lerin detaylı kullanım kılavuzu bulunmaktadır.

---

## 📋 İçindekiler

1. [DashboardLayout](#dashboardlayout)
2. [EmptyModule](#emptymodule)
3. [Modal Patterns](#modal-patterns)
4. [Form Components](#form-components)
5. [Table Components](#table-components)
6. [Card Components](#card-components)
7. [Button Patterns](#button-patterns)
8. [Badge & Status](#badge--status)

---

## DashboardLayout

Ana layout component'i. Tüm sayfalarda sidebar ve header yapısını sağlar.

### Kullanım

```typescript
import DashboardLayout from '@/components/DashboardLayout';

export default function MyPage() {
  return (
    <DashboardLayout title="Sayfa Başlığı">
      {/* İçerik */}
    </DashboardLayout>
  );
}
```

### Props

| Prop | Tip | Zorunlu | Açıklama |
|------|-----|---------|----------|
| `title` | `string` | ✅ | Sayfa başlığı |
| `children` | `ReactNode` | ✅ | Sayfa içeriği |

### Özellikler

- ✅ Responsive sidebar (mobilde collapsible)
- ✅ Breadcrumb navigation
- ✅ User profile section
- ✅ Module navigation menu
- ✅ Auto-highlight active route

### Örnek

```typescript
<DashboardLayout title="Personel Yönetimi">
  <div className="space-y-6">
    {/* KPI Cards */}
    {/* Tables */}
    {/* Forms */}
  </div>
</DashboardLayout>
```

---

## EmptyModule

Henüz geliştirilmemiş modüller için placeholder component.

### Kullanım

```typescript
import EmptyModule from '@/components/EmptyModule';

export default function ComingSoonPage() {
  return (
    <DashboardLayout title="Yakında">
      <EmptyModule 
        moduleName="CRM" 
        assignee="Frontend Team"
      />
    </DashboardLayout>
  );
}
```

### Props

| Prop | Tip | Zorunlu | Default | Açıklama |
|------|-----|---------|---------|----------|
| `moduleName` | `string` | ✅ | - | Modül adı |
| `assignee` | `string` | ❌ | "Yazılım Ekibi" | Sorumlu kişi/ekip |

---

## Modal Patterns

### Temel Modal Yapısı

```typescript
const [isModalOpen, setIsModalOpen] = useState(false);

{isModalOpen && (
  <div 
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200" 
    onClick={() => setIsModalOpen(false)}
  >
    <div 
      className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-in zoom-in duration-200" 
      onClick={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <div className="px-6 py-4 border-b flex justify-between items-center bg-gradient-to-r from-blue-50 to-indigo-50">
        <div>
          <h3 className="font-bold text-lg text-gray-800">Modal Başlık</h3>
          <p className="text-xs text-gray-500 mt-0.5">Alt başlık</p>
        </div>
        <button onClick={() => setIsModalOpen(false)}>
          <X className="text-gray-400 hover:text-red-500" />
        </button>
      </div>

      {/* Body */}
      <div className="p-6 max-h-[70vh] overflow-y-auto">
        {/* İçerik */}
      </div>

      {/* Footer (Opsiyonel) */}
      <div className="px-6 py-4 border-t bg-gray-50 flex justify-end gap-3">
        <button onClick={() => setIsModalOpen(false)} className="btn-secondary">
          İptal
        </button>
        <button className="btn-primary">
          Kaydet
        </button>
      </div>
    </div>
  </div>
)}
```

### Modal Özellikleri

1. **Backdrop Click ile Kapatma**
```typescript
onClick={() => setIsModalOpen(false)} // Outer div'e
onClick={(e) => e.stopPropagation()}   // Inner div'e
```

2. **ESC Tuşu ile Kapatma** (Opsiyonel)
```typescript
useEffect(() => {
  const handleEsc = (e: KeyboardEvent) => {
    if (e.key === 'Escape') setIsModalOpen(false);
  };
  window.addEventListener('keydown', handleEsc);
  return () => window.removeEventListener('keydown', handleEsc);
}, []);
```

3. **Scroll Desteği**
```typescript
// Body kısmında
className="p-6 max-h-[70vh] overflow-y-auto"
```

### Modal Boyutları

```typescript
// Küçük (Form modal)
max-w-md    // 28rem (448px)

// Orta (Varsayılan)
max-w-lg    // 32rem (512px)

// Büyük (Detaylı form)
max-w-2xl   // 42rem (672px)

// Extra Büyük (Tablo modal)
max-w-4xl   // 56rem (896px)
```

---

## Form Components

### Input Field

```typescript
<div>
  <label className="block text-sm font-medium text-gray-700 mb-1">
    Alan Adı
  </label>
  <input 
    type="text"
    required
    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
    value={value}
    onChange={(e) => setValue(e.target.value)}
    placeholder="Placeholder text..."
  />
</div>
```

### Select Dropdown

```typescript
<div>
  <label className="block text-sm font-medium text-gray-700 mb-1">
    Seçenek
  </label>
  <select 
    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
    value={value}
    onChange={(e) => setValue(e.target.value)}
  >
    <option value="">Seçiniz</option>
    <option value="1">Seçenek 1</option>
    <option value="2">Seçenek 2</option>
  </select>
</div>
```

### Textarea

```typescript
<div>
  <label className="block text-sm font-medium text-gray-700 mb-1">
    Açıklama
  </label>
  <textarea 
    rows={4}
    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none resize-none"
    value={value}
    onChange={(e) => setValue(e.target.value)}
    placeholder="Açıklama giriniz..."
  />
</div>
```

### Date Input

```typescript
<div>
  <label className="block text-sm font-medium text-gray-700 mb-1">
    Tarih
  </label>
  <input 
    type="date"
    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
    value={value}
    onChange={(e) => setValue(e.target.value)}
  />
</div>
```

### Form Grid Layout

```typescript
<form onSubmit={handleSubmit} className="p-6 space-y-4">
  {/* Tek kolon */}
  <div>
    <label>Tam genişlik alan</label>
    <input className="w-full" />
  </div>

  {/* İki kolon */}
  <div className="grid grid-cols-2 gap-4">
    <div>
      <label>Sol alan</label>
      <input />
    </div>
    <div>
      <label>Sağ alan</label>
      <input />
    </div>
  </div>

  {/* Submit button */}
  <button type="submit" className="w-full btn-primary">
    Kaydet
  </button>
</form>
```

---

## Table Components

### Temel Tablo

```typescript
<div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
  <table className="min-w-full divide-y divide-gray-200">
    <thead className="bg-gray-50">
      <tr>
        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
          Başlık
        </th>
      </tr>
    </thead>
    <tbody className="divide-y divide-gray-200">
      {data.map((item) => (
        <tr key={item.id} className="hover:bg-gray-50 transition">
          <td className="px-6 py-4 text-sm text-gray-900">
            {item.value}
          </td>
        </tr>
      ))}
    </tbody>
  </table>
</div>
```

### Responsive Tablo

```typescript
<div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
  <div className="overflow-x-auto">
    <table className="min-w-full">
      {/* ... */}
    </table>
  </div>
</div>
```

### Tablo ile Action Buttons

```typescript
<td className="px-6 py-4 text-right">
  <div className="flex items-center justify-end gap-2">
    <button 
      onClick={() => handleEdit(item)}
      className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
      title="Düzenle"
    >
      <Edit size={16} />
    </button>
    <button 
      onClick={() => handleDelete(item.id)}
      className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
      title="Sil"
    >
      <Trash2 size={16} />
    </button>
  </div>
</td>
```

### Boş Tablo Durumu

```typescript
{data.length === 0 && (
  <div className="p-12 text-center text-gray-500">
    <Package size={48} className="mx-auto mb-3 text-gray-300" />
    <p className="font-bold">Veri bulunamadı</p>
    <p className="text-sm">Yeni kayıt eklemek için butona tıklayın</p>
  </div>
)}
```

---

## Card Components

### KPI Card

```typescript
<div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition">
  <div className="flex items-center justify-between mb-3">
    <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
      <User size={24} />
    </div>
    <TrendingUp className="text-green-500" size={20} />
  </div>
  <p className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-1">
    Metrik Adı
  </p>
  <h3 className="text-3xl font-bold text-gray-900">1,234</h3>
  <p className="text-xs text-gray-500 mt-1">Açıklama</p>
</div>
```

### Gradient Card

```typescript
<div className="bg-gradient-to-br from-blue-500 to-blue-600 p-6 rounded-2xl shadow-lg text-white">
  <div className="flex items-center justify-between mb-3">
    <div className="p-3 bg-white/20 rounded-xl">
      <Wallet size={24} />
    </div>
  </div>
  <p className="text-blue-100 text-xs font-bold uppercase tracking-wider mb-1">
    Premium Metrik
  </p>
  <h3 className="text-3xl font-bold">₺12,500</h3>
</div>
```

### Info Card (Detail)

```typescript
<div className="bg-white p-5 rounded-xl border border-gray-200 hover:shadow-md transition">
  <div className="flex items-center gap-3 mb-4">
    <div className="h-12 w-12 rounded-xl bg-blue-100 flex items-center justify-center">
      <Icon size={24} className="text-blue-600" />
    </div>
    <div>
      <h4 className="font-bold text-gray-900">Başlık</h4>
      <p className="text-xs text-gray-500">Alt başlık</p>
    </div>
  </div>
  <div className="space-y-2">
    <div className="flex justify-between text-sm">
      <span className="text-gray-500">Alan:</span>
      <span className="font-bold text-gray-900">Değer</span>
    </div>
  </div>
</div>
```

---

## Button Patterns

### Primary Button

```typescript
<button className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-bold shadow-lg shadow-blue-200 transition flex items-center gap-2">
  <Plus size={20} />
  Ekle
</button>
```

### Secondary Button

```typescript
<button className="border border-gray-300 hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-lg font-bold transition">
  İptal
</button>
```

### Danger Button

```typescript
<button className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-bold transition">
  Sil
</button>
```

### Icon Button

```typescript
<button className="p-2.5 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 transition">
  <Filter size={20} />
</button>
```

### Button with Loading

```typescript
<button 
  disabled={isLoading}
  className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-bold disabled:opacity-50 disabled:cursor-not-allowed transition"
>
  {isLoading ? (
    <>
      <Loader2 size={20} className="animate-spin" />
      Yükleniyor...
    </>
  ) : (
    'Kaydet'
  )}
</button>
```

---

## Badge & Status

### Status Badge

```typescript
<span className={`px-3 py-1 rounded-full text-xs font-bold ${
  status === 'active' ? 'bg-green-100 text-green-700' :
  status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
  'bg-red-100 text-red-700'
}`}>
  {statusText}
</span>
```

### Category Badge

```typescript
<span className="px-2.5 py-1 rounded bg-gray-100 text-xs font-medium text-gray-600 border border-gray-200">
  Kategori
</span>
```

### Count Badge

```typescript
<div className="relative">
  <Bell size={20} />
  <span className="absolute -top-1 -right-1 h-5 w-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
    5
  </span>
</div>
```

---

## Tab Navigation

### Horizontal Tabs

```typescript
const [activeTab, setActiveTab] = useState<'tab1' | 'tab2'>('tab1');

<div className="flex bg-gray-100 p-1 rounded-xl">
  <button 
    onClick={() => setActiveTab('tab1')}
    className={`px-6 py-2 rounded-lg text-sm font-bold transition ${
      activeTab === 'tab1' 
        ? 'bg-white text-blue-600 shadow-sm' 
        : 'text-gray-500 hover:text-gray-700'
    }`}
  >
    Tab 1
  </button>
  <button 
    onClick={() => setActiveTab('tab2')}
    className={`px-6 py-2 rounded-lg text-sm font-bold transition ${
      activeTab === 'tab2' 
        ? 'bg-white text-blue-600 shadow-sm' 
        : 'text-gray-500 hover:text-gray-700'
    }`}
  >
    Tab 2
  </button>
</div>

{/* Tab İçerikleri */}
{activeTab === 'tab1' && <div>Tab 1 içeriği</div>}
{activeTab === 'tab2' && <div>Tab 2 içeriği</div>}
```

---

## Search & Filter

### Search Input

```typescript
<div className="relative">
  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
  <input 
    type="text" 
    placeholder="Ara..." 
    className="pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
    value={searchQuery}
    onChange={(e) => setSearchQuery(e.target.value)}
  />
</div>
```

### Filter Dropdown

```typescript
<select 
  className="px-3 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
  value={selectedFilter}
  onChange={(e) => setSelectedFilter(e.target.value)}
>
  <option value="all">Tümü</option>
  <option value="active">Aktif</option>
  <option value="inactive">Pasif</option>
</select>
```

---

## Progress Bar

### Simple Progress

```typescript
<div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
  <div 
    className="h-full bg-blue-500 rounded-full transition-all duration-500" 
    style={{ width: `${percentage}%` }}
  />
</div>
```

### Labeled Progress

```typescript
<div>
  <div className="flex justify-between text-sm mb-2">
    <span className="font-bold text-gray-700">İşlem</span>
    <span className="text-gray-600">{percentage}%</span>
  </div>
  <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
    <div 
      className="h-full bg-green-500 rounded-full transition-all duration-500" 
      style={{ width: `${percentage}%` }}
    />
  </div>
</div>
```

---

## Avatar Component

### Text Avatar

```typescript
<div className="h-10 w-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold shadow-md">
  {name.charAt(0).toUpperCase()}
</div>
```

### Image Avatar

```typescript
<div className="h-10 w-10 rounded-full overflow-hidden border-2 border-white shadow-md">
  <img 
    src={avatarUrl} 
    alt={name}
    className="w-full h-full object-cover"
  />
</div>
```

---

## Notification Toast (Opsiyonel)

```typescript
// react-hot-toast kullanımı
import toast from 'react-hot-toast';

// Başarılı
toast.success('İşlem başarılı!');

// Hata
toast.error('Bir hata oluştu!');

// Bilgi
toast('Bilgilendirme mesajı');

// Custom
toast.custom((t) => (
  <div className="bg-white px-6 py-4 rounded-xl shadow-lg">
    Custom toast içeriği
  </div>
));
```

---

## Animation Classes

### Fade In

```typescript
className="animate-in fade-in duration-300"
```

### Slide In

```typescript
className="animate-in slide-in-from-bottom-4 duration-300"
```

### Zoom In

```typescript
className="animate-in zoom-in duration-200"
```

### Hover Effects

```typescript
className="hover:shadow-md hover:scale-105 transition-all duration-300"
```

---

## Responsive Utilities

### Grid Layouts

```typescript
// 1 kolon mobil, 2 kolon tablet, 4 kolon desktop
className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"

// 1 kolon her zaman
className="grid grid-cols-1 gap-4"

// 2 kolon her zaman
className="grid grid-cols-2 gap-4"
```

### Flex Layouts

```typescript
// Mobilde column, desktop'ta row
className="flex flex-col md:flex-row gap-4"

// Her zaman row
className="flex flex-row gap-4"

// Space between
className="flex justify-between items-center"
```

### Visibility

```typescript
// Sadece mobilde görünür
className="block md:hidden"

// Sadece desktop'ta görünür
className="hidden md:block"
```

---

## Best Practices

### 1. Component Yapısı
```typescript
// ✅ İyi
function MyComponent({ title, items }: Props) {
  const [state, setState] = useState();
  
  const handleAction = () => {
    // logic
  };

  return (
    <div>
      {/* JSX */}
    </div>
  );
}

// ❌ Kötü - Inline function'lar
<button onClick={() => { /* çok kod */ }}>Click</button>
```

### 2. State Yönetimi
```typescript
// ✅ İyi - Tek state object
const [formData, setFormData] = useState({ name: '', email: '' });

// ❌ Kötü - Çok sayıda useState
const [name, setName] = useState('');
const [email, setEmail] = useState('');
// ...
```

### 3. Conditional Rendering
```typescript
// ✅ İyi
{isLoading && <Spinner />}
{data.length > 0 ? <Table data={data} /> : <EmptyState />}

// ❌ Kötü
{isLoading ? <Spinner /> : null}
```

### 4. Event Handlers
```typescript
// ✅ İyi
const handleClick = (id: number) => {
  // logic
};

<button onClick={() => handleClick(item.id)}>Click</button>

// ❌ Kötü
<button onClick={handleClick(item.id)}>Click</button> // Hemen çalışır!
```

---

## Accessibility (A11y)

### Button Attributes
```typescript
<button
  type="button"
  aria-label="Menüyü aç"
  title="Menüyü aç"
  disabled={isLoading}
>
  <Menu />
</button>
```

### Form Labels
```typescript
<label htmlFor="email" className="...">
  Email
</label>
<input 
  id="email"
  type="email"
  aria-required="true"
  aria-invalid={hasError}
/>
```

### Focus States
```typescript
className="focus:outline-none focus:ring-2 focus:ring-blue-500"
```

---

**Son Güncelleme:** 22 Kasım 2025  
**Versiyon:** 1.0.0
