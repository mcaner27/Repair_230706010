# Statik İnceleme: Filtreli Raporlama Modülü

SE 342 Final · Mehmet Caner Kahraman · 230706010 · 2026-12-29 · Jira: REPAIR-82

## 1. Yöntem ve kapsam

Kontrol listesine dayalı teknik inceleme. Kod, gereksinim ve API kontratı çalıştırılmadan okundu ve birbiriyle karşılaştırıldı. Bulgular daha sonra testle doğrulandı; testler incelemenin parçası değildir. İnceleme bir LLM (Claude) yardımıyla yapıldı.

| İncelenen | Sürüm |
|---|---|
| `requirements_specification.md` FR-09, FR-10, NFR-01 | v1.2 |
| `api_contract.md` bölüm 7.4 | 1.1 |
| `ReportController.java`, `ReportService.java`, `ServiceRequestRepository.java`, `ApiExceptionHandler.java` | `265d5da` |

## 2. Kontrol listesi

| # | Kontrol | Sonuç | Dayanak |
|---|---|---|---|
| K1 | Her kabul kriterinin kodda karşılığı var mı? | **Uymadı** | AC1, AC2, AC4 karşılanıyor; AC3 için SR-F03 |
| K2 | Kontrattaki her parametrenin davranışı açık mı ve kod buna uyuyor mu? | **Uymadı** | SR-F03, SR-F05 |
| K3 | Tarih sınırları doğru mu? | Uydu | `ReportService.java:90`: ilk gün 00:00:00, son gün 23:59:59; `created_at` saniye hassasiyetinde (`DATETIME2(0)`) |
| K4 | Kullanıcı girdisi SQL'e güvenli geçiyor mu? | Uydu | `ServiceRequestRepository.java:53-65`: bütün değerler adlandırılmış parametre |
| K5 | Yetki kontrolü var mı? | Uydu | `ReportController.java:45`: yalnızca servis görevlisi ve teknisyen |
| K6 | Gereksinim ölçülebilir ve performans sınırı tanımlı mı? | **Uymadı** | SR-F04 |

## 3. Bulgular

| No | Konum | Bulgu | Önem | Durum |
|---|---|---|---|---|
| SR-F03 | `ReportController.java:51`; FR-09 AC3; kontrat 7.4 | İkinci cihaz türü uyarı verilmeden yok sayılıyor | Majör | Kapatıldı |
| SR-F04 | NFR-01; FR-09; `ReportService.java:90` | Performans sınırı yalnızca FR-08 listelerini kapsıyor, oysa filtresiz rapor bütün talepleri döndürüyor | Majör | Kapatıldı |
| SR-F05 | Kontrat 7.4; FR-09 | Boş gönderilen parametrenin (`status=`) ne anlama geldiği yazılı değil | Minör | Kapatıldı |

### SR-F03: İkinci cihaz türü yok sayılıyor

- **Jira:** REPAIR-86
- **Neden:** `deviceType` tek değer olarak tanımlıydı. Spring, aynı parametre iki kez gelince ilk değeri alıp diğerini atıyor.
- **Etki:** `deviceType=PHONE&deviceType=LAPTOP` isteği yalnızca telefonları döndürüyor. Kullanıcı eksik listeyi ve yanlış kayıt sayısını doğru sanabilir.
- **Düzeltme:** Parametre liste olarak okunuyor, birden fazla değer 400 `VALIDATION` alıyor (`c125dd5`). FR-09 AC3 ve kontrat 7.4 netleştirildi.
- **Doğrulama:** TC-25 düzeltmeden önce FAIL (200 döndü), sonra PASS.

### SR-F04: Yeni rapor için performans sınırı yok

- **Neden:** NFR-01 vizede yazıldı ve FR-09 eklenirken güncellenmedi.
- **Etki:** Raporun yavaş olması hiçbir gereksinimi ihlal etmez, bu yüzden test edilemez.
- **Düzeltme:** NFR-01 filtreli raporu da kapsıyor (v1.3).
- **Doğrulama:** TC-27: 10.000 talepte filtresiz raporun en yavaş yanıtı 797 ms, sınır 2000 ms. Kodda değişiklik gerekmedi.

### SR-F05: Boş parametrenin anlamı yazılı değil

- **Etki:** Arayüz boş filtreyi parametre olarak gönderirse sonucun ne olacağı kontrattan anlaşılmıyor.
- **Düzeltme:** Kontrat 1.2 ve FR-09 AC3: boş ölçüt uygulanmaz.
- **Doğrulama:** TC-26. Kod zaten böyle çalışıyordu, yalnızca belge eksikti.

## 4. Sonuç

6 kontrolün 3'ünde toplam 3 bulgu çıktı (2 majör, 1 minör) ve hepsi kapatıldı. Düzeltmeden sonra 79 otomatik testin 79'u geçti: [03_after_static_review.txt](results/03_after_static_review.txt).
