# 🏗️ Heptalink ERP - Merkezi Sistem & Modüller

## Sistem Mimarisi

```
┌─────────────────────────────────────────────────────────────┐
│                    Heptalink ERP                            │
│                  (Next.js App Router)                       │
└─────────────────────────────────────────────────────────────┘
                           ▲
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
   ┌────▼────┐        ┌────▼────┐      ┌────▼────┐
   │Personnel │        │Inventory│      │Accounting
   │ Module   │        │ Module   │      │ Module
   │  Local   │        │  Local   │      │  Local
   │   DB     │        │   DB     │      │   DB
   └────┬────┘        └────┬────┘      └────┬────┘
        │                  │                 │
        └──────────────────┼─────────────────┘
                           │
        ┌──────────────────▼──────────────────┐
        │     MERKEZI SISTEM (Central)        │
        │    API Routes (/api/system)         │
        │    - Modules Registry               │
        │    - Settings Management            │
        │    - Event System                   │
        │    - Relationships                  │
        │    - Cross-Module References        │
        │    - Health Check                   │
        └──────────────────┬──────────────────┘
                           │
        ┌──────────────────▼──────────────────┐
        │      Core Database (SQLite)         │
        │     (src/app/backend/db/core.db)    │
        │  - modules                          │
        │  - module_relationships             │
        │  - module_events                    │
        │  - system_settings                  │
        │  - cross_module_refs                │
        │  - global_users                     │
        └─────────────────────────────────────┘
```

---

## 📦 Merkezi Veritabanı Şeması

### 1. `modules` Tablosu
Her modülün kayıtlı olduğu table.

```sql
CREATE TABLE modules (
  id INTEGER PRIMARY KEY,
  name TEXT UNIQUE,              -- 'personnel', 'inventory', vb.
  displayName TEXT,              -- "Personel Yönetimi"
  description TEXT,              -- Modülün açıklaması
  version TEXT,                  -- "1.0.0"
  status TEXT,                   -- 'ACTIVE', 'INACTIVE', 'MAINTENANCE'
  path TEXT,                     -- '/app/personnel'
  hasBackend INTEGER,            -- 1 or 0
  databasePath TEXT,             -- Kendi veritabanı dosya yolu
  icon TEXT,                     -- Icon adı (UI için)
  color TEXT                     -- Brand rengi
);
```

### 2. `module_relationships` Tablosu
Modüller arası bağımlılıklar.

```sql
CREATE TABLE module_relationships (
  id INTEGER PRIMARY KEY,
  sourceModuleId INTEGER,        -- Kaynak modül
  targetModuleId INTEGER,        -- Hedef modül
  type TEXT,                     -- 'depends_on', 'provides', 'consumes', 'triggers'
  metadata TEXT                  -- Ek bilgiler (JSON)
);
```

Örnekler:
- Personnel → Accounting (CRM hesaplara çalışan bilgisi gönderir)
- Procurement → Inventory (Stok güncellemesi)
- Sales → CRM (Siparişler müşteri bilgileriyle bağlanır)

### 3. `module_events` Tablosu
Modüller arası iletişim için event log.

```sql
CREATE TABLE module_events (
  id INTEGER PRIMARY KEY,
  sourceModuleId INTEGER,        -- Olayı yayımlayan modül
  eventType TEXT,                -- 'employee_created', 'inventory_updated', vb.
  eventData TEXT,                -- JSON event detayları
  targetModuleId INTEGER,        -- Hedef modül (opsiyonel, broadcast için NULL)
  status TEXT,                   -- 'PENDING', 'PROCESSED'
  processedAt TEXT               -- İşlenme zamanı
);
```

Örnekler:
```typescript
// Personnel → System: Yeni çalışan oluşturuldu
{
  sourceModuleId: 1,              // personnel
  eventType: "employee_created",
  eventData: {
    employeeId: 123,
    firstName: "Ahmet",
    department: "IT"
  }
}

// Leave → Personnel: İzin onaylandı (auto-sync)
{
  sourceModuleId: 1,              // personnel
  eventType: "leave_approved",
  eventData: {
    leaveId: 45,
    employeeId: 123,
    status: "ON_LEAVE"
  }
}
```

### 4. `cross_module_refs` Tablosu
Farklı modüllerden nesneler arası referanslar.

