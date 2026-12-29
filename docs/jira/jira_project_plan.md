# Jira Proje Planı

| Öğe | Değer |
|---|---|
| Jira sitesi | https://mcaner27.atlassian.net |
| Proje | Technical Service and Repair Tracking System, anahtar **REPAIR** (Scrum, team-managed) |
| Board | https://mcaner27.atlassian.net/jira/software/projects/REPAIR/boards/35 |
| Tüm kayıtların sorumlusu | Mehmet Caner Kahraman (bireysel proje) |
| Hiyerarşi | Epik → Hikaye / Görev → Alt görev |
| Büyüklük | 6 epik, 8 hikaye, 18 görev, 40 alt görev (72 kayıt) |
| Gereksinim bağlantıları | Her kayıt, gereksinim kimliklerini (`FR-xx`, `NFR-xx`, `BR-xx`) etiket olarak ve açıklamasında "Related requirements" satırı olarak taşır |

## Takvim – bir haftalık dört sprint (Çarşamba–Salı)

Proje takvimi, öğretim elemanının önerisiyle gerçekçi bir dört haftalık proje olarak modellenmiştir. Sprint tarihleri dersin haftalık ritmini izler; kayıtlar Jira'ya 2026-12-09'da (teslim günü) girildiği için Jira'daki *Created* zamanları bu tarihi gösterir.

| Sprint | Tarihler | Hedef | Kayıtlar |
|---|---|---|---|
| Sprint 1 - Gereksinimler ve Planlama | 11–17 Kasım 2026 | Spesifikasyon, RTM, Jira planı | EP-1, EP-2; FR-01..FR-08 hikayeleri; T-01..T-05 |
| Sprint 2 - UML Tasarımı | 18–24 Kasım 2026 | Use Case, Sequence ve State Machine diyagramları | EP-3; T-06, T-07, T-18 |
| Sprint 3 - Veritabanı | 25 Kasım – 1 Aralık 2026 | ERD, şema, örnek veri, sorgular, çıktılar, negatif testler | EP-4; T-08..T-12 |
| Sprint 4 - Statik Test ve Teslim | 2–9 Aralık 2026 | Denetim, README, sunum, son kontrol, teslim | EP-5, EP-6; T-13..T-17 |

> **Not – sprint durumu:** Jira, bir sprint kapatıldığında tamamlanma tarihini kapatıldığı an olarak yazar ve bu tarih geriye alınamaz. Kayıtlar teslim günü girildiği için sprintler kapatılsaydı Takvim'de hepsi 9 Aralık'a kadar uzanacaktı. Haftalık planın Takvim'de doğru görünmesi için sprintler **Aktif** bırakılmıştır; içlerindeki işlerin durumu (Tamamlandı / Yapılacaklar) gerçek ilerlemeyi gösterir.

## Epikler

| Anahtar | Epik | Öncelik | Tahmin | Gereksinimler |
|---|---|---|---|---|
| REPAIR-1 | EP-1 Requirements Analysis | Highest | 3 gün | FR-01..08, NFR-01..03 |
| REPAIR-2 | EP-2 Project Planning (Jira) | High | 1 gün | tümü |
| REPAIR-3 | EP-3 UML System Modeling | High | 3 gün | FR-01..08, BR-01 |
| REPAIR-4 | EP-4 Database Design and Implementation | Highest | 5 gün | FR-08, NFR-01..03, BR-01 |
| REPAIR-5 | EP-5 Static Testing | High | 3 gün | tümü |
| REPAIR-6 | EP-6 Documentation and Presentation | High | 2 gün | tümü |

## Hikayeler (EP-1, Sprint 1)

| Anahtar | Hikaye | Öncelik |
|---|---|---|
| REPAIR-64 | FR-01 Müşteri olarak arızalı cihazım için servis talebi açabilmek istiyorum | High |
| REPAIR-65 | FR-02 Servis görevlisi olarak yeni bir talebi teknisyene atayabilmek istiyorum | High |
| REPAIR-66 | FR-03 Teknisyen olarak inceleme bulgularımı kaydedebilmek istiyorum | Medium |
| REPAIR-67 | FR-04 Teknisyen olarak onarım fiyat teklifi hazırlayabilmek istiyorum | High |
| REPAIR-68 | FR-05 Müşteri olarak teklifi kabul veya reddedebilmek istiyorum | Highest |
| REPAIR-69 | FR-06 Teknisyen olarak onarımı yalnızca teklif kabul edildikten sonra başlatıp tamamlayabilmek istiyorum | Highest |
| REPAIR-70 | FR-07 Servis görevlisi olarak onarılan cihazın teslimini kaydedebilmek istiyorum | Medium |
| REPAIR-71 | FR-08 Servis personeli olarak teknisyene göre açık talepleri ve karar bekleyen teklifleri listeleyebilmek istiyorum | Highest |

