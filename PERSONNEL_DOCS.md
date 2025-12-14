# Personel Modülü - Kapsamlı Dokümantasyon

## Sistem Özeti

Heptalink ERP'nin **Personel Modülü** tam kapsamlı bir çalışan yönetim sistemidir. SQLite veritabanı, RESTful API'ler ve modern React frontend ile inşa edilmiş olup, tüm personel operasyonlarını yönetmek için tasarlanmıştır.

---

## 🏗️ Mimari

### Katmanlar
1. **Frontend**: Next.js 16 (App Router), React hooks, TypeScript
2. **Backend**: SQLite (better-sqlite3), modular domain services
3. **API**: RESTful routes with comprehensive error handling
4. **Veri Tabanı**: SQLite WAL mode, foreign keys, indexed queries

### Folder Yapısı
```
src/app/personnel/
├── backend/                    # Backend services
│   ├── connection.ts          # DB singleton & initialization
│   ├── database.ts            # Enums, interfaces, schema
│   ├── employees.ts           # Employee CRUD
│   ├── shifts.ts              # Shift management
│   ├── leaves.ts              # Leave management
│   └── shiftPresets.ts        # Preset templates
├── db/
│   └── personnel.db           # SQLite database file
├── page.tsx                   # Main frontend component (1363 lines)
└── api/
    ├── employees/
    │   ├── route.ts           # GET, POST employees
    │   └── [id]/route.ts      # GET, PUT, DELETE single employee
    ├── shifts/
    │   ├── route.ts           # GET, POST, DELETE shifts
    │   └── auto/route.ts      # POST auto-schedule shifts
    ├── leaves/
    │   └── route.ts           # GET, POST, PUT, DELETE leaves
    ├── shift-presets/
    │   └── route.ts           # CRUD shift templates
    └── stats/
        └── route.ts           # Employee statistics
```

---

## 📊 Veritabanı Şeması

### Employees Table
```sql
CREATE TABLE employees (
  id INTEGER PRIMARY KEY,
  firstName TEXT NOT NULL,
  lastName TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  department TEXT NOT NULL,
  position TEXT NOT NULL,
  salary REAL NOT NULL,
  startDate TEXT NOT NULL,
  endDate TEXT,
  status TEXT DEFAULT 'ACTIVE',
  workType TEXT DEFAULT 'Tam Zamanlı',
  isShiftWorker INTEGER DEFAULT 0,
  avatar TEXT, address TEXT, city TEXT, country TEXT,
  createdAt, updatedAt TIMESTAMPS
)
```

**Statuses**: ACTIVE, ON_LEAVE, TERMINATED, SUSPENDED
**WorkTypes**: Tam Zamanlı, Vardiyalı, Kısmi Zamanlı, etc.

### Shifts Table
```sql
CREATE TABLE shifts (
  id INTEGER PRIMARY KEY,
  employeeId INTEGER FOREIGN KEY,
  date TEXT NOT NULL,
  startTime TEXT, endTime TEXT,
  type TEXT, notes TEXT,
  createdAt, updatedAt TIMESTAMPS
)
```

### Leaves Table
```sql
CREATE TABLE leaves (
  id INTEGER PRIMARY KEY,
  employeeId INTEGER FOREIGN KEY,
  startDate TEXT, endDate TEXT,
  type TEXT, status TEXT DEFAULT 'PENDING',
  reason TEXT, approvedBy TEXT, approvedAt TEXT,
  createdAt, updatedAt TIMESTAMPS
)
```

**Leave Types**: ANNUAL, SICK, UNPAID, MATERNITY, PATERNITY
**Leave Statuses**: PENDING, APPROVED, REJECTED, CANCELLED

### Shift Presets Table
```sql
CREATE TABLE shift_presets (
  id INTEGER PRIMARY KEY,
  name TEXT UNIQUE, startTime TEXT, endTime TEXT,
  color TEXT DEFAULT '#3B82F6',
  isActive INTEGER DEFAULT 1,
  createdAt, updatedAt TIMESTAMPS
)
```

**Default Presets**: Sabah, Öğle, Akşam, Gece, Tam Gün

---

## 🔌 API Endpoints