```sql
CREATE TABLE cross_module_refs (
  id INTEGER PRIMARY KEY,
  sourceModuleName TEXT,         -- 'personnel'
  targetModuleName TEXT,         -- 'accounting'
  sourceId TEXT,                 -- İlgili nesneler ID'leri
  targetId TEXT,
  refType TEXT,                  -- 'assigned_to', 'belongs_to', 'related_to'
  metadata TEXT                  -- Ek bilgiler
);
```

Örnekler:
```typescript
// Çalışan → Muhasebe (Maaş gideri)
{
  sourceModule: 'personnel',
  targetModule: 'accounting',
  sourceId: '123',               // employee.id
  targetId: '456',               // expense.id
  refType: 'assigned_to'
}

// Proje → Personel (Görev atama)
{
  sourceModule: 'projects',
  targetModule: 'personnel',
  sourceId: 'proj-001',
  targetId: '123',
  refType: 'assigned_to'
}
```

### 5. `system_settings` Tablosu
Global sistem ayarları.

```sql
CREATE TABLE system_settings (
  id INTEGER PRIMARY KEY,
  key TEXT UNIQUE,               -- 'company_name', 'timezone', vb.
  value TEXT,
  type TEXT,                     -- 'string', 'number', 'boolean', 'json'
  description TEXT
);
```

---

## 🔌 Merkezi API Endpoints

### 1. Modüller (`/api/system/modules`)

#### GET - Tüm modülleri listele
```bash
curl http://localhost:3000/api/system/modules?activeOnly=true
```

Response:
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "personnel",
      "displayName": "Personel Yönetimi",
      "status": "ACTIVE",
      "version": "1.0.0"
    }
  ],
  "count": 9
}
```

#### PUT - Modül durumunu güncelle
```bash
curl -X PUT http://localhost:3000/api/system/modules \
  -H "Content-Type: application/json" \
  -d '{
    "moduleId": 1,
    "status": "MAINTENANCE"
  }'
```

---

### 2. Ayarlar (`/api/system/settings`)

#### GET - Tüm ayarları getir
```bash
curl http://localhost:3000/api/system/settings
```

#### GET - Spesifik ayar
```bash
curl http://localhost:3000/api/system/settings?key=company_name
```

#### PUT - Ayar güncelle
```bash
curl -X PUT http://localhost:3000/api/system/settings \
  -H "Content-Type: application/json" \
  -d '{
    "key": "company_name",
    "value": "Heptalink A.Ş."
  }'
```

---

### 3. Olaylar (`/api/system/events`)

#### GET - Modül için bekleyen olaylar
```bash
curl http://localhost:3000/api/system/events?moduleId=1
```

#### POST - Olay yayımla
```bash
curl -X POST http://localhost:3000/api/system/events \
  -H "Content-Type: application/json" \
  -d '{
    "sourceModuleId": 1,
    "eventType": "employee_created",
    "eventData": {
      "employeeId": 123,
      "name": "Ahmet"
    }
  }'
```

#### PUT - Olayı işlenmiş olarak işaretle
```bash
curl -X PUT http://localhost:3000/api/system/events \
  -H "Content-Type: application/json" \
  -d '{
    "eventId": 5
  }'
```

---

### 4. İlişkiler (`/api/system/relationships`)

#### GET - Modül bağımlılıklarını getir
```bash
curl http://localhost:3000/api/system/relationships?moduleId=1&direction=source
```

#### POST - İlişki oluştur
```bash
curl -X POST http://localhost:3000/api/system/relationships \
  -H "Content-Type: application/json" \
  -d '{
    "sourceModuleId": 1,
    "targetModuleId": 3,
    "type": "depends_on"
  }'
```

---

### 5. Modüller Arası Referanslar (`/api/system/cross-refs`)

#### GET - Referansları getir
```bash
curl http://localhost:3000/api/system/cross-refs?sourceModule=personnel&sourceId=123
```

#### POST - Referans oluştur
```bash
curl -X POST http://localhost:3000/api/system/cross-refs \
  -H "Content-Type: application/json" \
  -d '{
    "sourceModule": "personnel",
    "targetModule": "accounting",
    "sourceId": "123",
    "targetId": "456",
    "refType": "assigned_to"
  }'
