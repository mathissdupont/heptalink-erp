# Heptalink ERP - API Endpoints Listesi

## Flask Ana Backend (Port 5000)
- `GET /health` - Health check
- `GET /api/health` - API health check + module status
- `GET /api/personnel/employees` - Tüm çalışanları listele
- `POST /api/personnel/employees` - Yeni çalışan oluştur
- `GET /api/personnel/employees/{id}` - Çalışan detayı
- `PUT /api/personnel/employees/{id}` - Çalışan güncelle
- `DELETE /api/personnel/employees/{id}` - Çalışan sil
- `GET /api/personnel/employees/stats` - Çalışan istatistikleri
- `GET /api/personnel/shifts` - Vardiyaları listele
- `POST /api/personnel/shifts` - Vardiya oluştur
- `GET /api/personnel/shifts/{id}` - Vardiya detayı
- `PUT /api/personnel/shifts/{id}` - Vardiya güncelle
- `DELETE /api/personnel/shifts/{id}` - Vardiya sil
- `POST /api/personnel/shifts/auto` - Otomatik vardiya planla
- `GET /api/personnel/leaves` - İzinleri listele
- `POST /api/personnel/leaves` - İzin talebi oluştur
- `GET /api/personnel/leaves/{id}` - İzin detayı
- `PUT /api/personnel/leaves/{id}` - İzin güncelle (onay/red)
- `DELETE /api/personnel/leaves/{id}` - İzin sil
- `GET /api/personnel/shift-presets` - Vardiya şablonlarını listele
- `POST /api/personnel/shift-presets` - Vardiya şablonu oluştur
- `PUT /api/personnel/shift-presets/{id}` - Şablon güncelle
- `DELETE /api/personnel/shift-presets/{id}` - Şablon sil
- `POST /api/personnel/payroll` - Bordro yayınla (→ accounting event)

## Accounting (Port 5001)
- `GET /` - Status check
- `GET /transactions` - Tüm işlemleri listele
- `POST /transactions` - Yeni işlem oluştur
- `PUT /transactions/{id}` - İşlem güncelle
- `DELETE /transactions/{id}` - İşlem sil
- `GET /invoices` - Tüm faturaları listele
- `POST /invoices` - Yeni fatura oluştur
- `GET /invoices/{id}` - Fatura detayı
- `PATCH /invoices/{id}/status` - Fatura durumu güncelle
- `DELETE /invoices/{id}` - Fatura sil
- `POST /events/consume` - Pending event'leri consume et (sales/inventory/procurement/personnel/maintenance/quality/projects)

## Inventory (Port 5002)
- `GET /` - Status check
- `GET /inventory/products` - Tüm ürünleri listele
- `POST /inventory/products` - Yeni ürün oluştur
- `PUT /inventory/products/{id}` - Ürün detaylarını güncelle
- `DELETE /inventory/products/{id}` - Ürün sil
- `PUT /inventory/products/{id}/quantity` - Ürün miktarı güncelle (→ accounting event)
- `POST /events/consume` - Pending event'leri consume et (procurement PO/quality NC/maintenance WO)

## Sales (Port 5003)
- `GET /` - Status check
- `GET /api/sales` - Tüm satışları listele
- `POST /api/sales` - Yeni satış oluştur (→ accounting event)
- `GET /api/sales/{id}` - Satış detayı
- `POST /api/sales/{id}/refund` - Satış iadesi (→ accounting refund event)
- `GET /api/sales/{id}/invoice` - Fatura PDF indir
- `GET /api/invoices` - Sales faturalarını listele

## Quality (Port 5004)
- `GET /` - Status check
- `GET /api/quality/nonconformance` - Tüm NC'leri listele
- `POST /api/quality/nonconformance` - Yeni NC oluştur (→ accounting + inventory event)

## Maintenance (Port 5005)
- `GET /` - Status check
- `GET /api/maintenance/workorders` - Tüm WO'ları listele
- `POST /api/maintenance/workorders/close` - WO kapat (→ accounting + inventory event)

## Auth/Admin (Port 5006)
- `GET /health` - Health check
- `POST /auth/register` - Yeni kullanıcı kayıt
- `POST /auth/login` - Login (JWT token döner)
- `GET /auth/me` - Mevcut kullanıcı bilgisi (requires Authorization: Bearer <token>)

## Procurement (Port 5007)
- `GET /` - Status check
- `GET /api/procurement/po` - Tüm PO'ları listele
- `POST /api/procurement/po` - Yeni PO oluştur (→ accounting + inventory event)
- `GET /api/procurement/invoice` - Tüm AP faturalarını listele
- `POST /api/procurement/invoice` - Yeni AP faturası oluştur (→ accounting event)

## Projects (Port 5008)
- `GET /` - Status check
- `GET /api/projects/cost` - Tüm proje maliyetlerini listele
- `POST /api/projects/cost` - Yeni maliyet kaydet (→ accounting event)

## Event Flow (Otomatik Entegrasyonlar)
1. **Sales → Accounting**: Satış faturası → Gelir kaydı
2. **Sales → Accounting (Refund)**: Satış iadesi → Gider kaydı
3. **Inventory → Accounting**: Stok değişikliği → Gelir/Gider
4. **Procurement → Accounting + Inventory**: PO → Gider + Stok artışı
5. **Procurement → Accounting**: AP faturası → Gider
6. **Personnel → Accounting**: Bordro → Gider
7. **Maintenance → Accounting + Inventory**: WO → Gider + Parça sarfı
8. **Quality → Accounting + Inventory**: NC → Gider + Hurda düşümü
9. **Projects → Accounting**: Maliyet → Gider

## Event Consumer Endpoints
- `POST http://127.0.0.1:5001/events/consume` - Accounting event'leri işle
- `POST http://127.0.0.1:5002/events/consume` - Inventory event'leri işle

## Test Senaryoları
1. **Satış Akışı**: POST /api/sales → /events/consume (5001) → accounting'de gelir görünür
2. **Satınalma Akışı**: POST /api/procurement/po → /events/consume (5001 + 5002) → accounting'de gider + inventory'de stok artışı
3. **Bordro Akışı**: POST /api/personnel/payroll → /events/consume (5001) → accounting'de bordro gideri
4. **Bakım Akışı**: POST /api/maintenance/workorders/close → /events/consume (5001 + 5002) → accounting'de gider + inventory'de parça eksilmesi
5. **Kalite Akışı**: POST /api/quality/nonconformance → /events/consume (5001 + 5002) → accounting'de hurda gideri + inventory'de stok eksilmesi