### Çalışanlar (Employees)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/personnel/employees` | List all employees (with filters) |
| GET | `/api/personnel/employees/[id]` | Get employee details |
| POST | `/api/personnel/employees` | Create new employee |
| PUT | `/api/personnel/employees/[id]` | Update employee |
| DELETE | `/api/personnel/employees/[id]` | Delete employee |

**Query Parameters**:
- `status`: Filter by ACTIVE\|ON_LEAVE\|TERMINATED\|SUSPENDED
- `department`: Filter by department name

**Request/Response Example**:
```json
POST /api/personnel/employees
{
  "firstName": "Ahmet",
  "lastName": "Yılmaz",
  "email": "ahmet@company.com",
  "department": "IT",
  "position": "Software Engineer",
  "salary": 50000,
  "startDate": "2024-01-01",
  "workType": "Tam Zamanlı",
  "isShiftWorker": 0
}

Response:
{
  "success": true,
  "data": { ...employee object... },
  "message": "Çalışan başarıyla eklendi."
}
```

### İzinler (Leaves)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/personnel/leaves` | List all leaves |
| POST | `/api/personnel/leaves` | Create leave request |
| PUT | `/api/personnel/leaves` | Update leave status |
| DELETE | `/api/personnel/leaves` | Delete leave |

**Auto Status Sync**:
- APPROVED → Employee status = ON_LEAVE
- REJECTED/CANCELLED → Employee status = ACTIVE

**Request Example**:
```json
POST /api/personnel/leaves
{
  "employeeId": 1,
  "startDate": "2024-02-01",
  "endDate": "2024-02-05",
  "type": "ANNUAL",
  "reason": "Vacation"
}
```

### Vardiyalar (Shifts)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/personnel/shifts` | List shifts with filters |
| POST | `/api/personnel/shifts` | Create shift |
| DELETE | `/api/personnel/shifts` | Delete shift |
| POST | `/api/personnel/shifts/auto` | Auto-schedule shifts |

**Overlap Detection**: Prevents same employee from having overlapping shifts on same day.

**Auto-Plan Request**:
```json
POST /api/personnel/shifts/auto
{
  "presetId": 1,
  "startDate": "2024-02-01",
  "endDate": "2024-02-28",
  "onlyShiftWorkers": true
}

Response:
{
  "success": true,
  "data": {
    "created": 40,
    "skipped": 5
  }
}
```

### Vardiya Şablonları (Shift Presets)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/personnel/shift-presets` | List presets |
| POST | `/api/personnel/shift-presets` | Create preset |
| PUT | `/api/personnel/shift-presets` | Update preset |
| DELETE | `/api/personnel/shift-presets` | Delete preset |

**Query Parameters**:
- `activeOnly=true`: Only active presets

### İstatistikler (Stats)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/personnel/stats` | Get employee statistics |

**Response**:
```json
{
  "success": true,
  "data": {
    "total": 50,
    "active": 45,
    "onLeave": 3,
    "terminated": 2
  }
}
```

---

## 🎨 Frontend Özellikleri

### Tab 1: Personel Listesi
- ✅ Çalışan tablosu (ad, departman, pozisyon, email, telefon, maaş, status)
- ✅ Search ve filter capabilities
- ✅ Yeni çalışan ekleme (modal form)
- ✅ Çalışan düzenleme (PUT request with field validation)
- ✅ Çalışan silme (DELETE with confirmation)
- ✅ Vardiyalı işaret (isShiftWorker toggle)
- ✅ İstatistikler widget (Toplam, Aktif, İzinli, Pasif)

### Tab 2: Vardiya Planı
- ✅ Günlük vardiya görünümü (Sabah, Öğle, Akşam periode)
- ✅ Otomatik plan oluştur (tarih aralığı seçerek)
- ✅ Preset seçme ve uygulama
- ✅ Manuel vardiya ekleme (employee, tarih, saat)
- ✅ Çakışma kontrolü (overlap detection)
- ✅ Vardiya silme

### Tab 3: İzinler
- ✅ İzin talebileri listesi (ad, türü, tarihler, gün sayısı, status)
- ✅ Yeni izin talebi (modal form, employee dropdown)
- ✅ Onaylama/Reddetme (auto employee status sync)
- ✅ İptal etme (İptal → CANCELLED status)
- ✅ Status görünümü (Beklemede, Onaylandı, Reddedildi, İptal)

### UI Components
- Responsive table layouts
- Modal dialogs for CRUD operations
- Date range pickers
- Dropdown selects
- Status badges (color-coded)
- Loading indicators
- Error alerts