Her hikayenin açıklamasında gereksinim ifadesi, onu gerçekleştiren UML / DB öğeleri ve kabul kriterleri bulunur. (Jira kayıtları da Türkçedir.)

## Görevler ve alt görevler

| Anahtar | Görev | Epik | Sprint | Tahmin | Bağımlılık | Gereksinimler | Alt görevler |
|---|---|---|---|---|---|---|---|
| REPAIR-7 | T-01 Kapsam, aktörler ve varsayımlar | EP-1 | 1 | 10 dk | - | FR-01..08 | REPAIR-24, 25, 26 |
| REPAIR-8 | T-02 NFR-01..NFR-03 | EP-1 | 1 | 10 dk | T-01 | NFR-01..03 | REPAIR-27, 28, 29 |
| REPAIR-9 | T-03 Durum modeli ve BR-01..BR-07 | EP-1 | 1 | 10 dk | T-01 | FR-05, FR-06, FR-08, BR-01 | REPAIR-30, 31 |
| REPAIR-10 | T-04 İzlenebilirlik matrisi | EP-1 | 1 | 10 dk | T-01..T-03, T-05 | tümü | REPAIR-32, 33 |
| REPAIR-11 | T-05 Jira projesi, board ve sprintler | EP-2 | 1 | 20 dk | T-03 | tümü | REPAIR-34, 35, 36 |
| REPAIR-12 | T-06 Use Case diyagramı | EP-3 | 2 | 20 dk | EP-1 | FR-01..08, BR-01 | REPAIR-37, 38, 39 |
| REPAIR-13 | T-07 Sequence diyagramı | EP-3 | 2 | 25 dk | T-06 | FR-01..06, BR-01, BR-02 | REPAIR-40, 41, 42 |
| REPAIR-72 | T-18 State Machine diyagramı (ek) | EP-3 | 2 | 1 sa | T-03, T-07 | BR-01, BR-07 | - |
| REPAIR-14 | T-08 ERD | EP-4 | 3 | 15 dk | EP-1, EP-3 | FR-01..08, BR-01, BR-03 | REPAIR-43, 44 |
| REPAIR-15 | T-09 schema.sql | EP-4 | 3 | 25 dk | T-08 | FR-01..07, NFR-02/03, BR-01..07 | REPAIR-45, 46, 47, 48 |
| REPAIR-16 | T-10 seed.sql | EP-4 | 3 | 15 dk | T-09 | FR-01..07 | REPAIR-49, 50 |
| REPAIR-17 | T-11 queries.sql ve çıktılar | EP-4 | 3 | 15 dk | T-10 | FR-08, NFR-01 | REPAIR-51, 52, 53 |
| REPAIR-18 | T-12 Temiz çalıştırma ve negatif testler | EP-4 | 3 | 10 dk | T-09..T-11 | NFR-02, NFR-03 | REPAIR-54, 55 |
| REPAIR-19 | T-13 Dört ISTQB inceleme türü | EP-5 | 4 | 10 dk | EP-1, 3, 4 | tümü | - |
| REPAIR-23 | T-14 Denetim (inspection) ve bulgular | EP-5 | 4 | 20 dk | T-13 | FR-01..08, BR-01 | REPAIR-56, 57, 58, 59 |
| REPAIR-20 | T-15 README | EP-6 | 4 | 10 dk | EP-4 | FR-08, NFR-03 | - |
| REPAIR-21 | T-16 Sunum ve konuşma notları | EP-6 | 4 | 20 dk | T-11, T-14 | tümü | REPAIR-60, 61 |
| REPAIR-22 | T-17 Son kontrol ve teslim | EP-6 | 4 | 15 dk | tümü | tümü | REPAIR-62, 63 |

## Jira'da gereksinim kapsamı

| Gereksinim | Kayıtlar |
|---|---|
| FR-01 | REPAIR-64, 12 |
| FR-02 | REPAIR-65, 12, 15 |
| FR-03 | REPAIR-66, 12 |
| FR-04 | REPAIR-67, 12, 15 |
| FR-05 | REPAIR-68, 13, 41 |
| FR-06 | REPAIR-69, 13, 15, 46 |
| FR-07 | REPAIR-70, 12 |
| FR-08 | REPAIR-71, 17, 51, 52 |
| NFR-01 | REPAIR-8, 27, 17, 48 |
| NFR-02 | REPAIR-8, 28, 18, 55 |
| NFR-03 | REPAIR-8, 29, 18, 54 |

