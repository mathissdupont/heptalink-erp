# Otomatik Maaş Ödeme Sistemi

## 📋 Genel Bakış

Personel modülüne otomatik maaş ödeme sistemi eklendi. Bu sistem her gün çalışarak, maaş ödeme günü gelen personellerin maaşlarını otomatik olarak muhasebe modülüne gider kaydı olarak aktarır.

## 🔧 Yapılan Değişiklikler

### 1. Database Schema Güncellemesi

**Employees** tablosuna yeni alanlar eklendi:
- `salaryPaymentDay` (INTEGER): Maaş ödeme günü (1-31 arası, default: 1)
- `lastPaymentDate` (TEXT): Son maaş ödeme tarihi (YYYY-MM-DD formatında)

### 2. Maaş Scheduler Servisi

Yeni bir servis oluşturuldu: `salary_scheduler.py`

**Özellikler:**
- Her saat çalışır ve maaş ödeme günü kontrol eder
- Bir ayda bir kez ödeme yapar (aynı ay içinde tekrar ödemez)
- Otomatik event publish eder → Accounting modülüne
- Background thread'de çalışır

**Event Format:**
```json
{
  "eventType": "personnel.salary_paid",
  "eventData": {
    "employeeId": 123,
    "employeeName": "Ahmet Yılmaz",
    "amount": 15000.0,
    "currency": "TRY",
    "paymentDate": "2025-12-15",
    "period": "2025-12"
  }
}
```

### 3. Docker Integration

`docker-compose.dev.yml` dosyasına yeni servis eklendi:
```yaml
salary-scheduler:
  # Standalone Python process
  # Runs: src/app/personnel/backend/run_salary_scheduler.py
  # Checks every hour for due salary payments
```

## 🚀 Kullanım

### Docker ile Başlatma

```bash
# Tüm servisleri başlat (scheduler dahil)
docker-compose -f docker-compose.dev.yml up

# Sadece scheduler loglarını izle
docker-compose -f docker-compose.dev.yml logs -f salary-scheduler
```

### Manuel Başlatma (Docker olmadan)

```bash
# Scheduler'ı ayrı bir terminal'de çalıştır
python src/app/personnel/backend/run_salary_scheduler.py
```

### Database Migration

Mevcut bir veritabanınız varsa, yeni alanları eklemek için:

```bash
python src/app/personnel/backend/migrate_salary_fields.py
```

## 📊 Örnek Kullanım

### 1. Personel Eklerken

Frontend veya API'den personel eklerken `salaryPaymentDay` belirtin:

**Frontend (Personnel page):**
```typescript
// Maaş ödeme günü alanı eklenecek (1-31 arası)
salaryPaymentDay: 15  // Her ayın 15'inde ödeme yapılacak
```

**API Request:**
```bash
POST /api/personnel/employees
{
  "firstName": "Ahmet",
  "lastName": "Yılmaz",
  "email": "ahmet@example.com",
  "department": "IT",
  "position": "Developer",
  "salary": 15000,
  "salaryPaymentDay": 15,
  "startDate": "2025-01-01"
}
```

### 2. Otomatik Ödeme Örneği

**Durum:** Bugün 15 Aralık 2025

**Sistem Akışı:**
1. Scheduler her saat çalışır
2. `salaryPaymentDay = 15` olan tüm aktif personelleri bulur
3. `lastPaymentDate` kontrolü yapar (aynı ay içinde ödenmemiş olmalı)
4. Her personel için:
   - Accounting'e event publish eder
   - `lastPaymentDate`'i günceller
   - Log kaydı oluşturur

**Logs:**
```
2025-12-15 10:00:00 - INFO - 🔍 Checking salary payments for 2025-12-15...
2025-12-15 10:00:01 - INFO - 💰 Salary payment processed: Ahmet Yılmaz - 15000.0 TRY
2025-12-15 10:00:01 - INFO - 💰 Salary payment processed: Ayşe Demir - 12000.0 TRY
2025-12-15 10:00:02 - INFO - ✅ Processed 2 salary payments
```

### 3. Accounting'de Görüntüleme

