# 🚀 Heptalink ERP - Kurulum ve Başlatma Rehberi

## 📋 Sistem Gereksinimleri

- **Python 3.9+** (Flask çalıştırmak için)
- **Node.js 18+** (Next.js çalıştırmak için)
- **npm** veya **yarn**

---

## ⚙️ 1. Adım - Python Backend Kurulumu

### 1.1. Backend Dizinine Git
```bash
cd c:\Users\samet\Desktop\heptalink-erp\backend
```

### 1.2. Python Virtual Environment Oluştur (Opsiyonel ama önerilir)
```bash
python -m venv venv
.\venv\Scripts\Activate.ps1
```

### 1.3. Bağımlılıkları Yükle
```bash
pip install -r requirements.txt
```

### 1.4. Flask Sunucusunu Başlat
```bash
python app.py
```

**Beklenen Çıktı:**
```
 * Serving Flask app 'app'
 * Debug mode: off
 * Running on http://0.0.0.0:5000
```

✅ Backend artık çalışıyor! (`http://localhost:5000`)

---

## ⚙️ 2. Adım - Next.js Frontend Kurulumu

### 2.1. Frontend Dizinine Git (Yeni Terminal)
```bash
cd c:\Users\samet\Desktop\heptalink-erp
```

### 2.2. Bağımlılıkları Yükle (İlk defa)
```bash
npm install
```

### 2.3. Dev Server'ı Başlat
```bash
npm run dev
```

**Beklenen Çıktı:**
```
  ▲ Next.js 16.0.3
  - Local:        http://localhost:3000
  - Environments: .env.local
```

✅ Frontend artık çalışıyor! (`http://localhost:3000`)

---

## 🧪 3. Adım - Sistem Testleri

### Test 1: Backend Health Check
```bash
curl http://localhost:5000/health
```

**Beklenen Yanıt:**
```json
{"status": "ok", "service": "heptalink-central-backend"}
```

### Test 2: API Health Check
```bash
curl http://localhost:5000/api/health
```

**Beklenen Yanıt:**
```json
{
  "success": true,
  "data": {
    "timestamp": "2024-12-14T10:30:00.123456",
    "database": {"status": "connected", "type": "SQLite (Core)"},
    "modules": {"total": 9, "active": 0, "inactive": 9, ...},
    ...
  }
}
```

### Test 3: Modülleri Listele
```bash
curl http://localhost:5000/api/system/modules
```

**Beklenen Yanıt:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "personnel",
      "displayName": "Personel Yönetimi",
      "status": "INACTIVE",
      ...
    },
    ...
  ],
  "count": 9
}
```

### Test 4: Sistem Ayarlarını Getir
```bash
curl http://localhost:5000/api/system/settings
```

---

## 📁 Dosya Yapısı

```
heptalink-erp/
├── backend/
│   ├── app.py                    ← Flask uygulaması (başlangıç)
│   ├── requirements.txt          ← Python bağımlılıkları
│   ├── venv/                     ← Virtual environment (opsiyonel)
│   └── core/
│       ├── __init__.py           ← Modül exports
│       ├── database.py           ← SQLite + 6 tablo
│       ├── module_manager.py     ← Yönetim servisi (20+ metod)
│       ├── module_integration.py ← Client kütüphanesi
│       ├── system_init.py        ← Başlatma yardımcıları
│       └── routes.py             ← Flask endpoints
│
├── src/app/
│   ├── globals.css
│   ├── layout.tsx
│   ├── page.tsx
│   ├── personnel/                ← Personel Modülü
│   ├── inventory/                ← Stok Modülü
│   ├── accounting/               ← Muhasebe Modülü
│   ├── crm/
│   ├── procurement/
│   ├── projects/
│   ├── quality/
│   ├── maintenance/
│   └── sales/
│
├── public/
├── node_modules/
├── .env.local
├── package.json
├── tsconfig.json
├── next.config.ts
│
├── README.md
├── CENTRAL_SYSTEM.md             ← Merkezi sistem dokümantasyonu
├── PYTHON_CENTRAL_SYSTEM.md      ← Python kurulum rehberi
└── PERSONNEL_DOCS.md             ← Personel modülü doküman (eski)
```

---

## 🔑 Ortam Değişkenleri

### Backend (`.env` - opsiyonel)
```env
FLASK_PORT=5000
FLASK_DEBUG=False
PYTHONUNBUFFERED=1
```

### Frontend (`.env.local` - zaten var)
```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

---

## 🐛 Sık Karşılaşılan Sorunlar

### Problem 1: "Flask not found"
```bash
# Çözüm: Virtual environment etkinleştir
.\venv\Scripts\Activate.ps1

# Sonra tekrar kur
pip install -r backend/requirements.txt
```

### Problem 2: "Port already in use 5000"
```bash
# Başka bir port kullan
set FLASK_PORT=5001
python app.py
```

### Problem 3: "CORS error - localhost:3000 not allowed"
✅ Zaten çözüldü! Flask'da CORS etkinleştirildi (`localhost:3000` ve `localhost:3001` izni var)

