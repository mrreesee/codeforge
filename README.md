# CodeForge V5.0

**CodeForge**, modern yazılım ekipleri için tasarlanmış, Rust (Tauri) tabanlı, yüksek performanslı bir paylaşımlı IDE (Shared IDE) çözümüdür. Web'in esnekliğini masaüstü performansı ile birleştirerek, coğrafi engellere takılmadan gerçek zamanlı pair-programming deneyimi sunar.

---

### 🚀 Öne Çıkanlar

* **Seamless Collaboration:** SignalR ve Yjs (CRDT) entegrasyonu ile Monaco Editor üzerinde sıfır çakışma (conflict-free) ile eşzamanlı kod geliştirme.
* **Native Performance:** Tauri v2 altyapısı sayesinde minimum kaynak tüketimi ve yerel dosya sistemine güvenli erişim.
* **Intelligent Analysis:** Python tabanlı linter ajanı sayesinde kod yazarken anlık hata tespiti ve optimizasyon önerileri.
* **Integrated Dev-Tools:** xterm.js destekli gömülü terminal ve JWT tabanlı güvenli oturum yönetimi.
* **Modern Stack:** Next.js 16 ve Tailwind CSS 4 ile inşa edilmiş, hız odaklı minimalist arayüz.

---

### 🛠 Teknik Mimari

Proje, mikroservis benzeri bir yapı ile üç ana katmandan oluşur:

| Katman | Teknolojiler | Sorumluluk |
| :--- | :--- | :--- |
| **Frontend/Desktop** | Next.js 16, Tauri, Zustand | UI/UX ve Yerel Dosya Yönetimi |
| **Backend** | ASP.NET Core API, SignalR, EF Core | Senkronizasyon ve Veri Yönetimi |
| **AI Engine** | FastAPI, Python, Pydantic | Statik Kod Analizi ve Linter |

---

### 🗺 Yol Haritası (Current Progress)

- [x] Gerçek zamanlı kod senkronizasyonu (CRDT implementation)
- [x] LSP & IntelliSense desteği (C#, Python, C++)
- [x] Entegre Terminal ve Dosya Sistemi
- [ ] **WebRTC & P2P:** Sesli iletişim ve düşük gecikmeli veri aktarımı.
- [ ] **Advanced Signaling:** Peer-to-peer bağlantılar için gelişmiş sinyalleşme altyapısı.
- [ ] **Live Presentation:** Gelişmiş ekran paylaşımı ve "follow me" modu.

---

### 📦 Kurulum ve Çalıştırma

**Gereksinimler:** .NET 8.0, Node.js 20+, Python 3.9+, Rust (Tauri CLI)

#### 1. API Servisini Başlatın
```bash
cd codeforge-api
dotnet run
```

#### 2. AI Servisini Başlatın
```bash
cd codeforge-ai
pip install -r requirements.txt
python main.py
```

#### 3. Frontend / Desktop Uygulamasını Başlatın
```bash
cd codeforge-web
npm install
npm run tauri dev
```

---

### 📄 Lisans

Bu proje **MIT** lisansı altında lisanslanmıştır.