Maaş ödemeleri otomatik olarak muhasebe gider kayıtlarına eklenir:

**Accounting → Transactions:**
- **Tarih:** 2025-12-15
- **Tip:** Gider
- **Kategori:** Personel Maaşı
- **Açıklama:** Maaş ödemesi: Ahmet Yılmaz (2025-12)
- **Tutar:** 15,000.00 TRY

## ⚙️ Konfigürasyon

### Ödeme Kontrolü Sıklığı

Default: Her 1 saat (3600 saniye)

Değiştirmek için `salary_scheduler.py` içinde:
```python
SalaryScheduler(check_func, interval=3600)  # saniye cinsinden
```

### Ödeme Günü Belirleme

- **Minimum:** 1 (ayın ilk günü)
- **Maximum:** 31
- **Default:** 1
- **Not:** 31'i seçerseniz, 30 günlük aylarda otomatik olarak ayın son günü kullanılır

### Manuel Test

Bugünün tarihine bakmaksızın manuel test için:

```python
# Backend container'ına gir
docker-compose exec backend bash

# Python shell'i aç
python

# Test kodu
from src.app.personnel.backend.database import get_personnel_db
from backend.core.module_manager import get_module_manager
from src.app.personnel.backend.salary_scheduler import process_due_salaries

db = get_personnel_db()
manager = get_module_manager()
result = process_due_salaries(db, manager)
print(f"Processed: {result['processed']} payments")
```

## 🔍 Troubleshooting

### Scheduler Çalışmıyor

```bash
# Scheduler loglarını kontrol et
docker-compose logs salary-scheduler

# Servis durumunu kontrol et
docker-compose ps
```

### Event Publish Edilmiyor

1. Module manager çalışıyor mu kontrol et
2. Personnel ve Accounting modül ID'leri doğru mu
3. Event queue'su dolu mu:

```bash
# Backend container'a gir
docker-compose exec backend python

# Event queue kontrol
from backend.core.module_manager import get_module_manager
m = get_module_manager()
# Queue kontrolü
```

### Maaş Iki Kez Ödendi

- `lastPaymentDate` alanı doğru güncelleniyor mu kontrol edin
- Aynı ay içinde tekrar ödeme yapmaması gerekir

## 📝 API Endpoints

### Personel Listesi (Maaş Bilgileri ile)

```bash
GET /api/personnel/employees
```

Response:
```json
[
  {
    "id": 1,
    "firstName": "Ahmet",
    "lastName": "Yılmaz",
    "salary": 15000,
    "salaryPaymentDay": 15,
    "lastPaymentDate": "2025-12-15",
    ...
  }
]
```

### Personel Güncelleme (Maaş Ödeme Günü)

```bash
PUT /api/personnel/employees/1
{
  "salaryPaymentDay": 20
}
```

## 🎯 Gelecek Geliştirmeler

- [ ] Frontend'e maaş ödeme günü input alanı ekle
- [ ] Maaş ödeme geçmişi sayfası
- [ ] Email notification (maaş ödendiğinde)
- [ ] Farklı ödeme periyotları (haftalık, iki haftada bir, vb.)
- [ ] Maaş ödeme raporu/özeti
- [ ] Otomatik kesintiler (vergi, sigorta, vb.)

## 📚 İlgili Dosyalar

- `src/app/personnel/backend/database.py` - Schema tanımı
- `src/app/personnel/backend/salary_scheduler.py` - Scheduler servisi
- `src/app/personnel/backend/run_salary_scheduler.py` - Standalone runner
- `src/app/personnel/backend/migrate_salary_fields.py` - DB migration
- `docker-compose.dev.yml` - Docker servis tanımı
- `src/app/accounting/backend/routers/events.py` - Event processor

## ✅ Test Checklist

- [x] Database schema updated
- [x] Migration script created
- [x] Scheduler service implemented
- [x] Docker integration added
- [x] Event publishing works
- [x] Accounting receives payroll events
- [x] Duplicate payment prevention
- [ ] Frontend UI for payment day field
- [ ] End-to-end test with real dates