### Problem 4: "Database lock error"
```bash
# SQLite WAL dosyasını temizle
rm backend/db/core.db*

# Sunucuyu yeniden başlat
python app.py
```

### Problem 5: "Python not found"
```bash
# Python'un doğru kurulduğunu kontrol et
python --version

# Varsa, PATH'a ekle (Windows)
# veya conda/pyenv kullan
```

---

## 📊 Sistem Komponentleri

### Backend Mimarisi
```
┌─────────────────────────────────────┐
│      Flask Application (5000)       │
│                                     │
│  Routes:                           │
│  ├─ GET|PUT    /modules            │
│  ├─ GET|PUT    /settings           │
│  ├─ GET|POST|PUT /events           │
│  ├─ GET|POST   /relationships      │
│  ├─ GET|POST   /cross-refs         │
│  └─ GET        /health             │
└──────────┬──────────────────────────┘
           │
      Module Manager
      (20+ methods)
           │
    ┌──────┴───────┐
    │              │
    ▼              ▼
Events         Modules
Registry       Registry
```

### Frontend Mimarisi
```
┌──────────────────────────────┐
│  Next.js App (localhost:3000)│
│                              │
│  pages/                      │
│  ├─ /                        │
│  ├─ /personnel              │
│  ├─ /inventory              │
│  ├─ /accounting             │
│  ├─ /crm                    │
│  └─ ...                     │
│                              │
│  components/                 │
│  ├─ DashboardLayout         │
│  ├─ EmptyModule             │
│  └─ ...                     │
└──────────┬──────────────────┘
           │
         Fetch
           │
           ▼
    Flask Backend
    (localhost:5000)
```

---

## 🎯 Modül Entegrasyon Adımları

### 1. Personnel Modülünü Python'a Uyarla

**Backend dizininde `modules/personnel/` oluştur:**
```
backend/
└── modules/
    └── personnel/
        ├── __init__.py           ← Başlatma
        ├── database.py           ← Personel DB
        ├── routes.py             ← API endpoints
        ├── services.py           ← İşletme mantığı
        └── db/
            └── personnel.db      ← SQLite veritabanı
```

### 2. Personnel Routes Örneği
```python
# backend/modules/personnel/routes.py
from flask import Blueprint, request, jsonify
from backend.core import ModuleIntegration

personnel_bp = Blueprint('personnel', __name__, url_prefix='/api/personnel')
integration = ModuleIntegration(1, 'personnel')

@personnel_bp.route('/employees', methods=['POST'])
def create_employee():
    data = request.get_json()
    # Employee oluştur
    employee = {...}
    
    # Olay yayımla
    await integration.publish_event('employee_created', {
        'employeeId': employee['id'],
        'name': employee['name'],
    })
    
    return {'success': True, 'data': employee}, 201
```

### 3. Main Flask App'a Blueprint Ekle
```python
# backend/app.py
from backend.modules.personnel import personnel_bp

app.register_blueprint(personnel_bp)
```

---

## 🔄 Geliştirme Döngüsü

```bash
# Terminal 1: Backend
cd backend
python app.py

# Terminal 2: Frontend
npm run dev

# Terminal 3: Testing (opsiyonel)
curl http://localhost:5000/api/system/modules
```

---

## 📦 Production Deployment

### Backend
```bash
# Python production server (gunicorn)
pip install gunicorn
gunicorn -w 4 -b 0.0.0.0:5000 backend.app:app
```

### Frontend
```bash
# Next.js production build
npm run build
npm run start
```

---

## 📞 Destek Komutları

### Veritabanını Sıfırla
```bash
# backend/db/core.db dosyasını sil
rm backend/db/core.db*

# Sunucuyu yeniden başlat
python app.py
```

### Logs Kontrol Et
```bash
# Flask loglama STDOUT'da görülür
# Terminalde otomatik olarak gözükür
```

### Database Kontrol
```bash
# SQLite CLI açmak için
sqlite3 backend/db/core.db

# İçinde
sqlite> .tables
sqlite> SELECT * FROM modules;
sqlite> .quit
```

---

## ✅ Kurulum Checklist

- [ ] Python 3.9+ kurulu
- [ ] Node.js 18+ kurulu
- [ ] Backend dizinine gittim
- [ ] Virtual environment oluşturdum
- [ ] `pip install -r requirements.txt`
- [ ] `python app.py` başlattım
- [ ] Health check başarılı (`curl http://localhost:5000/health`)
- [ ] Frontend npm install yaptım
- [ ] `npm run dev` başlattım
- [ ] Frontend açıldı (`http://localhost:3000`)
- [ ] API endpoints test ettim

---

## 🎉 Kurulum Tamamlandı!

✅ Python merkezi backend çalışıyor  
✅ Flask REST API hazır  
✅ SQLite veritabanı hazır  
✅ 9 modül registry'de  
✅ Event pub/sub sistemi aktif  
✅ Next.js frontend hazır  

**Şimdi personnel modülünü ve diğer modülleri Python'a uyarlamaya başlayabilirsin!**
