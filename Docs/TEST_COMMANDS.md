# Heptalink ERP - Test Komutları

## 🚀 Sistemı Başlatma

```powershell
# Tüm backend'leri başlat
python backend/start_all.py
```

Beklenen çıktı: 8 servis başlamalı
- Flask (5000)
- Accounting (5001)
- Inventory (5002)
- Sales (5003)
- Quality (5004)
- Maintenance (5005)
- Auth (5006)
- Procurement (5007)
- Projects (5008)

---

## 🔍 Health Check Testleri

```powershell
# Flask
curl http://localhost:5000/health

# Accounting
curl http://localhost:5001/

# Inventory
curl http://localhost:5002/

# Sales
curl http://localhost:5003/

# Quality
curl http://localhost:5004/

# Maintenance
curl http://localhost:5005/

# Auth
curl http://localhost:5006/health

# Procurement
curl http://localhost:5007/

# Projects
curl http://localhost:5008/
```

---

## 🔐 Auth Testleri

### 1. Kayıt (Register)
```powershell
curl -X POST http://localhost:5006/auth/register `
  -H "Content-Type: application/json" `
  -d '{
    "email": "test@example.com",
    "password": "test123",
    "full_name": "Test User"
  }'
```

### 2. Login (Token al)
```powershell
curl -X POST http://localhost:5006/auth/login `
  -H "Content-Type: application/json" `
  -d '{
    "email": "admin@heptalink.com",
    "password": "admin123"
  }'
```

Response'tan `access_token` değerini kopyala.

### 3. Me endpoint (Token ile)
```powershell
$token = "YOUR_TOKEN_HERE"
curl http://localhost:5006/auth/me `
  -H "Authorization: Bearer $token"
```

---

## 📦 Inventory CRUD Testleri

### 1. Ürün Listesi
```powershell
curl http://localhost:5002/inventory/products
```

### 2. Yeni Ürün Ekle
```powershell
curl -X POST http://localhost:5002/inventory/products `
  -H "Content-Type: application/json" `
  -d '{
    "sku": "TEST-001",
    "name": "Test Ürün",
    "unit": "adet",
    "min_stock": 10,
    "quantity": 100
  }'
```

### 3. Ürün Güncelle
```powershell
curl -X PUT http://localhost:5002/inventory/products/1 `
  -H "Content-Type: application/json" `
  -d '{
    "name": "Güncellenmiş İsim",
    "min_stock": 20
  }'
```

### 4. Ürün Sil
```powershell
curl -X DELETE http://localhost:5002/inventory/products/1
```

---

## 💰 Sales → Accounting Event Flow Testi

### 1. Satış Oluştur
```powershell
curl -X POST http://localhost:5003/api/sales `
  -H "Content-Type: application/json" `
  -d '{
    "items": [
      {"product_id": 1, "quantity": 2, "unit_price": 100.0}
    ],
    "payment_method": "cash",
    "discount_amount": 0,
    "cashier": "Test Cashier"
  }'
```

Response'tan `sale_id` değerini not et.

### 2. Accounting Event'i Consume Et
```powershell
curl -X POST http://localhost:5001/events/consume
```

### 3. Accounting Transaction'ları Kontrol Et
```powershell
curl http://localhost:5001/transactions
```

**Beklenen**: `Sales` kategorisinde `Income` tipinde transaction görünmeli.

### 4. Satış İadesi (Refund)
```powershell
curl -X POST http://localhost:5003/api/sales/1/refund
```

### 5. Refund Event'ini Consume Et
```powershell
curl -X POST http://localhost:5001/events/consume
```

### 6. Refund Transaction'ını Kontrol Et
```powershell
curl http://localhost:5001/transactions
```

**Beklenen**: `Sales` kategorisinde `Expense` tipinde refund transaction görünmeli.

---

## 🛒 Procurement → Accounting + Inventory Flow Testi

### 1. Purchase Order Oluştur
```powershell
curl -X POST http://localhost:5007/api/procurement/po `
  -H "Content-Type: application/json" `
  -d '{
    "supplierId": "SUP-001",
    "lines": [
      {"sku": "TEST-001", "qty": 50, "unitCost": 10.0}
    ]
  }'
```

### 2. Event'leri Consume Et (Accounting + Inventory)
```powershell
# Accounting
curl -X POST http://localhost:5001/events/consume

# Inventory
curl -X POST http://localhost:5002/events/consume
```

### 3. Sonuçları Kontrol Et
```powershell
# Accounting'de gider görünmeli
curl http://localhost:5001/transactions

# Inventory'de stok artmış olmalı
curl http://localhost:5002/inventory/products
```

---

## 👥 Personnel → Accounting Flow Testi

