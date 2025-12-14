# Heptalink ERP - PowerShell Test Komutları

## ⚠️ Önemli Not
PowerShell'de `curl` aslında `Invoke-WebRequest` alias'ıdır ve farklı syntax kullanır.
Bu dosyadaki tüm komutlar PowerShell için optimize edilmiştir.

---

## 🚀 Sistemi Başlatma

```powershell
# Tüm backend'leri başlat
python backend/start_all.py
```

---

## 🔍 Health Check Testleri

```powershell
# Flask (UseBasicParsing kullanarak)
Invoke-WebRequest -Uri http://localhost:5000/health -UseBasicParsing | Select-Object -ExpandProperty Content

# Kısa syntax (alias)
(iwr http://localhost:5001/ -UseBasicParsing).Content
(iwr http://localhost:5002/ -UseBasicParsing).Content
(iwr http://localhost:5003/ -UseBasicParsing).Content
(iwr http://localhost:5004/ -UseBasicParsing).Content
(iwr http://localhost:5005/ -UseBasicParsing).Content
(iwr http://localhost:5006/health -UseBasicParsing).Content
(iwr http://localhost:5007/ -UseBasicParsing).Content
(iwr http://localhost:5008/ -UseBasicParsing).Content
```

---

## 🔐 Auth Testleri

### 1. Kayıt (Register)
```powershell
$body = @{
    email = "test@example.com"
    password = "test123"
    full_name = "Test User"
} | ConvertTo-Json

Invoke-RestMethod -Uri http://localhost:5006/auth/register `
    -Method POST `
    -ContentType "application/json" `
    -Body $body