```

---

### 6. Sistem Sağlığı (`/api/system/health`)

#### GET - Sistem durumu
```bash
curl http://localhost:3000/api/system/health
```

Response:
```json
{
  "success": true,
  "data": {
    "timestamp": "2024-12-14T10:30:00Z",
    "database": {
      "status": "connected",
      "type": "SQLite (Core)"
    },
    "modules": {
      "total": 9,
      "active": 8,
      "inactive": 1,
      "list": [...]
    },
    "system": {
      "companyName": "Heptalink",
      "timezone": "Europe/Istanbul",
      "currency": "TRY"
    }
  }
}
```

---

## 📚 ModuleIntegration Sınıfı Kullanımı

Her modül, merkezi sistemle iletişim kurmak için `ModuleIntegration` sınıfını kullanabilir.

### Örnek: Personnel Modülü

```typescript
import { ModuleIntegration } from '@/app/backend/lib/ModuleIntegration';

// ModuleIntegration örneği oluştur
const integration = new ModuleIntegration(1, 'personnel');

// Olay yayımla: Yeni çalışan oluşturuldu
await integration.publishEvent('employee_created', {
  employeeId: 123,
  firstName: 'Ahmet',
  department: 'IT',
  salary: 50000
});

// Bekleyen olayları kontrol et
const events = await integration.getPendingEvents();
console.log(`Bekleyen olaylar: ${events.count}`);

// Olayı işle
for (const event of events.data) {
  // Olayı işle...
  await integration.markEventProcessed(event.id);
}

// Başka modüle referans oluştur
await integration.createReference(
  'accounting',           // target module
  '123',                  // source ID (employee)
  '456',                  // target ID (expense)
  'salary_expense'        // reference type
);

// Sistem ayarlarını oku
const companyName = await integration.getSetting('company_name');
const allSettings = await integration.getAllSettings();

// Modül sağlığını kontrol et
const health = await integration.getSystemHealth();
```

### Event Listener Pattern

Bir modülün olayları işlemesi:

```typescript
// Her 30 saniyede bir bekleyen olayları kontrol et
setInterval(async () => {
  const response = await integration.getPendingEvents();
  
  for (const event of response.data) {
    try {
      switch (event.eventType) {
        case 'employee_created':
          await handleEmployeeCreated(event.eventData);
          break;
        case 'leave_approved':
          await handleLeaveApproved(event.eventData);
          break;
      }
      
      // Olayı işlenmiş olarak işaretle
      await integration.markEventProcessed(event.id);
    } catch (error) {
      console.error('Failed to process event:', error);
    }
  }
}, 30000);
```

---

## 🔗 Modüller Arası İletişim Senaryoları

### Senaryo 1: Çalışan Oluşturulduğunda Muhasebe Bilgilendir

```
Personnel Module
  ├─ POST /api/personnel/employees
  │  ├─ Create employee
  │  └─ Publish event: "employee_created"
  │
System
  ├─ Event logged in module_events
  └─ Status: PENDING
  
Accounting Module
  ├─ Poll /api/system/events?moduleId=3
  ├─ Receive "employee_created" event
  ├─ Create salary expense record
  └─ Mark event as PROCESSED
```

### Senaryo 2: İzin Onaylandığında Çalışan Durumu Güncelle

```
Personnel Module (Leave Tab)
  ├─ PUT /api/personnel/leaves
  │  ├─ Update leave status to APPROVED
  │  ├─ Auto-sync: Update employee status to ON_LEAVE
  │  └─ Publish event: "leave_approved"
  │
System
  ├─ Event logged
  └─ Other modules notified

HR Reports Module
  ├─ Listen to "leave_approved" events
  ├─ Update employee availability
  └─ Recalculate shift planning
```

### Senaryo 3: Proje'ye Çalışan Atama

```
Projects Module
  ├─ POST /api/projects/assignments
  │  ├─ Create project assignment
  │  ├─ Call: createCrossModuleRef('projects', 'personnel', projectId, employeeId)
  │  └─ Publish event: "employee_assigned_to_project"
  │
Personnel Module
  ├─ Receive notification
  ├─ Update employee's project assignments
  └─ Recalculate workload
