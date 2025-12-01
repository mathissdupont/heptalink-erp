# 🔧 Git & GitHub Kullanım Kılavuzu

Heptalink ERP projesi için Git ve GitHub kullanım rehberi.

---

## 📋 İçindekiler

1. [İlk Kurulum](#ilk-kurulum)
2. [Temel Git Komutları](#temel-git-komutları)
3. [Branch Yönetimi](#branch-yönetimi)
4. [Commit Standartları](#commit-standartları)
5. [GitHub İş Akışı](#github-iş-akışı)
6. [Conflict Çözümleme](#conflict-çözümleme)
7. [Best Practices](#best-practices)
8. [Sık Karşılaşılan Sorunlar](#sık-karşılaşılan-sorunlar)
9. [Otomatik Merge Sistemi](#-otomatik-merge-sistemi-github-actions)

---

## İlk Kurulum

### 1. Git Yükleme

**Windows:**
```powershell
# Chocolatey ile
choco install git

# veya https://git-scm.com/download/win adresinden indir
```

**macOS:**
```bash
# Homebrew ile
brew install git
```

**Linux:**
```bash
sudo apt-get install git  # Ubuntu/Debian
sudo yum install git      # CentOS/RHEL
```

### 2. Git Konfigürasyonu

```bash
# Kullanıcı bilgileri
git config --global user.name "Adın Soyadın"
git config --global user.email "email@example.com"

# Varsayılan editör (opsiyonel)
git config --global core.editor "code --wait"

# Satır sonu ayarları
git config --global core.autocrlf true  # Windows
git config --global core.autocrlf input # Mac/Linux

# Konfigürasyonu kontrol et
git config --list
```

### 3. SSH Key Oluşturma (GitHub için)

```bash
# SSH key oluştur
ssh-keygen -t ed25519 -C "email@example.com"

# Dosya konumu: ~/.ssh/id_ed25519 (Enter ile varsayılan)
# Passphrase: Güvenlik için şifre belirle (opsiyonel)

# Public key'i kopyala
cat ~/.ssh/id_ed25519.pub

# Windows PowerShell için:
Get-Content ~\.ssh\id_ed25519.pub | clip
```

**GitHub'a SSH Key Ekleme:**
1. GitHub.com → Settings → SSH and GPG keys
2. "New SSH key" butonuna tıkla
3. Kopyaladığın key'i yapıştır
4. "Add SSH key" ile kaydet

```bash
# Bağlantıyı test et
ssh -T git@github.com
# Çıktı: "Hi username! You've successfully authenticated..."
```

---

## Temel Git Komutları

### Proje Başlatma

```bash
# Yeni repository oluştur
git init

# Mevcut repository'yi klonla
git clone https://github.com/mathissdupont/heptalink-erp.git

# SSH ile klonlama (önerilen)
git clone git@github.com:mathissdupont/heptalink-erp.git
```

### Durum Kontrolü

```bash
# Çalışma dizini durumunu göster
git status

# Kısa format
git status -s

# Değişiklikleri göster
git diff

# Staged değişiklikleri göster
git diff --staged
```

### Değişiklikleri Kaydetme

```bash
# Tüm değişiklikleri stage'e ekle
git add .

# Belirli dosyaları ekle
git add src/app/personnel/page.tsx
git add src/components/*.tsx

# Silinen dosyaları da ekle
git add -A

# Commit oluştur
git commit -m "feat: personel modülü eklendi"

# Detaylı commit mesajı
git commit -m "feat: personel yönetimi modülü" -m "- CRUD işlemleri eklendi
- Vardiya yönetimi eklendi
- İzin onay sistemi eklendi"

# Stage ve commit birlikte (yalnızca tracked dosyalar için)
git commit -am "fix: stok güncelleme hatası düzeltildi"
```

### Değişiklikleri Gönderme/Alma

```bash
# Değişiklikleri GitHub'a gönder
git push origin main

# İlk push (upstream ayarla)
git push -u origin main

# Tüm branch'leri push et
git push --all

# Uzak repository'den değişiklikleri al
git pull origin main

# Fetch + merge yerine rebase
git pull --rebase origin main
```

### Geçmiş ve Log

```bash
# Commit geçmişini göster
git log

# Tek satırda göster
git log --oneline

# Grafik görünümü
git log --graph --oneline --all

# Son 5 commit
git log -5

# Belirli dosyanın geçmişi
git log -- src/app/inventory/page.tsx

# Commit detaylarını göster
git show <commit-hash>
```

---

## Branch Yönetimi

### Branch İşlemleri

```bash
# Mevcut branch'leri listele
git branch

# Uzak branch'leri de göster
git branch -a

# Yeni branch oluştur
git branch feature/accounting-module

# Branch'e geç
git checkout feature/accounting-module

# Oluştur ve geç (kısayol)
git checkout -b feature/inventory-filters

# Branch'i sil
git branch -d feature/old-feature

# Zorla sil (merge edilmemiş)
git branch -D feature/cancelled-feature

# Branch adını değiştir
git branch -m old-name new-name
```

### Branch Stratejisi

```
main (production)
  ├── develop (development)
  │    ├── feature/personnel-module
  │    ├── feature/inventory-module
  │    ├── feature/accounting-module
  │    └── hotfix/critical-bug
  └── release/v1.0.0
```

**Branch İsimlendirme:**
- `feature/` - Yeni özellikler
- `bugfix/` - Bug düzeltmeleri
- `hotfix/` - Acil düzeltmeler (production)
- `release/` - Sürüm hazırlığı
- `docs/` - Dokümantasyon

```bash
# Örnek kullanım
git checkout -b feature/personnel-shift-management
git checkout -b bugfix/inventory-stock-calculation
git checkout -b hotfix/login-security-issue
```

### Merge İşlemleri

```bash
# Branch'i mevcut branch'e merge et
git checkout main
git merge feature/accounting-module

# Fast-forward merge'yi devre dışı bırak
git merge --no-ff feature/new-feature

# Merge'i iptal et (conflict durumunda)
git merge --abort

# Squash merge (tüm commitleri tek commit'e)
git merge --squash feature/many-commits
git commit -m "feat: multiple improvements"
```

### Rebase

```bash
# Mevcut branch'i başka branch üzerine rebase et
git checkout feature/my-feature
git rebase main

# Interaktif rebase (son 3 commit)
git rebase -i HEAD~3

# Rebase'i iptal et
git rebase --abort

# Rebase'e devam et (conflict çözümünden sonra)
git rebase --continue
```

---

## Commit Standartları

### Conventional Commits Formatı

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Commit Tipleri

| Tip | Açıklama | Örnek |
|-----|----------|-------|
| `feat` | Yeni özellik | `feat: personel modülü eklendi` |
| `fix` | Bug düzeltme | `fix: stok hesaplama hatası düzeltildi` |
| `docs` | Dokümantasyon | `docs: README güncellendi` |
| `style` | Kod formatı | `style: prettier uygulandı` |
| `refactor` | Kod iyileştirme | `refactor: modal bileşeni optimize edildi` |
| `perf` | Performans | `perf: tablo rendering hızlandırıldı` |
| `test` | Test ekleme | `test: inventory unit testleri eklendi` |
| `chore` | Bakım işleri | `chore: dependency versiyonları güncellendi` |
| `ci` | CI/CD | `ci: GitHub Actions workflow eklendi` |
| `revert` | Geri alma | `revert: "feat: beta özelliği kaldırıldı"` |

### İyi Commit Mesajı Örnekleri

```bash
# ✅ İyi örnekler
git commit -m "feat(personnel): vardiya yönetimi modalı eklendi"
git commit -m "fix(inventory): kritik stok uyarısı düzeltildi"
git commit -m "docs: Git kullanım kılavuzu oluşturuldu"
git commit -m "refactor(accounting): transaction state management iyileştirildi"
git commit -m "style: Tailwind class'ları alfabetik sıralandı"

# ❌ Kötü örnekler
git commit -m "güncellemeler"
git commit -m "fix"
git commit -m "asdasd"
git commit -m "WIP" # Work in Progress - geçici commit'lerde kullanılabilir
```

### Detaylı Commit Mesajı

```bash
git commit -m "feat(personnel): izin onay sistemi eklendi" -m "
- İzin talep formu modalı oluşturuldu
- Onay/red butonları eklendi
- İzin durumu badge'leri (beklemede/onaylandı/reddedildi)
- Leave tipi için TypeScript interface tanımlandı

Closes #42
"
```

---

## GitHub İş Akışı

### 1. Proje Başlangıcı

```bash
# GitHub'da yeni repo oluştur (web üzerinden)
# Sonra local'de:

cd heptalink-erp
git init
git add .
git commit -m "chore: initial commit"
git branch -M main
git remote add origin git@github.com:mathissdupont/heptalink-erp.git
git push -u origin main
```

### 2. Günlük İş Akışı

```bash
# 1. Ana branch'i güncelle
git checkout main
git pull origin main

# 2. Yeni feature branch oluştur
git checkout -b feature/new-feature

# 3. Geliştirme yap, commit'le
git add .
git commit -m "feat: yeni özellik eklendi"

# 4. Branch'i push et
git push origin feature/new-feature

# 5. GitHub'da Pull Request oluştur
# Web arayüzünden: Compare & pull request

# 6. Code review sonrası merge et
# Web arayüzünde "Merge pull request"

# 7. Local main'i güncelle
git checkout main
git pull origin main

# 8. Feature branch'i sil
git branch -d feature/new-feature
git push origin --delete feature/new-feature
```

### 3. Pull Request (PR) Süreci

**PR Oluşturma:**
1. GitHub repo sayfasına git
2. "Pull requests" → "New pull request"
3. Base: `main` ← Compare: `feature/your-feature`
4. Başlık ve açıklama ekle
5. "Create pull request"

**İyi PR Açıklaması:**
```markdown
## 🎯 Değişiklik Özeti
Personel modülüne vardiya yönetimi özelliği eklendi.

## 📝 Yapılan İşler
- [x] Vardiya modalı tasarlandı
- [x] CRUD işlemleri eklendi
- [x] Responsive tasarım
- [x] TypeScript type'ları tanımlandı

## 🧪 Test Adımları
1. Personel sayfasına git
2. "Vardiya Yönetimi" sekmesine tıkla
3. "Yeni Vardiya" butonunu test et
4. Vardiya ekleme/düzenleme/silme işlemlerini dene

## 📸 Ekran Görüntüleri
![vardiya-modal](screenshots/shift-modal.png)

## 🔗 İlgili Issue
Closes #42

## ✅ Checklist
- [x] Kod derlenebiliyor
- [x] Hata yok (ESLint)
- [x] Responsive
- [x] README güncellendi
```

**Code Review Notları:**
```bash
# Review değişiklikleri al
git fetch origin
git checkout pr-branch-name

# Veya GitHub CLI ile
gh pr checkout 123

# Test et ve comment ekle
```

---

## Conflict Çözümleme

### Merge Conflict Oluştuğunda

```bash
# Pull yaparken conflict
git pull origin main
# CONFLICT (content): Merge conflict in src/app/personnel/page.tsx

# Conflict'li dosyaları göster
git status
```

**Conflict Marker'ları:**
```typescript
<<<<<<< HEAD
const [activeTab, setActiveTab] = useState<'list' | 'shifts'>('list');
=======
const [activeTab, setActiveTab] = useState<'list' | 'leaves'>('list');
>>>>>>> feature/leave-management
```

**Çözüm Adımları:**

1. **Manuel Düzenleme:**
```typescript
// Doğru versiyonu seç veya birleştir
const [activeTab, setActiveTab] = useState<'list' | 'shifts' | 'leaves'>('list');
```

2. **Conflict'i işaretle:**
```bash
git add src/app/personnel/page.tsx
```

3. **Merge'i tamamla:**
```bash
git commit -m "merge: feature/leave-management conflict çözüldü"
```

### VS Code ile Conflict Çözme

VS Code conflict'lerde yardımcı butonlar gösterir:
- **Accept Current Change** - HEAD'deki değişikliği al
- **Accept Incoming Change** - Gelen değişikliği al
- **Accept Both Changes** - İkisini de al
- **Compare Changes** - Farkları göster

### Conflict'ten Kaçınma

```bash
# Düzenli olarak main'den güncelle
git checkout feature/my-feature
git fetch origin
git rebase origin/main

# Küçük, sık commit'ler yap
# Aynı dosyada farklı kişiler çalışıyorsa iletişimde kal
```

---

## Best Practices

### ✅ Yapılması Gerekenler

1. **Sık Commit:**
```bash
# Her mantıksal değişiklikte commit
git commit -m "feat: modal backdrop click özelliği eklendi"
git commit -m "style: button hover efektleri iyileştirildi"
```

2. **Anlamlı Branch İsimleri:**
```bash
git checkout -b feature/personnel-leave-approval-system
git checkout -b bugfix/inventory-quantity-validation
```

3. **Commit Öncesi Test:**
```bash
# Build kontrolü
npm run build

# Lint kontrolü
npm run lint

# Sorun yoksa commit
git add .
git commit -m "feat: yeni özellik"
```

4. **Pull Request'te Self-Review:**
- Kendi PR'ını oluşturmadan önce "Files changed" sekmesinde incele
- Gereksiz debug kodları, console.log'ları temizle
- Comment'lerle açıklama ekle

5. **`.gitignore` Kullanımı:**
```bash
# .gitignore zaten var, ama ek olarak:
echo "*.local" >> .gitignore
echo ".env.local" >> .gitignore
git add .gitignore
git commit -m "chore: gitignore güncellendi"
```

### ❌ Yapılmaması Gerekenler

1. **Direkt `main` branch'e push etme:**
```bash
# ❌ Kötü
git checkout main
git commit -m "fix"
git push origin main

# ✅ İyi
git checkout -b bugfix/critical-issue
git commit -m "fix(auth): login validation bug fixed"
git push origin bugfix/critical-issue
# Sonra PR aç
```

2. **Gereksiz dosyaları commit etme:**
```bash
# ❌ node_modules, .env, .DS_Store vb.
# .gitignore'da olduğundan emin ol
```

3. **WIP commit'leri main'e merge etme:**
```bash
# ❌ "WIP", "test", "asdf" gibi mesajlar
# Bunun yerine feature branch'te çalış
```

4. **Force push (zorla push) - Paylaşılan branch'lerde:**
```bash
# ❌ Tehlikeli (başkalarının çalışmasını bozabilir)
git push --force origin main

# ✅ Sadece kendi feature branch'inde kullan
git push --force origin feature/my-wip-branch
```

5. **Büyük binary dosyaları commit etme:**
```bash
# ❌ 10MB+ dosyalar (video, büyük resimler)
# Bunun yerine: Git LFS veya cloud storage kullan
```

---

## Sık Karşılaşılan Sorunlar

### 1. "Permission denied (publickey)" Hatası

```bash
# SSH key'i eklenmiş mi kontrol et
ssh -T git@github.com

# Key yoksa oluştur
ssh-keygen -t ed25519 -C "email@example.com"
cat ~/.ssh/id_ed25519.pub
# GitHub'a ekle
```

### 2. "Your branch is behind" Mesajı

```bash
# Uzak değişiklikleri al
git pull origin main

# veya rebase ile
git pull --rebase origin main
```

### 3. "Detached HEAD" Durumu

```bash
# Eski commit'e baktın ve HEAD detached oldu
git checkout main
# veya yeni branch oluştur
git checkout -b recovery-branch
```

### 4. Yanlışlıkla Commit Yapıldı

```bash
# Son commit'i geri al (değişiklikleri koru)
git reset --soft HEAD~1

# Son commit'i tamamen sil (dikkatli!)
git reset --hard HEAD~1

# Commit mesajını değiştir
git commit --amend -m "Yeni mesaj"
```

### 5. Dosyayı Silmek İstiyorum Ama Takip Edilmesin

```bash
# Git'ten kaldır ama local'de kalsın
git rm --cached .env.local
echo ".env.local" >> .gitignore
git commit -m "chore: .env.local git'ten kaldırıldı"
```

### 6. Stash (Geçici Kaydetme)

```bash
# Değişiklikleri geçici sakla
git stash

# Mesajlı stash
git stash save "WIP: modal geliştirmesi"

# Stash listesi
git stash list

# Stash'i geri getir
git stash pop

# Belirli stash'i uygula
git stash apply stash@{0}

# Stash'i sil
git stash drop stash@{0}

# Tüm stash'leri sil
git stash clear
```

### 7. Remote URL Değiştirme

```bash
# Mevcut remote'ları göster
git remote -v

# Remote URL değiştir
git remote set-url origin git@github.com:yeni-username/heptalink-erp.git

# Veya HTTPS'den SSH'e geç
git remote set-url origin git@github.com:username/heptalink-erp.git
```

---

## GitHub CLI (gh) Kullanımı

### Kurulum

```bash
# Windows (Chocolatey)
choco install gh

# macOS (Homebrew)
brew install gh

# Linux
sudo apt install gh
```

### Authentication

```bash
# GitHub'a giriş yap
gh auth login

# Browser ile: Select "GitHub.com" → "Login with a web browser"
```

### Hızlı Komutlar

```bash
# Repository klonla
gh repo clone username/heptalink-erp

# Issue oluştur
gh issue create --title "Bug: Stok hesaplama hatası" --body "Açıklama..."

# PR oluştur
gh pr create --title "feat: personel modülü" --body "Detaylar..."

# PR listesi
gh pr list

# PR'yi merge et
gh pr merge 42 --squash

# PR'yi local'de test et
gh pr checkout 42
```

---

## Git Aliases (Kısayollar)

```bash
# ~/.gitconfig dosyasına ekle
git config --global alias.st status
git config --global alias.co checkout
git config --global alias.br branch
git config --global alias.cm "commit -m"
git config --global alias.lg "log --graph --oneline --all"
git config --global alias.last "log -1 HEAD"

# Kullanım
git st          # git status
git co main     # git checkout main
git br          # git branch
git cm "fix"    # git commit -m "fix"
git lg          # git log --graph --oneline --all
```

---

## Örnek Senaryo: Feature Geliştirme

```bash
# 1. Projeyi klonla (ilk defa)
git clone git@github.com:company/heptalink-erp.git
cd heptalink-erp
npm install

# 2. Yeni feature branch oluştur
git checkout -b feature/inventory-export

# 3. Geliştirme yap
# ... kod yaz ...

# 4. Değişiklikleri commit'le
git add src/app/inventory/
git commit -m "feat(inventory): Excel export özelliği eklendi"

# 5. Branch'i push et
git push origin feature/inventory-export

# 6. GitHub'da PR oluştur
gh pr create --title "feat: Inventory Excel Export" --body "
## Özellik
Envanter sayfasına Excel export butonu eklendi.

## Değişiklikler
- Export butonu UI
- XLSX library entegrasyonu
- Tüm stok verilerini export etme

## Test
1. Inventory sayfasına git
2. Download butonuna tıkla
3. Excel dosyasını kontrol et
"

# 7. Code review sonrası güncelleme gerekirse
# ... düzeltmeler yap ...
git add .
git commit -m "fix: export date format düzeltildi"
git push origin feature/inventory-export

# 8. PR merge edildikten sonra
git checkout main
git pull origin main
git branch -d feature/inventory-export

# 9. Yeni feature'a başla
git checkout -b feature/next-feature
```

---

## 🤖 Otomatik Merge Sistemi (GitHub Actions)

Bu projede GitHub Actions ile otomatik merge sistemi kullanılmaktadır. Farklı branch'lerdeki çalışmalar kolayca main branch'e entegre edilebilir.

### Otomatik Merge Nasıl Çalışır?

1. **PR Oluştur:** Feature branch'inizi push edip Pull Request açın
2. **Label Ekle:** PR'a `auto-merge` veya `automerge` label'ı ekleyin
3. **CI Kontrolleri:** Tüm testler ve lint kontrolleri otomatik çalışır
4. **Otomatik Merge:** Kontroller geçtikten sonra PR otomatik merge edilir

### Label Ekleme

```bash
# GitHub CLI ile label ekle
gh pr edit <PR-NUMBER> --add-label "auto-merge"

# veya GitHub web arayüzünden:
# PR sayfası → Sağ panel → Labels → "auto-merge" seç
```

### Merge Stratejileri

| Strateji | Açıklama | Kullanım Durumu |
|----------|----------|-----------------|
| `squash` | Tüm commitler tek commit olur | Temiz geçmiş için (varsayılan) |
| `merge` | Tüm commitler korunur | Detaylı geçmiş için |
| `rebase` | Commitler yeniden uygulanır | Lineer geçmiş için |

### CI Pipeline Aşamaları

```
PR açıldığında otomatik çalışır:

1. ✅ Lint (ESLint kontrolü)
2. ✅ Build (Next.js build)
3. ✅ TypeScript (Tip kontrolü)
4. ✅ Branch Protection (Commit mesajı formatı)
```

### Manuel Merge vs Otomatik Merge

**Manuel Merge (Önerilen - İlk başlayanlar için):**
```bash
# 1. Main'i güncel tut
git checkout main
git pull origin main

# 2. Feature branch'i merge et
git merge feature/your-feature

# 3. Conflict varsa çöz (VS Code yardımıyla)
# 4. Push et
git push origin main
```

**Otomatik Merge (Takım çalışması için):**
1. PR aç
2. `auto-merge` label'ı ekle
3. Otomatik tamamlanır

### Merge Conflict Önleme İpuçları

```bash
# 1. Düzenli olarak main'i feature branch'inize çekin
git checkout feature/my-feature
git fetch origin
git rebase origin/main

# 2. Küçük ve sık PR'lar açın
# 3. Aynı dosyada çalışan kişilerle iletişimde olun
# 4. PR'ları bekletmeyin, hızlıca review alın
```

### Branch Koruma Kuralları

GitHub'da branch koruma kuralları ayarlayarak güvenliği artırabilirsiniz:

1. **GitHub Repository** → **Settings** → **Branches**
2. **Add rule** → Branch name pattern: `main`
3. Önerilen ayarlar:
   - ✅ Require a pull request before merging
   - ✅ Require status checks to pass before merging
   - ✅ Require branches to be up to date before merging
   - ✅ Require conversation resolution before merging

---

## 📚 Ek Kaynaklar

- **Resmi Git Dokümantasyonu:** https://git-scm.com/doc
- **GitHub Docs:** https://docs.github.com
- **Git Cheat Sheet:** https://education.github.com/git-cheat-sheet-education.pdf
- **Conventional Commits:** https://www.conventionalcommits.org
- **Git Flow:** https://nvie.com/posts/a-successful-git-branching-model/
- **GitHub CLI:** https://cli.github.com/manual/
- **GitHub Actions:** https://docs.github.com/en/actions

---

## 🆘 Yardım

```bash
# Genel yardım
git help

# Belirli komut için yardım
git help commit
git help branch

# Kısa yardım
git status --help
```

---

**Son Güncelleme:** 1 Aralık 2025  
**Versiyon:** 1.1.0  
**Proje:** Heptalink ERP
