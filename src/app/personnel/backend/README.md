# 👥 Personnel Module Setup Guide

Bu, Heptalink ERP'nin bağımsız **Personel Modülü** backend altyapısıdır.

## 📋 Özellikler

- ✅ Çalışan Yönetimi (CRUD)
- ✅ Vardiya Planlama
- ✅ İzin Talepleri ve Onayları
- ✅ PostgreSQL Database
- ✅ Prisma ORM
- ✅ RESTful API Endpoints
- ✅ TypeScript

## 🛠️ Kurulum

### 1. Gerekli Paketleri Yükle

```powershell
npm install @prisma/client
npm install -D prisma
```

### 2. Database Ayarları

`.env` dosyasını düzenle ve kendi PostgreSQL bilgilerini gir:

```env
PERSONNEL_DATABASE_URL="postgresql://kullanici:sifre@localhost:5432/heptalink_personnel?schema=public"
```

### 3. Prisma Client Oluştur

```powershell
# Personnel modülü için Prisma client oluştur
npx prisma generate --schema=./src/app/personnel/backend/db/schema.prisma

# Database'i senkronize et
npx prisma db push --schema=./src/app/personnel/backend/db/schema.prisma
```

### 4. Database'i Kontrol Et (Opsiyonel)

```powershell
# Prisma Studio ile veritabanını görüntüle
npx prisma studio --schema=./src/app/personnel/backend/db/schema.prisma
```

## 🔌 API Endpoints

### Employees (Çalışanlar)

| Method | Endpoint | Açıklama |
|--------|----------|----------|
| GET | `/api/personnel/employees` | Tüm çalışanları listele |
| GET | `/api/personnel/employees?status=ACTIVE` | Aktif çalışanları filtrele |
| GET | `/api/personnel/employees/[id]` | Tek çalışan detayı |
| POST | `/api/personnel/employees` | Yeni çalışan ekle |
| PUT | `/api/personnel/employees/[id]` | Çalışan güncelle |
| DELETE | `/api/personnel/employees/[id]` | Çalışan sil |

### Shifts (Vardiyalar)

| Method | Endpoint | Açıklama |
|--------|----------|----------|
| GET | `/api/personnel/shifts` | Tüm vardiyaları listele |
| GET | `/api/personnel/shifts?employeeId=1` | Çalışana göre filtrele |
| POST | `/api/personnel/shifts` | Yeni vardiya oluştur |
| DELETE | `/api/personnel/shifts?id=1` | Vardiya sil |

### Leaves (İzinler)

| Method | Endpoint | Açıklama |
|--------|----------|----------|
| GET | `/api/personnel/leaves` | Tüm izinleri listele |
| GET | `/api/personnel/leaves?status=PENDING` | Bekleyen izinler |
| POST | `/api/personnel/leaves` | Yeni izin talebi |
| PUT | `/api/personnel/leaves` | İzin durumu güncelle |
| DELETE | `/api/personnel/leaves?id=1` | İzin sil |

### Stats (İstatistikler)

| Method | Endpoint | Açıklama |
|--------|----------|----------|
| GET | `/api/personnel/stats` | Personel istatistikleri |

## 📦 Örnek Request/Response

### Yeni Çalışan Ekle (POST)

```json
POST /api/personnel/employees
{
  "firstName": "Ahmet",
  "lastName": "Yılmaz",
  "email": "ahmet@example.com",
  "phone": "5551234567",
  "department": "IT",
  "position": "Senior Developer",
  "salary": 75000,
  "startDate": "2025-01-01",
  "status": "ACTIVE",
  "city": "İstanbul",
  "country": "Türkiye"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "firstName": "Ahmet",
    "lastName": "Yılmaz",
    "email": "ahmet@example.com",
    ...
  },
  "message": "Çalışan başarıyla eklendi."
}
```

## 🗂️ Database Schema

### Employee
- `id` - Otomatik artan ID
- `firstName` - Ad
- `lastName` - Soyad
- `email` - Email (Unique)
- `phone` - Telefon
- `department` - Departman
- `position` - Pozisyon
- `salary` - Maaş
- `startDate` - İşe başlama tarihi
- `status` - Durum (ACTIVE, ON_LEAVE, TERMINATED, SUSPENDED)
- `shifts[]` - İlişkili vardiyalar
- `leaves[]` - İlişkili izinler

### Shift
- `id` - Otomatik artan ID
- `employeeId` - Çalışan ID
- `date` - Vardiya tarihi
- `startTime` - Başlangıç saati
- `endTime` - Bitiş saati
- `type` - Tip (MORNING, EVENING, NIGHT, FULL_DAY)
- `notes` - Notlar

### Leave
- `id` - Otomatik artan ID
- `employeeId` - Çalışan ID
- `startDate` - Başlangıç tarihi
- `endDate` - Bitiş tarihi
- `type` - Tip (ANNUAL, SICK, UNPAID, MATERNITY, PATERNITY)
- `status` - Durum (PENDING, APPROVED, REJECTED, CANCELLED)
- `reason` - Sebep
- `approvedBy` - Onaylayan kişi
- `approvedAt` - Onay tarihi

## 🔐 Güvenlik

Bu modül bağımsız çalışsa da production'da:
- JWT token doğrulama ekleyin
- Rate limiting kullanın
- Input sanitization yapın
- CORS ayarlarını yapılandırın

## 📝 Notlar

- Her modül kendi database'ini kullanır (modüler yapı)
- İleride tüm modüller tek bir central database'e entegre edilebilir
- Prisma client her modül için ayrı generate edilir
- API route'lar Next.js App Router kullanır

## 🚀 Sonraki Adımlar

1. Frontend'i API'ye bağla
2. Real-time güncellemeler için Socket.io ekle (opsiyonel)
3. Export/Import özellikleri (Excel, PDF)
4. Advanced filtering ve search
5. Dashboard analytics

---

**Geliştirici:** Heptalink Team  
**Versiyon:** 1.0.0  
**Tarih:** Kasım 2025