```

### Senaryo 4: Satın Alma → Stok Güncelleme

```
Procurement Module
  ├─ POST /api/procurement/orders
  │  ├─ Create purchase order
  │  └─ Publish event: "purchase_order_created"
  │
Inventory Module
  ├─ Receive event
  ├─ Create inventory reservation
  └─ Publish event: "inventory_reserved"
  
Accounting Module
  ├─ Receive events from both
  ├─ Create accounts payable
  └─ Track asset addition
```

---

## 🚀 Modül Geliştirme Rehberi

### Adım 1: Modülü Merkezi Sisteme Kaydet

```typescript
// src/app/moduleName/backend/connection.ts

import { registerModule, createModuleRelationship } from '@/app/backend/lib/systemInit';

export async function initializeModuleWithSystem() {
  await registerModule({
    name: 'moduleName',
    displayName: 'Modül Görünen Adı',
    description: 'Modül açıklaması',
    version: '1.0.0',
    databasePath: 'src/app/moduleName/backend/db/moduleName.db'
  });

  // Bağımlılıklar varsa:
  await createModuleRelationship('moduleName', 'personnel', 'depends_on');
}

// getModuleDB() çağrısından önce bu fonksiyonu çağır
initializeModuleWithSystem().catch(console.error);
```

### Adım 2: ModuleIntegration Kullan

```typescript
import { ModuleIntegration } from '@/app/backend/lib/ModuleIntegration';

const integration = new ModuleIntegration(moduleId, 'moduleName');

// Event yayımla
await integration.publishEvent('something_happened', { data });

// Olayları dinle
const events = await integration.getPendingEvents();
```

### Adım 3: Cross-Module Referanslar

```typescript
// Başka modüldeki nesneye referans oluştur
await integration.createReference(
  'otherModule',
  'thisObjectId',
  'otherObjectId',
  'relationship_type'
);
```

---

## ✅ Checklist: Merkezi Sistem Uygulaması

- [ ] Core database oluşturuldu (`src/app/backend/db/core.db.ts`)
- [ ] Module Manager servisi yazıldı (`src/app/backend/services/moduleManager.ts`)
- [ ] API endpoints oluşturuldu (`/api/system/*`)
- [ ] ModuleIntegration sınıfı yazıldı
- [ ] System init utilities oluşturuldu
- [ ] Personnel modülü registre edildi
- [ ] Inventory modülü registre edildi
- [ ] Accounting modülü registre edildi
- [ ] Event listener patterns teste edildi
- [ ] Cross-module references teste edildi

---

## 📊 Veri Akış Diyagramı

```
┌─────────────────┐
│ Personnel UI    │
│ (Create Leave)  │
└────────┬────────┘
         │
         ▼
┌─────────────────────────────────────────┐
│ Personnel Backend                       │
│ ├─ Update leave status to APPROVED      │
│ ├─ Auto-sync: employee status to ON_LEAVE│
│ ├─ Publish event: leave_approved       │
│ └─ Return 200 OK                        │
└────────┬────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────┐
│ Core System                             │
│ ├─ Log event in module_events          │
│ ├─ Set status to PENDING               │
│ └─ Broadcast to other modules          │
└────────┬────────────────────────────────┘
         │
    ┌────┴─────────────────────┐
    │                          │
    ▼                          ▼
┌─────────────────┐   ┌──────────────────┐
│ HR Module       │   │ Scheduling Svc   │
│ (Future)        │   │ (Future)         │
├─ Poll events   │   ├─ Poll events    │
├─ Update stats  │   ├─ Recalc shifts  │
└─────────────────┘   └──────────────────┘
```

---

## 🎯 Sonraki Adımlar

1. **Diğer modülleri kaydet**: Inventory, Accounting, CRM, vb.
2. **Event listeners yapılandır**: Her modül kendi olaylarını dinler
3. **API Gateway ekle**: Rate limiting, authentication için
4. **Webhook sistemi**: Harici sistemlerle entegrasyon
5. **Message Queue**: Async event processing (Redis/RabbitMQ)
6. **Audit logs**: Tüm sistem olaylarını kaydets
7. **Dashboard**: Merkezi monitoring ve analytics

---

**Tüm modüller artık birbirleriyle iletişim kurabiliyor ve merkezi sistem tarafından yönetiliyor! 🎉**
