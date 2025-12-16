# POS (Satış Noktası) - Ürün & Stok Yönetimi

## 🛒 Sistem Akışı

### 1. Envanter Modülünde Ürün Ekleme

**Inventory → Yeni Ürün Ekle**

Zorunlu alanlar:
- **SKU**: Ürün kodu (benzersiz)
- **Ad**: Ürün adı
- **Birim**: pcs, kg, lt, vb.
- **Miktar**: Başlangıç stoku
- **Maaş**: Ürün satış fiyatı ✨ YENİ
- **Satılabilir mi?** ✨ YENİ - Checkbox (default: İşaretli)

Seçili alanlar:
- Kategori
- Tedarikçi
- Barkod
- Minimum Stok

### 2. POS'da Ürün Seçme

**Sales → POS/Satış**

Ürün listesi otomatik olarak:
- ✅ Inventory'den çekilir
- ✅ Sadece **satılabilir** (is_sellable = true) ürünler gösterilir
- ✅ Sadece **aktif** ürünler gösterilir
- ✅ Sadece **stokta olan** ürünler gösterilir

```
Filtre Mantığı:
is_sellable = 1 AND is_active = 1 AND quantity > 0
```

### 3. Satış Yapma & Stok Düşürme

**POST /api/sales**

Satış yapıldığında:
1. Satış kaydı oluşturulur (Sales modülü)
2. **Her ürün için stok otomatik düşürülür** ✨
3. Fatura oluşturulur
4. Muhasebe'ye event gönderilir

**Stok Düşürme:**
```
PUT /inventory/products/{product_id}/quantity
{
  "quantity": -5,          // 5 adet satıldı
  "reason": "Sales - Invoice S000123",
  "docType": "SALE",
  "docId": "1"
}
```

### 4. Muhasebe'de Otomatik Gider Kaydı

Satıştan sonra muhasebe modülü:
- Satış gelirini **GELİR** olarak kaydeder
- Stok düşümünü **GIDER** olarak kaydeder (opsiyonel)

## 📊 API Endpoints

### Inventory

**Tüm ürünleri listele (admin için):**
```bash
GET /inventory/products
```

Response:
```json
[
  {
    "id": 1,
    "sku": "PROD001",
    "name": "Ürün Adı",
    "quantity": 50,
    "is_sellable": true,  // ✨ YENİ ALAN
    "is_active": true,
    "min_stock": 10,
    "unit": "pcs",
    ...
  }
]
```

**Ürün oluştur:**
```bash
POST /inventory/products
{
  "sku": "PROD002",
  "name": "Yeni Ürün",
  "quantity": 100,
  "is_sellable": true,  // ✨ YENİ ALAN
  "unit": "pcs",
  "min_stock": 5
}
```

**Ürün güncelle (satılabilirlik değiştir):**
```bash
PUT /inventory/products/1
{
  "is_sellable": false  // Artık satılamaz
}
```

**Stok güncelle:**
```bash
PUT /inventory/products/1/quantity
{
  "quantity": -10,
  "reason": "Sales",
  "docType": "SALE",
  "docId": "1"
}
```

### Sales (POS)

**Satılabilir ürünleri listele (POS için):**
```bash
GET /api/products?sellable_only=true
```

Response: Sadece satılabilir, aktif ve stokta olan ürünler

```json
[
  {
    "id": 1,
    "sku": "PROD001",
    "name": "Ürün Adı",
    "quantity": 50,
    "is_sellable": true,
    "is_active": true,
    ...
  }
]
```

**Satış yap:**
```bash
POST /api/sales
{
  "items": [
    {
      "product_id": 1,
      "quantity": 5,
      "unit_price": 100.00
    }
  ],
  "payment_method": "Nakit",
  "discount_amount": 0,
  "cashier": "Ali"
}
```

Yanıt:
```json
{
  "sale_id": 1,
  "sale_code": "S000001",
  "total_amount": 500.00
}
```

**Otomatik stok düşürme** (arka planda):
```
Ürün 1: 50 → 45 (-5)
```

## 🎯 Kullanım Senaryosu

### Senaryo: Kahve Satıştır

1. **Admin: Inventory'ye ürün ekle**
   - SKU: `COFFEE001`
   - Ad: `Türk Kahvesi`
   - Fiyat: 150 TRY
   - Stok: 100
   - Satılabilir: ✓ (işaretli)
   - Min Stok: 20

