# Statik Test ve İnceleme Raporu

**Teknik Servis ve Tamir Takip Sistemi (TSRTS)** · SE 342 Yazılım Testi ve Doğrulama · Vize Projesi

## 0. Doküman kontrolü

| Alan | Değer |
|---|---|
| Doküman no | TSRTS-SR-01 |
| Sürüm / durum | 1.0 / Kapatıldı (çıkış kriterleri karşılandı) |
| Hazırlayan | Mehmet Caner Kahraman (230706010) |
| İnceleme dönemi | 2–5 Aralık 2026 (Sprint 4 - Statik Test ve Teslim) |
| İlgili Jira kayıtları | REPAIR-5 (EP-5 Statik Test), REPAIR-19 (T-13 inceleme türleri), REPAIR-23 (T-14 Denetim) ve alt görevleri REPAIR-56..59 |
| Uygulama çalıştırıldı mı? | Hayır. Bu bir statik incelemedir; yalnızca belgeler incelenmiştir. |

## 1. Amaç ve kapsam

Bu rapor, projenin analiz ve tasarım belgelerinin **uygulama çalıştırılmadan** incelenmesini belgeler. Amaç, hataları kod ve test aşamasına geçmeden, en ucuz düzeltilebildikleri anda bulmaktır.

| Kapsam dahilinde | Kapsam dışında |
|---|---|
| Gereksinim spesifikasyonu (FR, NFR, BR, varsayımlar) | Dinamik test, kodun çalıştırılması (final kapsamı) |
| Use Case ve Sequence diyagramları | Kullanıcı arayüzü |
| ERD ve `schema.sql` (teknik inceleme olarak) | Performans ölçümü (NFR-01 ayrıca test edilmiştir) |

**Referanslar:** ISTQB CTFL Syllabus – Bölüm 3 "Statik Test" (inceleme süreci ve inceleme türleri); `docs/requirements/requirements_specification.md`; `docs/design/*.drawio`; `docs/requirements/traceability_matrix.md`.

## 2. Dört inceleme türü (ISTQB)

Aşağıdaki tablo, derste işlenen dört inceleme türünün bu projede **hangi belgeye, kim tarafından ve nasıl** uygulanacağını tanımlar. Türler, resmiyet derecesine göre en hafiften en resmîye sıralanmıştır.