```

### 2. Login (Token al)
```powershell
$loginBody = @{
    email = "admin@heptalink.com"
    password = "admin123"
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri http://localhost:5006/auth/login `
    -Method POST `
    -ContentType "application/json" `
    -Body $loginBody

# Token'ı kaydet
$token = $response.access_token
Write-Host "Token: $token"
```

### 3. Me endpoint (Token ile)
```powershell
Invoke-RestMethod -Uri http://localhost:5006/auth/me `
    -Method GET `
    -Headers @{Authorization = "Bearer $token"}
```

---

## 📦 Inventory CRUD Testleri

### 1. Ürün Listesi
```powershell
Invoke-RestMethod -Uri http://localhost:5002/inventory/products
```

### 2. Yeni Ürün Ekle
```powershell
$product = @{
    sku = "TEST-001"
    name = "Test Ürün"
    unit = "adet"
    min_stock = 10
    quantity = 100
} | ConvertTo-Json

Invoke-RestMethod -Uri http://localhost:5002/inventory/products `
    -Method POST `
    -ContentType "application/json" `
    -Body $product
```

### 3. Ürün Güncelle
```powershell
$update = @{
    name = "Güncellenmiş İsim"
    min_stock = 20
} | ConvertTo-Json

Invoke-RestMethod -Uri http://localhost:5002/inventory/products/1 `
    -Method PUT `
    -ContentType "application/json" `
    -Body $update
```

### 4. Ürün Sil
```powershell
Invoke-RestMethod -Uri http://localhost:5002/inventory/products/1 -Method DELETE
```

---

## 💰 Sales → Accounting Event Flow Testi

### 1. Satış Oluştur
```powershell
$sale = @{
    items = @(
        @{
            product_id = 1
            quantity = 2
            unit_price = 100.0
        }
    )
    payment_method = "cash"
    discount_amount = 0
    cashier = "Test Cashier"
} | ConvertTo-Json -Depth 3

$saleResult = Invoke-RestMethod -Uri http://localhost:5003/api/sales `
    -Method POST `
    -ContentType "application/json" `
    -Body $sale

Write-Host "Sale ID: $($saleResult.sale_id)"
```

### 2. Accounting Event'i Consume Et
```powershell
Invoke-RestMethod -Uri http://localhost:5001/events/consume -Method POST
```

### 3. Accounting Transaction'ları Kontrol Et
```powershell
Invoke-RestMethod -Uri http://localhost:5001/transactions
```

### 4. Satış İadesi (Refund)
```powershell
Invoke-RestMethod -Uri http://localhost:5003/api/sales/1/refund -Method POST
```

### 5. Refund Event'ini Consume Et
```powershell
Invoke-RestMethod -Uri http://localhost:5001/events/consume -Method POST
```

### 6. Refund Transaction'ını Kontrol Et
```powershell
Invoke-RestMethod -Uri http://localhost:5001/transactions
```

---

## 🛒 Procurement → Accounting + Inventory Flow Testi

### 1. Purchase Order Oluştur
```powershell
$po = @{
    supplierId = "SUP-001"
    lines = @(
        @{
            sku = "TEST-001"
            qty = 50
            unitCost = 10.0
        }
    )
} | ConvertTo-Json -Depth 3

Invoke-RestMethod -Uri http://localhost:5007/api/procurement/po `
    -Method POST `
    -ContentType "application/json" `
    -Body $po
```

### 2. Event'leri Consume Et
```powershell
# Accounting
Invoke-RestMethod -Uri http://localhost:5001/events/consume -Method POST

# Inventory
Invoke-RestMethod -Uri http://localhost:5002/events/consume -Method POST
```

### 3. Sonuçları Kontrol Et
```powershell
# Accounting'de gider görünmeli
Invoke-RestMethod -Uri http://localhost:5001/transactions

# Inventory'de stok artmış olmalı
Invoke-RestMethod -Uri http://localhost:5002/inventory/products
```

---

## 👥 Personnel → Accounting Flow Testi

### 1. Bordro Yayınla
```powershell
$payroll = @{
    period = "2025-12"
    employees = @(
        @{
            id = "1"
            net = 15000
            gross = 18000
            employerCost = 4000
        }
    )
} | ConvertTo-Json -Depth 3

Invoke-RestMethod -Uri http://localhost:5000/api/personnel/payroll `
    -Method POST `
    -ContentType "application/json" `
    -Body $payroll
```

### 2. Accounting Event'i Consume Et
```powershell
Invoke-RestMethod -Uri http://localhost:5001/events/consume -Method POST
```

### 3. Bordro Giderini Kontrol Et
```powershell
Invoke-RestMethod -Uri http://localhost:5001/transactions
```

---

## 🔧 Maintenance → Accounting + Inventory Flow Testi

### 1. Work Order Kapat
```powershell
$wo = @{
    assets = @("MACHINE-01")
    parts = @(
        @{
            sku = "PART-001"
            qty = 2
            unitCost = 50
        }
    )
    laborMinutes = 120
} | ConvertTo-Json -Depth 3

Invoke-RestMethod -Uri http://localhost:5005/api/maintenance/workorders/close `
    -Method POST `
    -ContentType "application/json" `
    -Body $wo
```

### 2. Event'leri Consume Et
```powershell
Invoke-RestMethod -Uri http://localhost:5001/events/consume -Method POST
Invoke-RestMethod -Uri http://localhost:5002/events/consume -Method POST
```

### 3. Sonuçları Kontrol Et
```powershell
Invoke-RestMethod -Uri http://localhost:5001/transactions
Invoke-RestMethod -Uri http://localhost:5002/inventory/products
```

---

## ⚠️ Quality → Accounting + Inventory Flow Testi

### 1. Nonconformance Oluştur
```powershell
$nc = @{
    sku = "DEFECT-001"
    qty = 5
    action = "scrap"
    cost = 250
} | ConvertTo-Json

Invoke-RestMethod -Uri http://localhost:5004/api/quality/nonconformance `
    -Method POST `
    -ContentType "application/json" `
    -Body $nc
```

### 2. Event'leri Consume Et
```powershell
Invoke-RestMethod -Uri http://localhost:5001/events/consume -Method POST
Invoke-RestMethod -Uri http://localhost:5002/events/consume -Method POST
```

### 3. Sonuçları Kontrol Et
```powershell
Invoke-RestMethod -Uri http://localhost:5001/transactions
Invoke-RestMethod -Uri http://localhost:5002/inventory/products
```

---

## 📊 Projects → Accounting Flow Testi

### 1. Proje Maliyeti Kaydet
```powershell
$cost = @{
    projectId = "PRJ-001"
    source = "material"
    refId = "PO-000001"
    amount = 5000
    currency = "TRY"
    category = "materials"
} | ConvertTo-Json

Invoke-RestMethod -Uri http://localhost:5008/api/projects/cost `
    -Method POST `
    -ContentType "application/json" `
    -Body $cost
```

### 2. Event'i Consume Et
```powershell
Invoke-RestMethod -Uri http://localhost:5001/events/consume -Method POST
```

### 3. Sonuçları Kontrol Et
```powershell
Invoke-RestMethod -Uri http://localhost:5001/transactions
```

---

## ✅ Tüm Sistemin Doğrulanması

### 1. Tüm Modül Health Check'leri
```powershell
Invoke-RestMethod -Uri http://localhost:5000/api/health
```

### 2. Tüm Servisleri Tek Komutla Kontrol Et
```powershell
$ports = @(5000, 5001, 5002, 5003, 5004, 5005, 5006, 5007, 5008)
foreach ($port in $ports) {
    try {
        $result = Invoke-WebRequest -Uri "http://localhost:$port" -UseBasicParsing -TimeoutSec 2 -ErrorAction Stop
        Write-Host "✅ Port $port - OK" -ForegroundColor Green
    } catch {
        Write-Host "❌ Port $port - NOT RESPONDING" -ForegroundColor Red
    }
}
```

---

## 🐛 Troubleshooting

### Port Already in Use
```powershell
# Port kullanan process'i bul
netstat -ano | Select-String ":5000"

# Process'i kapat (PID ile)
taskkill /PID <PID> /F

# Tüm Python process'lerini göster
tasklist | Select-String python

# TÜM Python process'lerini kapat (dikkatli!)
Get-Process python* | Stop-Process -Force
```

### Module Not Found
```powershell
# Python path'i ayarla
$env:PYTHONPATH = "C:\Users\samet\Desktop\heptalink-erp"
```

### Database Lock
```powershell
# Tüm backend'leri kapat
Get-Process python* | Stop-Process -Force

# Journal dosyalarını bul ve sil
Get-ChildItem -Path . -Recurse -Filter "*.db-journal" | Remove-Item

# Tekrar başlat
python backend/start_all.py
```

### Python-dotenv Eksikse
```powershell
pip install python-dotenv
```

---

## 🎯 Hızlı Test Script'i

Tüm testleri otomatik çalıştırmak için:

```powershell
# test.ps1 oluştur ve bu kodu içine kopyala:

Write-Host "🧪 Heptalink ERP Test Suite" -ForegroundColor Cyan

# 1. Health Checks
Write-Host "`n1️⃣ Health Checks..." -ForegroundColor Yellow
$ports = @(5000, 5001, 5002, 5003, 5004, 5005, 5006, 5007, 5008)
foreach ($port in $ports) {
    try {
        Invoke-WebRequest -Uri "http://localhost:$port" -UseBasicParsing -TimeoutSec 2 -ErrorAction Stop | Out-Null
        Write-Host "✅ Port $port - OK" -ForegroundColor Green
    } catch {
        Write-Host "❌ Port $port - FAIL" -ForegroundColor Red
    }
}

# 2. Auth Test
Write-Host "`n2️⃣ Auth Test..." -ForegroundColor Yellow
try {
    $loginBody = @{email="admin@heptalink.com";password="admin123"} | ConvertTo-Json
    $response = Invoke-RestMethod -Uri http://localhost:5006/auth/login -Method POST -ContentType "application/json" -Body $loginBody
    Write-Host "✅ Auth Token: $($response.access_token.Substring(0,20))..." -ForegroundColor Green
} catch {
    Write-Host "❌ Auth Failed: $_" -ForegroundColor Red
}

# 3. Inventory Test
Write-Host "`n3️⃣ Inventory Test..." -ForegroundColor Yellow
try {
    $products = Invoke-RestMethod -Uri http://localhost:5002/inventory/products
    Write-Host "✅ Found $($products.Count) products" -ForegroundColor Green
} catch {
    Write-Host "❌ Inventory Failed: $_" -ForegroundColor Red
}

Write-Host "`n✅ Test Suite Complete!" -ForegroundColor Cyan
```

Çalıştırmak için:
```powershell
.\test.ps1
```
