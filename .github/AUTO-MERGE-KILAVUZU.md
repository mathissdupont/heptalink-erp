# 🤖 Otomatik Merge Sistemi Kullanım Kılavuzu

Bu kılavuz, Heptalink ERP projesinde farklı branch'lerdeki çalışmaların otomatik olarak main branch'e nasıl merge edileceğini adım adım anlatır.

---

## 📋 İçindekiler

1. [Sistem Nasıl Çalışır?](#sistem-nasıl-çalışır)
2. [Adım Adım Kullanım](#adım-adım-kullanım)
3. [Workflow Dosyaları Açıklaması](#workflow-dosyaları-açıklaması)
4. [Örnek Senaryo](#örnek-senaryo)
5. [Sık Sorulan Sorular](#sık-sorulan-sorular)

---

## 🔄 Sistem Nasıl Çalışır?

```
┌─────────────────────────────────────────────────────────────────────┐
│                        AKIŞ DİYAGRAMI                               │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│   1. Developer feature branch'te çalışır                           │
│                    ↓                                                │
│   2. Kodu push eder: git push origin feature/my-feature            │
│                    ↓                                                │
│   3. GitHub'da Pull Request (PR) açar                              │
│                    ↓                                                │
│   4. PR'a "auto-merge" label'ı ekler                               │
│                    ↓                                                │
│   ┌─────────────────────────────────────────┐                      │
│   │     CI WORKFLOW OTOMATIK ÇALIŞIR        │                      │
│   │  ┌─────────────────────────────────┐    │                      │
│   │  │ ✅ ESLint kontrolü              │    │                      │
│   │  │ ✅ TypeScript kontrolü          │    │                      │
│   │  │ ✅ Build kontrolü               │    │                      │
│   │  │ ✅ Commit mesaj formatı         │    │                      │
│   │  │ ✅ Merge conflict kontrolü      │    │                      │
│   │  └─────────────────────────────────┘    │                      │
│   └─────────────────────────────────────────┘                      │
│                    ↓                                                │
│   5. Tüm kontroller geçerse → AUTO-MERGE! 🎉                       │
│                    ↓                                                │
│   6. Feature branch otomatik silinir                               │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 📝 Adım Adım Kullanım

### Adım 1: Feature Branch Oluştur

```bash
# Main branch'i güncelleyin
git checkout main
git pull origin main

# Yeni feature branch oluşturun
git checkout -b feature/yeni-ozellik
```

### Adım 2: Kodunuzu Yazın ve Commit Edin

```bash
# Değişiklikleri yapın...

# Stage'e ekleyin
git add .

# Commit edin (Conventional Commits formatında!)
git commit -m "feat(module): yeni özellik eklendi"
```

**⚠️ ÖNEMLİ: Commit Mesajı Formatı**

```
<tip>(<kapsam>): <açıklama>

Örnekler:
✅ feat(personnel): vardiya yönetimi eklendi
✅ fix(inventory): stok hesaplama hatası düzeltildi
✅ docs: README güncellendi
✅ style(ui): buton renkleri değiştirildi

❌ güncelleme yaptım
❌ bug fix
❌ asdasd
```

### Adım 3: Değişiklikleri Push Edin

```bash
git push origin feature/yeni-ozellik
```

### Adım 4: Pull Request Açın

**Yöntem 1: GitHub Web Arayüzü**
1. GitHub repo sayfasına gidin
2. "Compare & pull request" butonuna tıklayın
3. PR başlığı ve açıklaması yazın
4. "Create pull request" tıklayın

**Yöntem 2: GitHub CLI**
```bash
gh pr create --title "feat: yeni özellik" --body "Açıklama..."
```

### Adım 5: Auto-Merge Label'ı Ekleyin

**Yöntem 1: GitHub Web Arayüzü**
1. PR sayfasının sağ panelinde "Labels" bölümüne tıklayın
2. "auto-merge" veya "automerge" seçin

**Yöntem 2: GitHub CLI**
```bash
gh pr edit <PR-NUMARASI> --add-label "auto-merge"
```

### Adım 6: Bekleyin ve İzleyin 🍿

1. CI kontrolleri otomatik çalışır (yaklaşık 2-5 dakika)
2. Tüm kontroller geçerse PR otomatik merge edilir
3. Feature branch otomatik silinir

**Actions sekmesinden kontrolleri izleyebilirsiniz:**
```
https://github.com/mathissdupont/heptalink-erp/actions
```

---

## 📁 Workflow Dosyaları Açıklaması

### 1. `.github/workflows/ci.yml` - CI Pipeline

Bu dosya her PR'da otomatik çalışır ve şunları kontrol eder:

| Kontrol | Açıklama | Başarısız Olursa |
|---------|----------|------------------|
| ESLint | Kod kalitesi ve stil kontrolü | Merge engellenir |
| Build | Projenin derlenebilirliği | Merge engellenir |
| TypeScript | Tip hataları kontrolü | Merge engellenir |

```yaml
# ci.yml özeti
name: CI
on:
  pull_request:
    branches: [main, develop]

jobs:
  lint-and-build:
    steps:
      - npm ci              # Bağımlılıkları yükle
      - npm run lint        # ESLint çalıştır
      - npm run build       # Build et
      
  typecheck:
    steps:
      - npx tsc --noEmit    # TypeScript kontrolü
```

### 2. `.github/workflows/auto-merge.yml` - Otomatik Merge

Bu dosya, label'lı PR'ları otomatik merge eder:

```yaml
# auto-merge.yml özeti
name: Auto-Merge

# Ne zaman çalışır?
on:
  pull_request:
    types: [labeled, synchronize, opened, ...]
  check_suite:
    types: [completed]

# Ayarlar
env:
  MERGE_METHOD: squash          # Tüm commitler tek commit olur
  MERGE_LABELS: "auto-merge"    # Bu label varsa merge et
  MERGE_DELETE_BRANCH: true     # Merge sonrası branch'i sil
```

### 3. `.github/workflows/branch-protection.yml` - Doğrulama

Bu dosya PR'ların kalitesini kontrol eder:

```yaml
# branch-protection.yml özeti
name: Branch Protection Check

# Kontroller:
# 1. Commit mesajları Conventional Commits formatında mı?
# 2. Merge conflict var mı?
```

---

## 🎬 Örnek Senaryo

**Senaryo:** Ahmet, personel modülüne yeni bir özellik eklemek istiyor.

### Terminal Komutları:

```bash
# 1. Main'i güncelle
ahmet@pc:~/heptalink-erp$ git checkout main
ahmet@pc:~/heptalink-erp$ git pull origin main

# 2. Feature branch oluştur
ahmet@pc:~/heptalink-erp$ git checkout -b feature/personnel-export
Switched to a new branch 'feature/personnel-export'

# 3. Kod yaz... (src/app/personnel/page.tsx düzenle)

# 4. Commit et
ahmet@pc:~/heptalink-erp$ git add .
ahmet@pc:~/heptalink-erp$ git commit -m "feat(personnel): Excel export özelliği eklendi"
[feature/personnel-export abc1234] feat(personnel): Excel export özelliği eklendi
 1 file changed, 50 insertions(+)

# 5. Push et
ahmet@pc:~/heptalink-erp$ git push origin feature/personnel-export
...
remote: Create a pull request for 'feature/personnel-export' on GitHub by visiting:
remote:   https://github.com/mathissdupont/heptalink-erp/pull/new/feature/personnel-export

# 6. PR oluştur ve label ekle
ahmet@pc:~/heptalink-erp$ gh pr create --title "feat(personnel): Excel export" --body "Personel listesini Excel'e export etme özelliği"
ahmet@pc:~/heptalink-erp$ gh pr edit 42 --add-label "auto-merge"

# 7. Bekle... CI kontrolleri çalışıyor...
# 8. Tüm kontroller geçti → Otomatik merge! 🎉
```

### GitHub Actions Çıktısı:

```
✅ CI / Lint & Build (pull_request)        - 2m 15s
✅ CI / TypeScript Check (pull_request)    - 1m 30s  
✅ Branch Protection Check (pull_request)  - 0m 45s
✅ Auto-Merge (pull_request)              - Merged!

PR #42 başarıyla main branch'e merge edildi!
Branch 'feature/personnel-export' silindi.
```

---

## ❓ Sık Sorulan Sorular

### S: CI kontrolleri neden başarısız oldu?

**Olası sebepler:**

1. **ESLint hatası:**
   ```bash
   # Local'de kontrol et
   npm run lint
   # Hataları düzelt ve tekrar push et
   ```

2. **Build hatası:**
   ```bash
   # Local'de kontrol et
   npm run build
   # Hataları düzelt ve tekrar push et
   ```

3. **TypeScript hatası:**
   ```bash
   # Local'de kontrol et
   npx tsc --noEmit
   # Tip hatalarını düzelt ve tekrar push et
   ```

### S: Merge conflict çıktı, ne yapmalıyım?

```bash
# Feature branch'inizde:
git fetch origin
git rebase origin/main

# Conflict'leri çözün (VS Code ile kolay)
# Sonra:
git add .
git rebase --continue
git push --force origin feature/your-branch
```

### S: Label nasıl oluşturulur?

İlk kullanımda "auto-merge" label'ını oluşturmanız gerekebilir:

1. GitHub repo → Issues → Labels
2. "New label" butonuna tıklayın
3. Name: `auto-merge`
4. Color: Yeşil (#0E8A16 önerilir)
5. "Create label"

### S: PR'ı manuel merge edebilir miyim?

Evet! Auto-merge zorunlu değil. Label eklemezseniz PR manuel olarak merge edilebilir.

### S: Draft PR'lar otomatik merge olur mu?

Hayır. PR'ı "Ready for review" durumuna getirmeniz gerekir.

---

## 🛠️ Sorun Giderme

### Workflow Durumunu Kontrol Etme

```
GitHub Repo → Actions sekmesi → İlgili workflow'a tıklayın
```

### Yerel Kontroller

```bash
# Tüm kontrolleri local'de çalıştır
npm run lint && npm run build && npx tsc --noEmit

# Hepsi başarılı olmalı, yoksa CI'da da başarısız olur
```

### Log'ları İnceleme

1. GitHub Actions sayfasına gidin
2. Başarısız olan job'a tıklayın
3. Kırmızı X işaretli adıma tıklayın
4. Hata mesajını okuyun

---

## 📞 Yardım

Sorun yaşarsanız:
1. Bu kılavuzu tekrar okuyun
2. GIT-GUIDE.md dosyasına bakın
3. GitHub Actions log'larını inceleyin
4. Takım arkadaşlarınıza sorun

---

**Son Güncelleme:** 1 Aralık 2025  
**Versiyon:** 1.0.0