| İnceleme türü | İncelenen belge | Kim inceler | Nasıl yürütülür |
|---|---|---|---|
| **Gayriresmî İnceleme** (Informal Review) | `requirements_specification.md` taslağı | Yazar ve bir sınıf arkadaşı (akran) | Akran, taslağı resmî bir süreç olmadan okur ve sözlü ya da yazılı yorum verir; kontrol listesi, metrik veya zorunlu kayıt yoktur. |
| **Gözden Geçirme** (Walkthrough) | Sequence diyagramı | Yazar yönetir; sınıf arkadaşları ve öğretim elemanı katılır | Yazar, kabul ve ret senaryolarını bir toplantıda mesaj mesaj anlatır; katılımcılar ortak anlayışa varmak ve boşlukları bulmak için soru sorar. |
| **Teknik İnceleme** (Technical Review) | ERD ve `schema.sql` | Bir moderatör yönetiminde teknik akranlar (ör. veritabanı deneyimli bir öğrenci) | İnceleyenler tasarımı teknik kriterlere (normalizasyon, anahtarlar, kısıtlar, BR-01'in zorlanması) göre kontrol eder ve uzlaşılan kararı belgeler. |
| **Denetim** (Inspection) | Gereksinim spesifikasyonu ve UML diyagramları (belgeler arası tutarlılık) | Tanımlı roller: moderatör, yazar, okuyucu / inceleyen, kayıt tutucu | En resmî tür: giriş kriterleri, kontrol listesiyle bireysel hazırlık, kayıt toplantısı, metrikli hata kaydı, düzeltme ve çıkış kriterlerine göre takip. |

**Bu projede uygulanan tür: Denetim (Inspection).** Gerekçe: Senaryodaki kritik kural (BR-01) üç ayrı belgede (gereksinim, UML, ERD) temsil edildiğinden, belgeler arası tutarlılığı en sistematik biçimde doğrulayan yöntem, kontrol listesi ve hata kaydı zorunlu olan denetimdir.

## 3. Uygulanan inceleme: Denetim (Inspection)

### 3.1 İnceleme nesneleri

| # | Belge | Sürüm | Büyüklük |
|---|---|---|---|
| D1 | `requirements_specification.md` | v1.0 | 8 FR, 3 NFR, 7 BR, 7 varsayım |
| D2 | Use Case diyagramı | v1.0 | 3 aktör, 13 use case |
| D3 | Sequence diyagramı | v1.0 | 5 yaşam çizgisi, dönüşler dahil 39 mesaj, `alt` ve `opt` parçaları |
| D4 | Ödev senaryosu (referans) | – | 9 adım |

### 3.2 Roller

Proje bireysel olduğundan tüm roller yazar tarafından üstlenilmiştir. Rollerin ayrılamaması bir risk olarak kabul edilmiş ve kontrol listesinin her maddesi ayrı ayrı, kayıt altına alınarak uygulanmıştır.

| Rol | Sorumluluk | Üstlenen |
|---|---|---|
| Moderatör | Süreci planlar, giriş / çıkış kriterlerini denetler | Mehmet Caner Kahraman |
| Yazar | İncelenen belgelerin sahibi; düzeltmeleri yapar | Mehmet Caner Kahraman |
| İnceleyen | Kontrol listesiyle belgeleri inceler, bulguları tespit eder | Mehmet Caner Kahraman |
| Kayıt tutucu | Bulguları hata kaydına işler | Mehmet Caner Kahraman |

### 3.3 Süreç (ISTQB inceleme süreci)

| Adım | Yapılan iş | Jira | Tarih |
|---|---|---|---|
| 1. Planlama | Kapsam, inceleme nesneleri, kontrol listesi ve giriş / çıkış kriterleri belirlendi | REPAIR-56 | 2 Aralık |
| 2. İncelemeyi başlatma | Belgelerin sürümleri sabitlendi (v1.0), giriş kriterleri doğrulandı | REPAIR-56 | 3 Aralık |
| 3. Bireysel inceleme | Senaryonun 9 adımı ve diyagramlardaki her öğe C1..C5 kontrol listesiyle tek tek tarandı | REPAIR-23 | 3–4 Aralık |
| 4. İletişim ve analiz | Bulgular hata kaydına işlendi, önem derecesi verildi | REPAIR-57, REPAIR-58 | 4 Aralık |
| 5. Düzeltme ve raporlama | Düzeltmeler uygulandı (v1.1), yeniden denetlendi, çıkış kriterleri onaylandı | REPAIR-59 | 5 Aralık |

### 3.4 Giriş kriterleri

| Kriter | Sonuç |
|---|---|
| İncelenecek üç belge de mevcut ve sürümü sabit (v1.0) | Karşılandı |
| Gereksinim sayısı sabit (8 FR, 3 NFR) ve her gereksinimin benzersiz kimliği var | Karşılandı |
| Diyagramlar sözdizimi hatası olmadan açılıyor ve okunabiliyor | Karşılandı |

### 3.5 Kontrol listesi ve sonuçları

| # | Kontrol sorusu | Sonuç | Bulgu |
|---|---|---|---|
| C1 | Senaryonun her adımı (1–9) en az bir FR ile karşılanıyor mu? | **Uymadı** | SR-F01 |
| C2 | UML diyagramlarındaki her mesaj / use case bir FR'ye izlenebiliyor mu? | **Uymadı** | SR-F01, SR-F02 |
| C3 | Her FR test edilebilir mi (ölçülebilir kabul kriterleri)? | Uydu | – |
| C4 | BR-01, FR'de, UML'de ve ERD'de temsil ediliyor mu? | Uydu | – |
| C5 | Adlar ve durumlar tüm belgelerde aynı mı? | **Uymadı** | SR-F02 |

## 4. Bulgu özeti (hata kaydı)

**Önem dereceleri:** *Kritik* – iş kuralını ihlal eden veya yanlış ürüne yol açan hata. *Majör* – bir gereksinimi test edilemez kılan ya da belgeler arası izlenebilirliği bozan hata. *Minör* – anlamı değiştirmeyen yazım / biçim hatası.

| No | Belge ve konum | Bulgu | Tür | Önem | Durum |
|---|---|---|---|---|---|
| SR-F01 | D1 §5 FR-02; D3 mesaj 5 | Senaryodaki "talebi inceler" adımının gereksinimi yok; `listNewRequests()` mesajı hiçbir FR'ye izlenemiyor | Eksik gereksinim | Majör | Kapatıldı |
| SR-F02 | D1 §5 FR-05; D2 Müşteri use case'leri | Müşterinin teklifi görüntülemesi ne FR-05'te ne Use Case diyagramında var; Sequence diyagramıyla tutarsız | Belgeler arası tutarsızlık | Majör | Kapatıldı |

## 5. Bulgu ayrıntıları

### SR-F01 – Senaryodaki inceleme adımının gereksinimi yok

| Alan | İçerik |
|---|---|
| Belge | `docs/requirements/requirements_specification.md` v1.0 |
| Tam konum | §5, **FR-02** satırı; ilişkili: Sequence diyagramı, "FR-02 Review and assign" bölümü, 5. mesaj `listNewRequests()` |
| Kontrol maddesi | C1, C2 |
| Bulgu | Senaryonun 2. adımı "Servis görevlisi talebi **inceler**" der. FR-02 v1.0 yalnızca görevlinin NEW bir talebi *atayabileceğini* söyler. Sequence diyagramında `listNewRequests()` / `SELECT ... WHERE status = NEW` vardır ve bu mesaj hiçbir gereksinime izlenemez. |
| Kök neden | Gereksinim yazılırken senaryodaki fiiller ("inceler", "atar") tek tek gereksinime dönüştürülmemiş; yalnızca sonuç (atama) yazılmış. |
| Olası etki | İnceleme adımı test edilemez; bir uygulama, görevlinin yeni talepleri görme imkânı olmadan da FR-02'yi karşılamış sayılabilir. UML'de izlenemeyen bir mesaj kalır ve izlenebilirlik (Jira / RTM) bozulur. |
| Önem | Majör |
| Önerilen düzeltme | FR-02'ye inceleme listesini ve bunun için bir kabul kriterini eklemek. |
| Uygulanan düzeltme | Spesifikasyon v1.1, FR-02 ve AC4 (aşağıda). RTM FR-02 satırı ve Jira REPAIR-65 güncellendi. |
| Doğrulama | Yeniden denetim: C1 ve C2 = Uydu. Sequence mesaj 5 artık FR-02'ye izleniyor. |

**v1.0 (önce):**
> FR-02 Sistem, servis görevlisinin NEW durumundaki bir talebi tam olarak bir teknisyene atamasına izin vermelidir; ...

**v1.1 (sonra, uygulandı):**
> FR-02 Sistem, servis görevlisinin **NEW durumundaki taleplerin listesini (talep no, cihaz, arıza açıklaması, en eski önce) incelemesine** ve NEW durumundaki bir talebi tam olarak bir teknisyene atamasına izin vermelidir; ...
> **AC4:** İnceleme listesi yalnızca NEW talepleri, en eski önce gösterir.

### SR-F02 – Müşteri karar vermeden önce teklifi göremiyor

| Alan | İçerik |
|---|---|
| Belge | Use Case diyagramı ve `requirements_specification.md` v1.0 |
| Tam konum | Use Case diyagramı: Müşteri ilişkileri (yalnızca "Submit Service Request" ve "Decide on Quotation"); spesifikasyon §5 **FR-05** satırı; Sequence diyagramı "FR-05" bölümü, `viewQuotation(requestNo)` mesajı |
| Kontrol maddesi | C2, C5 |
| Bulgu | Senaryonun 6. adımı "Müşteri teklifi **değerlendirir**" der. Sequence diyagramı bunu modeller (`viewQuotation`), ama ne FR-05 ne de Use Case diyagramı bir "teklifi görüntüleme" işlevi içerir. İki UML diyagramı birbiriyle ve gereksinimle tutarsızdır. |
| Kök neden | Use Case diyagramı gereksinim listesinden, Sequence diyagramı ise senaryodan türetilmiş; iki diyagram birbirine karşı kontrol edilmemiş. |
| Olası etki | Müşteriden kendisine hiç gösterilmemiş bir fiyatı kabul etmesi istenebilir; karar (dolayısıyla BR-01 ve onarımın başlaması) eksik bilgiye dayanabilir. Use Case diyagramından türetilen test senaryoları bu adımı atlar. |
| Önem | Majör |
| Önerilen düzeltme | FR-05'e görüntüleme maddesi ve "Decide on Quotation" tarafından include edilen bir "View Quotation" use case'i eklemek. |
| Uygulanan düzeltme | Spesifikasyon v1.1, FR-05 ve AC4; Use Case diyagramına "View Quotation (FR-05)" ve `<<include>>` ilişkisi eklendi. RTM FR-05 satırı ve Jira REPAIR-68 güncellendi. |
| Doğrulama | Yeniden denetim: C2 ve C5 = Uydu. Use Case ve Sequence diyagramları artık tutarlı. |

**v1.0 (önce):**
> FR-05 Sistem, müşterinin PENDING bir teklifi tam olarak bir kez kabul veya reddetmesine izin vermelidir; ...
> Use Case: `Customer → "Decide on Quotation"` (görüntüleme use case'i yok)

**v1.1 (sonra, uygulandı):**
> FR-05 Sistem, müşterinin **talebine ait PENDING teklifi (işçilik, parça, toplam tutar, tahmini süre, geçerlilik tarihi) görüntülemesine** ve teklifi tam olarak bir kez kabul veya reddetmesine izin vermelidir; ... **AC4:** Müşteri karar vermeden önce teklifin beş alanını da görür.
> Use Case: yeni `View Quotation (FR-05)` use case'i ve `Decide on Quotation ..> View Quotation : <<include>>`

## 6. İnceleme metrikleri

| Metrik | Değer |
|---|---|
| Efor (hazırlık / kayıt / düzeltme) | 10 dk / 5 dk / 10 dk – toplam 25 dk |
| İncelenen öğe | 8 FR + 3 NFR + 7 BR, 13 use case, 39 mesaj |
| Bulunan hata | 2 (Kritik 0 · Majör 2 · Minör 0) |
| Düzeltilen hata | 2 / 2 (%100) |
| Etkilenen gereksinim | 2 / 8 FR (FR-02, FR-05) |
| Gereksinim sayısındaki değişim | Yok (8 FR, 3 NFR korundu) |

## 7. Takip ve çıkış kriterleri

| Çıkış kriteri | Sonuç |
|---|---|
| Açık Kritik veya Majör hata kalmadı | Karşılandı (SR-F01 ve SR-F02 kapatıldı) |
| Tüm kontrol listesi maddeleri yeniden denetimde "Uydu" | Karşılandı (C1–C5) |
| Düzeltmeler izlenebilirlik matrisine ve Jira'ya yansıtıldı | Karşılandı (RTM FR-02 / FR-05 satırları; REPAIR-65, REPAIR-68) |
| Gereksinim kapsamı korundu | Karşılandı (8 FR, 3 NFR) |

C3 ve C4 maddelerinde hata bulunmadı. BR-01; FR-06'da, Use Case `<<include>>` ilişkisinde ("Verify Quotation Is Accepted"), Sequence diyagramının `alt` / `opt` parçalarında ve `repair` tablosunun bileşik FK'sında tutarlı biçimde yer alıyor.

## 8. Sonuç

Denetim, gereksinim ve UML belgelerinde iki majör hata buldu. İkisi de **kodlama başlamadan** düzeltildi ve yeniden denetimle doğrulandı. Belgeler v1.1 sürümüyle tasarım ve veritabanı aşamasına hazır kabul edilmiştir.

| Rol | Ad | Karar | Tarih |
|---|---|---|---|
| Moderatör / Yazar | Mehmet Caner Kahraman | Onaylandı – çıkış kriterleri karşılandı | 5 Aralık 2026 |
