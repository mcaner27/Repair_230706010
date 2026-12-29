# Teknik Servis ve Tamir Takip Sistemi — Frontend

React, TypeScript, Vite, Tailwind CSS, shadcn/ui, Framer Motion, TanStack Query, React Hook Form + Zod ve Recharts ile geliştirilmiş kurumsal teknik servis arayüzü.

Tüm endpoint ve veri modelleri `../docs/api_contract.md` dosyasına göre uygulanmıştır.

## Gereksinimler

- Node.js 20 veya üzeri (Node.js 24 ile doğrulandı)
- npm 10+

## Kurulum ve Çalıştırma

```bash
cd frontend
npm install
npm run dev
```

Uygulama varsayılan olarak `http://localhost:5173` adresinde açılır.

## Diğer Komutlar

| Komut | Açıklama |
|---|---|
| `npm run dev` | Geliştirme sunucusunu `http://localhost:5173` üzerinde başlatır |
| `npm run build` | TypeScript tip denetimi (`tsc -b`) ve üretim derlemesi (`vite build`) yapar |
| `npm run preview` | Üretim derlemesini yerel sunucuda önizler |
| `npm test` | Vitest + React Testing Library bileşen testlerini tek seferde çalıştırır |
| `npm run test:watch` | Testleri izleme (watch) modunda çalıştırır |

## Mock Modunu Açma ve Kapatma

Uygulama backend hazır olmadan da tüm akışlarla (FR-01 – FR-08, iş kuralları BR-01 – BR-07) çalışabilecek durumlu bir mock API katmanına sahiptir (`src/api/mockServer.ts`).

Bu ayar `frontend/.env` dosyasındaki `VITE_USE_MOCK` değişkeni ile kontrol edilir:

### Mock modu açık (backend olmadan)

```env
VITE_USE_MOCK=true
VITE_API_BASE_URL=http://localhost:8080
```

Bu modda `database/seed.sql` ve `docs/api_contract.md` ile uyumlu 12 örnek servis talebi (`SR-00001` – `SR-00012`), 8 müşteri ve 5 çalışan bellekte yüklenir. Örnek takip bilgileri:

- `SR-00004` · `0532 111 00 04` (Teklif Verildi)
- `SR-00007` · `gizem.polat@example.com` (Onarımda)
- `SR-00010` · `05321110002` (Teslim Edildi)

### Canlı backend'e bağlanma (`http://localhost:8080`)

Spring Boot backend çalışırken `.env` dosyasını aşağıdaki gibi güncelleyip `npm run dev` komutunu yeniden başlatın:

```env
VITE_USE_MOCK=false
VITE_API_BASE_URL=http://localhost:8080
```

Bu modda tüm istekler `http://localhost:8080/api/...` adresine gider; oturum açılmış kullanıcının `X-User-Id` ve `X-User-Role` başlıkları otomatik eklenir ve sunucu hataları (`{ code, message }`) bildirim olarak gösterilir.

## Klasör Yapısı

```text
frontend/
├── public/
│   └── images/         # Yerel atölye fotoğrafları (<300 KB) ve CREDITS.md
├── src/
│   ├── api/            # HTTP istemcisi, mock sunucu, hata yönetimi ve React Query hook'ları
│   ├── components/
│   │   ├── common/     # Durum rozeti, zaman çizelgesi, cihaz ikonu ve durum blokları
│   │   ├── layout/     # Sidebar + üst bar + mobil alt menü, herkese açık başlık, rota koruması
│   │   ├── requests/   # Sıkı satırlı talep tablosu ve teklif onay/ret kartı
│   │   ├── service/    # Teknisyen atama ve teslimat pencereleri
│   │   ├── technician/ # Teşhis, canlı toplamlı teklif ve onarım formları
│   │   └── ui/         # Radix tabanlı erişilebilir bileşenler
│   ├── context/        # Tema (açık/koyu) ve oturum (rol + kullanıcı) yönetimi
│   ├── i18n/tr.ts      # Tüm kullanıcı arayüzü Türkçe metinleri
│   ├── lib/            # Türkçe tarih/para biçimlendiricileri ve sınıf yardımcıları
│   ├── pages/          # Takip, Giriş, Müşteri, Servis Görevlisi, Teknisyen, Dashboard, Raporlar (/reports), 404
│   ├── test/           # Vitest kurulumu ve bileşen testleri
│   └── types/api.ts    # API kontratı TypeScript tipleri
└── .env.example
```