8 FR ve 3 NFR'nin tamamı temsil ediliyor (JQL kontrolü: `project = REPAIR AND labels = "FR-05"` vb.).

## Final aşaması kayıtları (29 Aralık 2026)

Yukarıdaki tablolar vize teslimini (REPAIR-1..REPAIR-72) gösterir. Final için 1 epik, 2 hikaye ve 9 görev eklendi; çalışma sırasında bulunan dört hata da kaydedildi. Kayıtlar (REPAIR-74..88) "Sprint 5 - Final" sprintindedir. Durumlar 29 Aralık 2026, 17.25 itibarıyladır. Epik ve REPAIR-84, teslim yapılınca tamamlanacak; sprint açık bırakıldı.

| Kayıt | Özet | Tür | Durum |
|---|---|---|---|
| REPAIR-73 | EP-7 Final: Uygulama, Filtreli Raporlama ve Dinamik Test | Epik | Devam ediyor |
| REPAIR-74 | FR-09 Talepleri tarih, durum ve cihaz türüne göre birlikte filtreleme | Hikaye | Tamamlandı |
| REPAIR-75 | FR-10 Rapor sonucu ve kayıt sayısı | Hikaye | Tamamlandı |
| REPAIR-76 | T-19 REST API (FR-01..FR-08) | Görev | Tamamlandı |
| REPAIR-77 | T-20 Web arayüzü (FR-01..FR-08) | Görev | Tamamlandı |
| REPAIR-78 | T-21 Filtreli rapor endpoint'i | Görev | Tamamlandı |
| REPAIR-79 | T-22 Raporlar sayfası | Görev | Tamamlandı |
| REPAIR-80 | T-23 Mevcut işlevlerin testleri, modülden önce | Görev | Tamamlandı |
| REPAIR-81 | T-24 Modül testleri ve regresyon | Görev | Tamamlandı |
| REPAIR-82 | T-25 Yeni modülün statik incelemesi | Görev | Tamamlandı |
| REPAIR-83 | T-26 Arayüz ve API entegrasyonu | Görev | Tamamlandı |
| REPAIR-84 | T-27 README, rapor, video ve teslim | Görev | Devam ediyor |
| REPAIR-85 | HATA-01 Yeni talep formu özet ekranını atlıyor (FR-01) | Hata (Görev türünde) | Tamamlandı |
| REPAIR-86 | HATA-02 Filtreli rapor ikinci cihaz türünü yok sayıyor (FR-09, SR-F03) | Hata (Görev türünde) | Tamamlandı |
| REPAIR-87 | HATA-03 Yeni Talepler listesinde arıza açıklaması görünmüyor (FR-02) | Hata (Görev türünde) | Tamamlandı |
| REPAIR-88 | HATA-04 Performans testi talep numaralarını tüketiyor (NFR-01) | Hata (Görev türünde) | Tamamlandı |

## Projenin Jira'da kurulumu (tekrarlanabilir adımlar)

1. **Proje oluşturma:** Projects → Create project → Software development → **Scrum** → Team-managed → ad ve anahtar `REPAIR`.
2. **Kayıt türleri:** Alan ayarları → Bilet türleri → **Hikaye (Story)** ekle; Epik, Görev ve Alt görev varsayılan olarak vardır.
3. **Sprintler:** Backlog → dört kez *Create sprint*; her sprintin adını, hedefini, başlangıç ve bitiş tarihini (birer hafta) düzenle.
4. **Epikler:** Create → tür Epik; açıklama, öncelik, başlangıç/bitiş tarihi gir.
5. **Hikaye / görevler:** Create → tür Hikaye veya Görev → *Parent* = epik; sorumlu, öncelik, başlangıç/bitiş tarihi, etiketler (gereksinim kimlikleri), sprint; açıklamada tahmin, bağımlılıklar ve kabul kriterleri.
6. **Alt görevler:** görevi aç → *Add sub-task*.
7. **Gereksinim bağlantısı:** `FR-01` … `NFR-03` / `BR-01` … etiketleri; JQL ile filtrele: `labels = FR-06`.
8. **Board:** Backlog → güncel sprint için *Start sprint*; kayıtları To Do → In Progress → Done olarak ilerlet; sonunda *Complete sprint*.
9. **Öğretim elemanı erişimi:** Alan ayarları → Erişim → *Kişi ekle* → öğretim elemanının e-postası, rol **Viewer**; board URL'sini gizli pencerede açarak kontrol et.

Not: Bu team-managed projede zaman takibi alanı olmadığından tahminler her kaydın açıklamasında ("Estimated duration") yazılıdır.