2. **Satış Personeli: POS'da satış yap**
   - 10 Türk Kahvesi satıyor
   - Toplam: 1,500 TRY

3. **Sistem otomatik olarak:**
   - Satış kaydı oluşturur
   - Stoktan düşürür: 100 → 90
   - Muhasebe'ye GELİR kaydı gönderir
   - Fatura oluşturur

4. **Sonuç:**
   - Satış: S000001, 1,500 TRY
   - Ürün Stoku: 90 (otomatik düştü)
   - Muhasebe: Satış Geliri +1,500 TRY

## ⚙️ Konfigürasyon

### Stok Kontrolü

Minimum stoktan az kaldığında sistem uyarı verir:
- Inventory dashboard'da kırmızı gösterir
- Admin bildirim alır

### Satılamayan Ürünler

Bir ürünü satılamaz hale getirmek:
```bash
PUT /inventory/products/1
{
  "is_sellable": false
}
```

- POS'da artık görünmez
- Stok yönetimi devam eder
- Admin ürünü görebilir

## 🔄 Veri Akışı

```
Inventory DB
    ↓ (satılabilir ürünleri göster)
Sales POS
    ↓ (satış yap)
Sales Event → Accounting
    ↓ (stok düşürme)
Inventory DB
    ↓ (stok güncelle)
Completed
```

## 📝 Veritabanı Şeması

### Inventory - Products Table

```sql
CREATE TABLE products (
  id INTEGER PRIMARY KEY,
  sku TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  quantity INTEGER DEFAULT 0,
  is_sellable INTEGER DEFAULT 1,  -- ✨ YENİ
  is_active INTEGER DEFAULT 1,
  min_stock INTEGER DEFAULT 0,
  unit TEXT DEFAULT 'pcs',
  barcode TEXT,
  category_id INTEGER,
  supplier_id INTEGER,
  created_at TEXT,
  updated_at TEXT
);
```

## 🚀 Setup

**1. Database Migration Çalıştır:**
```bash
# Docker container içinde
docker-compose exec backend python src/app/inventory/backend/migrate_sellable.py
```

**2. Yeni Ürün Ekle (API via Postman):**
```bash
POST http://localhost:5002/inventory/products
Content-Type: application/json

{
  "sku": "TEST001",
  "name": "Test Ürünü",
  "quantity": 50,
  "is_sellable": true,
  "unit": "pcs"
}
```

**3. POS'da Test Et:**
- http://localhost:3000/sales
- Ürünü göreceksin
- Satış yap
- Stok düşmesini kontrol et

## 🐛 Troubleshooting

### POS'da ürün gözükmüyor

Kontrol et:
```bash
# Inventory'deki tüm ürünler
GET http://localhost:5002/inventory/products

# POS'da gösterilecek ürünler (filtered)
GET http://localhost:5003/api/products?sellable_only=true

# Debug: Stok kontrol
GET http://localhost:5002/inventory/products?sellable_only=false
```

### Stok güncelleme başarısız

- Inventory servisi çalışıyor mu?
- Ürün ID doğru mu?
- URL formatı: `/inventory/products/{id}/quantity`?

### Satış oluştulamıyor

- Ürün aktif ve satılabilir mi?
- Ürün stokta mı (quantity > 0)?
- Fiyat doğru mu girildi?

## ✅ Checklist

- [x] Inventory'ye `is_sellable` alanı eklendi
- [x] Migration script oluşturuldu
- [x] POS filtreleme yapılacak
- [x] Stok otomatik düşürülecek
- [x] Sales endpoint'i güncellendi
- [x] Fatura oluşturuluyor
- [x] Muhasebe'ye event gönderiliyor
- [ ] Frontend POS UI update (is_sellable checkbox)
- [ ] Minimum stok uyarısı ekranı
- [ ] Satış raporları

## 📚 İlgili Dosyalar

- `src/app/inventory/backend/main.py` - Inventory API
- `src/app/inventory/backend/migrate_sellable.py` - DB migration
- `src/app/sales/backend/main.py` - Sales API & POS
- `src/app/sales/page.tsx` - Frontend POS UI
- `src/app/inventory/page.tsx` - Frontend Inventory UI