---

## 🔐 Error Handling

### Implemented Safeguards
✅ NaN validation on all numeric parameters (ID parsing)
✅ Duplicate email detection (UNIQUE constraint)
✅ Shift overlap detection
✅ Leave status auto-sync with employee status
✅ Comprehensive try-catch with error logging
✅ Meaningful error messages returned to frontend
✅ HTTP status codes (400, 404, 409, 500)

### Recent Improvements
- Added `isNaN()` checks on all `parseInt()` calls
- Added `error?.message` fallback in error responses
- Improved error logging with full error context
- Hydration warning suppressed with `suppressHydrationWarning`
- Stats API response structure normalized

---

## 🚀 Nasıl Kullanılır

### Backend Setup
```bash
# DB automatically initializes on first API call
# Default presets inserted: Sabah, Öğle, Akşam, Gece, Tam Gün
```

### Örnek Workflow

**1. Çalışan Ekleme**
```javascript
const res = await fetch('/api/personnel/employees', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    firstName: 'Ahmet',
    lastName: 'Yılmaz',
    email: 'ahmet@company.com',
    department: 'IT',
    position: 'Engineer',
    salary: 50000,
    startDate: '2024-01-01',
    workType: 'Tam Zamanlı',
    isShiftWorker: 1
  })
});
```

**2. Vardiya Otomatik Planı**
```javascript
const res = await fetch('/api/personnel/shifts/auto', {
  method: 'POST',
  body: JSON.stringify({
    presetId: 1,
    startDate: '2024-02-01',
    endDate: '2024-02-28',
    onlyShiftWorkers: true
  })
});
```

**3. İzin Onaylama**
```javascript
const res = await fetch('/api/personnel/leaves', {
  method: 'PUT',
  body: JSON.stringify({
    id: 5,
    status: 'APPROVED',
    approvedBy: 'Manager Name'
  })
});
// Auto: Employee status → ON_LEAVE
```

---

## 📋 Tamamlanan Özellikler

- ✅ Complete CRUD for employees, shifts, leaves, presets
- ✅ Auto status synchronization (leave ↔ employee status)
- ✅ Shift overlap detection
- ✅ Automatic shift scheduling (auto-plan)
- ✅ Shift worker classification
- ✅ Three-tab UI with comprehensive modals
- ✅ Employee filtering and search
- ✅ Real-time stats widget
- ✅ Responsive design
- ✅ NaN validation on all APIs
- ✅ Comprehensive error handling
- ✅ Hydration warning suppression
- ✅ Git commits tracking changes

---

## 🐛 Known Issues & Solutions

| Issue | Solution |
|-------|----------|
| Hydration mismatch | Added `suppressHydrationWarning` to `<html>` tag |
| NaN on parseInt() | Added isNaN() checks before using parsed values |
| Stats response structure | Normalized to { success, data } format |
| API 500 errors | Improved error logging and try-catch |
| Overlap detection | Implemented in shifts.ts |

---

## 📈 Performance Optimizations

- SQLite WAL mode enabled
- Indexed queries on: email, status, department, employeeId, dates
- Single DB connection (singleton pattern)
- Efficient LEFT JOINs in getAll() queries
- Batch auto-plan operations

---

## 🔄 Testing

To test all endpoints, use the included `test-apis.ps1` script:
```powershell
powershell -ExecutionPolicy Bypass -File test-apis.ps1
```

This verifies:
- GET /employees
- GET /stats
- GET /shift-presets
- GET /leaves
- GET /shifts

---

## 📝 Version & Metadata

- **Framework**: Next.js 16.0.3 (Turbopack)
- **Database**: SQLite 3 with better-sqlite3
- **Language**: TypeScript
- **Status**: ✅ Production Ready
- **Last Update**: $(date)

---

## 🎯 Next Steps / Future Enhancements

- [ ] Role-based access control (Manager, HR, Employee)
- [ ] Email notifications for leave approvals
- [ ] Shift swap requests
- [ ] Monthly/yearly reports
- [ ] Vacation balance tracking
- [ ] Time tracking integration
- [ ] Mobile responsive improvements
- [ ] Bulk import/export (CSV)
- [ ] Audit log for all changes

---

**Sistem tamamen işlevsel ve üretime hazırdır!**
