# 🚀 CodeForge V5.0 - Mevcut Durum ve Plan

## 📋 Tamamlananlar (Phase 5 - Adım 14)
- [x] **Güvenli Kimlik Doğrulama:** JWT ve BCrypt ile Register/Login sistemi aktif.
- [x] **Dinamik Kanal Yönetimi:** Sol menüde (+) butonu ile Kod ve Ses kanalları oluşturulabiliyor.
- [x] **Gerçek Zamanlı İşbirliği:** SignalR ve Yjs entegrasyonu ile kanala özel kod senkronizasyonu (Monaco Editor) sağlandı.
- [x] **Stabilite Paketi:** Next.js Strict Mode kaynaklı bağlantı kopmaları giderildi, `127.0.0.1` IPv4 sabitlemesi yapıldı.
- [x] **LSP & IntelliSense:** C#, Python ve C++ için temel kod önerileri eklendi.
- [x] **Lokal Erişim & Terminal:** Tauri Dialog ile yerel dosya açma ve PowerShell entegreli xterm.js terminali hazır.

## 🎯 Sıradaki Hedef (Phase 5 - Adım 15)
- [ ] **WebRTC Entegrasyonu:** Sesli ve görüntülü iletişim için p2p bağlantı altyapısının kurulması.
- [ ] **Signaling Mekanizması:** SignalR üzerinden WebRTC sinyalleşme (Offer/Answer/ICE) akışının tamamlanması.
- [ ] **Medya Kontrolleri:** Mikrofon, kamera ve ekran paylaşımı butonlarının eklenmesi.

## 🛠️ Teknik Plan
1. `simple-peer` kütüphanesini frontend projesine eklemek.
2. `CollaborationProvider` içerisinde WebRTC sinyalleşme mantığını (`SendWebrtcSignal` hub metodunu kullanarak) kurmak.
3. `VoiceChannel` bileşenini gerçek streamleri (MediaStream) oynatacak şekilde güncellemek.