### 1. Bordro Yayınla
```powershell
curl -X POST http://localhost:5000/api/personnel/payroll `
  -H "Content-Type: application/json" `
  -d '{
    "period": "2025-12",
    "employees": [
      {"id": "1", "net": 15000, "gross": 18000, "employerCost": 4000}
    ]
  }'
```

### 2. Accounting Event'i Consume Et
```powershell
curl -X POST http://localhost:5001/events/consume
```

### 3. Bordro Giderini Kontrol Et
```powershell
curl http://localhost:5001/transactions
```

**Beklenen**: `Payroll` kategorisinde `Expense` tipinde transaction.

---

## 🔧 Maintenance → Accounting + Inventory Flow Testi

### 1. Work Order Kapat
```powershell
curl -X POST http://localhost:5005/api/maintenance/workorders/close `
  -H "Content-Type: application/json" `
  -d '{
    "assets": ["MACHINE-01"],
    "parts": [
      {"sku": "PART-001", "qty": 2, "unitCost": 50}
    ],
    "laborMinutes": 120
  }'
```

### 2. Event'leri Consume Et
```powershell
curl -X POST http://localhost:5001/events/consume
curl -X POST http://localhost:5002/events/consume
```

### 3. Sonuçları Kontrol Et
```powershell
curl http://localhost:5001/transactions
curl http://localhost:5002/inventory/products
```

---

## ⚠️ Quality → Accounting + Inventory Flow Testi

### 1. Nonconformance Oluştur
```powershell
curl -X POST http://localhost:5004/api/quality/nonconformance `
  -H "Content-Type: application/json" `
  -d '{
    "sku": "DEFECT-001",
    "qty": 5,
    "action": "scrap",
    "cost": 250
  }'
```

### 2. Event'leri Consume Et
```powershell
curl -X POST http://localhost:5001/events/consume
curl -X POST http://localhost:5002/events/consume
```

### 3. Sonuçları Kontrol Et
```powershell
curl http://localhost:5001/transactions
curl http://localhost:5002/inventory/products
```

---

## 📊 Projects → Accounting Flow Testi

### 1. Proje Maliyeti Kaydet
```powershell
curl -X POST http://localhost:5008/api/projects/cost `
  -H "Content-Type: application/json" `
  -d '{
    "projectId": "PRJ-001",
    "source": "material",
    "refId": "PO-000001",
    "amount": 5000,
    "currency": "TRY",
    "category": "materials"
  }'
```

### 2. Event'i Consume Et
```powershell
curl -X POST http://localhost:5001/events/consume
```

### 3. Sonuçları Kontrol Et
```powershell
curl http://localhost:5001/transactions
```

---

## ✅ Tüm Sistemin Doğrulanması

### 1. Tüm Modül Health Check'leri
```powershell
curl http://localhost:5000/api/health
```

Response'da tüm modüller `active: true` olmalı.

### 2. Pending Event Kontrolü
Her event consumer'ı çalıştırıp pending event kalıp kalmadığını kontrol et:
```powershell
curl -X POST http://localhost:5001/events/consume
curl -X POST http://localhost:5002/events/consume
```

**Beklenen**: `processed: 0` veya daha önce oluşturulan event'ler process edilmeli.

### 3. Final Durum Raporu
```powershell
# Tüm transactions
curl http://localhost:5001/transactions

# Tüm sales
curl http://localhost:5003/api/sales

# Tüm inventory
curl http://localhost:5002/inventory/products

# Tüm PO'lar
curl http://localhost:5007/api/procurement/po
```

---

## 🎯 Success Criteria

✅ 8 backend servisi başarıyla başladı
✅ Auth JWT token sistem çalışıyor
✅ Tüm CRUD endpoint'leri çalışıyor
✅ Sales → Accounting event flow çalışıyor
✅ Sales refund → Accounting event flow çalışıyor
✅ Procurement → Accounting + Inventory flow çalışıyor
✅ Personnel → Accounting flow çalışıyor
✅ Maintenance → Accounting + Inventory flow çalışıyor
✅ Quality → Accounting + Inventory flow çalışıyor
✅ Projects → Accounting flow çalışıyor

## 🐛 Troubleshooting

### Port Already in Use
```powershell
# Windows'ta port'u kullananan process'i bul ve kapat
netstat -ano | findstr :5000
taskkill /PID <PID> /F
```

### Module Not Found
```powershell
# Python path'i kontrol et
$env:PYTHONPATH = "c:\Users\samet\Desktop\heptalink-erp"
```

### Database Lock
Eğer SQLite lock hatası alırsan:
```powershell
# Tüm backend'leri kapat
# DB dosyalarını kontrol et (`.db-journal` dosyalarını sil)
# Tekrar başlat
```
