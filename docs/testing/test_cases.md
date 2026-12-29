# Test Tasarımı (Dinamik Test)

SE 342 Final · Mehmet Caner Kahraman · 230706010

Beklenen sonuçlar testler çalıştırılmadan önce yazıldı. Gerçek sonuçlar ve kanıtlar [test_results.md](test_results.md) dosyasındadır.

## Ortam ve ortak ön koşullar

- SQL Server 2025, `TechnicalServiceDB`, vizedeki `schema.sql` (değiştirilmedi).
- Backend testleri Spring Boot uygulamasını gerçek veritabanına bağlı olarak çalıştırır; istekler HTTP katmanından (MockMvc) geçer.
- Her test kendi müşterisini, teknisyenlerini, servis görevlisini ve cihazını oluşturur, sonunda yalnızca bunları siler. Örnek veri (12 talep) değişmez.
- Kısaltmalar: M = müşteri, S = servis görevlisi, T1 = atanan teknisyen, T2 = başka bir teknisyen.

## A. Mevcut işlevler (yeni modülden önce ve sonra çalıştırılır)

| Test ID | Gereksinim | Tür | Ön koşul | Test verisi | Adımlar | Beklenen sonuç |
|---|---|---|---|---|---|---|
| TC-01 | FR-01 | Normal, entegrasyon | M giriş yapmış | Yeni telefon, benzersiz seri no, "Şarj olmuyor" | M yeni cihazla talep açar | 201; durum `NEW`; talep no `SR-` ile başlar; oluşturulma zamanı dolu; Türkçe karakterler bozulmaz |
| TC-02 | FR-01 | Negatif | M giriş yapmış | Açıklama: yalnızca boşluk | M talep açar | 400 `VALIDATION`, `faultDescription` alanı hatalı; talep kaydı oluşmaz |
| TC-03 | FR-01 | Sınır değer | M giriş yapmış | Açıklama 1000 ve 1001 karakter | M iki ayrı talep açar | 1000 karakter: 201. 1001 karakter: 400 `VALIDATION` |
| TC-04 | FR-02, BR-04 | Negatif | Talep `NEW` | Teknisyen yerine S'nin id'si | S talebi S'ye atar | 422 `BR-04`; talep `NEW` kalır |
| TC-05 | FR-04 | Sınır değer | Talep `UNDER_INSPECTION` | Toplam 0,00 / 0,01 TL; işçilik -0,01 TL; süre 0 / 1 gün; geçerlilik dün / bugün | T1 her değerle teklif verir | 0,00, -0,01, 0 gün ve dün: 422 `FR-04`. 0,01 TL + 1 gün + bugün: 200, durum `QUOTED` |
| TC-06 | BR-01, FR-06 | Negatif, entegrasyon | Talep `QUOTED`, karar `PENDING` | – | T1 onarımı başlatır | 409 `BR-01`; talep `QUOTED` kalır; onarım kaydı oluşmaz |
| TC-07 | BR-02, FR-05 | Normal + negatif | Talep `QUOTED` | Karar `REJECTED` | M teklifi reddeder; T1 onarımı başlatmayı dener | Durum `CLOSED`; zaman çizelgesi 5 adım; onarım 409 `BR-01` |
| TC-08 | BR-03, FR-04 | Negatif | Talebin teklifi var | İkinci teklif | T1 yeniden teklif verir | 409 `BR-03`; ilk teklifin tutarı değişmez |
| TC-09 | BR-05, FR-05 | Negatif | Teklif kabul edilmiş | Karar `REJECTED` | M ikinci kez karar verir | 409 `BR-05`; karar `ACCEPTED`, durum `APPROVED` kalır |
| TC-10 | BR-06, FR-07 | Negatif | Talep `IN_REPAIR` | Teslim alan: M | S cihazı teslim eder | 409 `BR-06`; durum `IN_REPAIR` kalır |
| TC-11 | BR-07 | Negatif | Talep `UNDER_INSPECTION` | Hedef durum `IN_REPAIR` | Veritabanında durum doğrudan değiştirilir (arayüzden bu geçiş istenemez) | Veritabanı 50010 ile reddeder; hata `BR-07` olarak çevrilir; durum değişmez |
| TC-12 | FR-01..FR-07 | Normal, uçtan uca, entegrasyon | – | 650,00 + 1450,00 TL | Talep → atama → teşhis → teklif → kabul → onarım → tamamlama → teslim | Her adım başarılı; son durum `DELIVERED`; toplam 2100,00; 8 adımın hepsinde zaman dolu |
| TC-13 | FR-08 | Normal | T1'de 1 açık + 1 kapalı talep, 1 bekleyen teklif | – | S iki listeyi ister | (a) yalnızca açık talep, (b) bekleyen teklif müşteri, cihaz ve tutarla döner; kapalı talep listede yoktur |
| TC-14 | Takip | Normal + negatif | Talep `NEW` | Doğru telefon (`+90` ve boşluklu), doğru e-posta, yanlış telefon | Giriş yapmadan takip edilir | Doğru bilgiler: 200. Yanlış telefon: 404, talebin varlığı belli edilmez |
| TC-15 | Yetki | Negatif | Talep başka müşterinin | Başlık yok; başka müşteri; yanlış rol | Talep detayı ve atama istenir | Başlıksız 401; başka müşteri 403; müşteri rolüyle atama 403 |
| TC-16 | NFR-01, FR-08 | Performans, sınır değer | 10.000 ek talep, 2.000 bekleyen teklif (test sonunda geri alınır) | – | İki liste beşer kez istenir | Her yanıt ≤ 2000 ms |

## B. Yeni modül

Bölüm A'nın ilk çalıştırması (`f90a5be`) kaydedildikten sonra, modülün kodu yazılmadan önce tasarlandı. Endpoint: `GET /api/reports/requests`.

| Test ID | Gereksinim | Tür | Ön koşul | Test verisi | Adımlar | Beklenen sonuç |
|---|---|---|---|---|---|---|
| TC-17 | FR-09, FR-10 | Normal | Aynı gün açılmış 4 talep: `NEW` telefon, `NEW` dizüstü, `ASSIGNED` telefon, başka gün `NEW` telefon | Tarih + `NEW` + `PHONE` | S üç ölçütü birlikte uygular | Yalnızca ilk talep döner; `count` = 1 |
| TC-18 | FR-09 | Sınır değer | 4 talep: 9 Mart 23:59:59, 10 Mart 00:00:00, 12 Mart 23:59:59, 13 Mart 00:00:00 (2001) | `from` = 10 Mart, `to` = 12 Mart 2001 | S tarih aralığıyla filtreler | 10 Mart 00:00:00 ve 12 Mart 23:59:59 döner (en yeni önce), diğer ikisi dönmez; `count` = 2 |
| TC-19 | FR-10 | Negatif, sınır değer | O gün açılmış talep yok | `from` = `to` = 1 Ocak 1990 | S filtreler | 200; `count` = 0; `items` = boş liste |
| TC-20 | FR-09 | Geçersiz girdi | – | `to` < `from`; tarih `2026-02-30`; durum `DONE`; cihaz türü `CAR`; tarih `9999-12-31` | S her değerle filtreler | İlk dördü 400 `VALIDATION` ve hatalı alanın adı. `to=9999-12-31` geçerli bir tarihtir: 200 |
| TC-21 | FR-10 | Entegrasyon | Talep `NEW` | Tarih + `NEW`, sonra tarih + `ASSIGNED` | Rapor alınır, talep teknisyene atanır, aynı raporlar yeniden alınır | Önce `NEW` = 1, `ASSIGNED` = 0; atamadan sonra `NEW` = 0, `ASSIGNED` = 1 |
| TC-22 | FR-09 | Negatif, yetki | – | Müşteri rolü; başlıksız istek | Rapor istenir | 403; 401 |
| TC-23 | FR-01..FR-08 | Regresyon | Bölüm A'nın aynı ön koşulları ve verileri | TC-01..TC-16 | Modül eklendikten sonra bölüm A yeniden çalıştırılır | Modülden önceki sonuçların aynısı |

## C. Entegrasyonda eklenen test

TC-24, arayüz ve API ilk kez birlikte denenirken bulunan hatadan (REPAIR-85) sonra eklendi. Düzeltmeden önce çalıştırıldı ve başarısız olduğu görüldü.

| Test ID | Gereksinim | Tür | Ön koşul | Test verisi | Adımlar | Beklenen sonuç |
|---|---|---|---|---|---|---|
| TC-24 | FR-01 | Entegrasyon (arayüz) | Müşteri (Ali Kara) giriş yapmış | Telefon, Samsung S24, arıza "Ekran kırık" | Yeni talep formunun üç adımı doldurulur, her adımda "İleri"ye basılır; sonra "Talebi Oluştur"a basılır | Üçüncü "İleri"den sonra özet ekranı açılır ve talep gönderilmez. Talep yalnızca "Talebi Oluştur"dan sonra, bir kez gönderilir |

## D. Statik incelemeden sonra eklenen testler

Yeni modülün statik incelemesindeki bulgular (SR-F03, SR-F04, SR-F05) için yazıldı ve düzeltmeden önce de çalıştırıldı ([static_review_module.md](static_review_module.md)).

| Test ID | Gereksinim | Tür | Ön koşul | Test verisi | Adımlar | Beklenen sonuç |
|---|---|---|---|---|---|---|
| TC-25 | FR-09 | Geçersiz girdi | – | `deviceType` iki kez; `deviceType=PHONE,LAPTOP` | S filtreler | 400 `VALIDATION`, `fields.deviceType` dolu |
| TC-26 | FR-09 | Sınır değer | En az bir talep | Dört parametre de boş: `from=&to=&status=&deviceType=` | S filtreler | 200; filtresiz raporla aynı `count` |
| TC-27 | NFR-01, FR-09 | Performans | 10.000 talep | Filtresiz; `QUOTED` + telefon + bitiş tarihi | Her istek 5 kez ölçülür | En yavaş yanıt 2 saniyeyi aşmaz |

## E. Uçtan uca test (Playwright)

| Test ID | Gereksinim | Tür | Ön koşul | Test verisi | Adımlar | Beklenen sonuç |
|---|---|---|---|---|---|---|
| TC-28 | FR-01..FR-07, BR-01 | Uçtan uca | Backend ve arayüz çalışıyor, sahte veri kapalı | Yeni telefon, benzersiz seri no; teklif 500,50 + 1000 TL | Tarayıcıda: talep → atama → teşhis → teklif → kabul → onarım → teslim → takip sayfası | Her adımdan sonra API'deki durum doğru; özet onaylanmadan talep gönderilmez; kabulden önce "Onarımı Başlat" düğmesi yok; takipte "Teslim Edildi" |

## F. Gereksinimlerin ekranda kontrolü

Yeni arayüz bittikten sonra her FR'nin kabul kriterleri ekranlarla tek tek karşılaştırıldı. TC-29 bu karşılaştırmada bulunan eksik için yazıldı ve düzeltmeden önce de çalıştırıldı. TC-30..TC-34, backend testlerinin görmediği ekran davranışlarını gerçek API ile dener.

| Test ID | Gereksinim | Tür | Ön koşul | Test verisi | Adımlar | Beklenen sonuç |
|---|---|---|---|---|---|---|
| TC-29 | FR-02 AC4 | Normal (arayüz) | S giriş yapmış | İki `NEW` talep | Yeni Talepler açılır | Talep no, cihaz ve arıza açıklaması görünür; en eski talep üsttedir |
| TC-30 | FR-02, FR-08 | Entegrasyon (tarayıcı) | Örnek veri | – | Yeni Talepler, atama penceresi ve Genel Bakış açılır | Satırlar ve sıraları API yanıtıyla aynı; atamada yalnızca teknisyenler var; iki listede müşteri, cihaz, tutar ve teklif tarihi sütunları var |
| TC-31 | FR-01 AC2, FR-05 AC4, FR-07 AC2, FR-09 AC4 | Negatif (tarayıcı) | Örnek veri | Boşluktan oluşan açıklama ve teslim alan adı | Formlar gönderilir; müşteri rapor adresini açar; müşteri teklifi görüntüler | Hata alanın altında çıkar ve API'ye istek gitmez; müşteri raporu göremez; teklifin beş alanı görünür |
| TC-32 | FR-05, BR-01, BR-02, BR-05 | Uçtan uca, negatif | Talep `QUOTED` | Karar: ret | M teklifi ekrandan reddeder; sonra API'den kabul ve onarım denenir | Durum `CLOSED`, karar zamanı dolu; kabul 409 `BR-05`, onarım 409 `BR-01` |
| TC-33 | FR-09, FR-10 | Normal + sınır değer (tarayıcı) | Örnek veri | 20-30 Kasım 2026 + `DELIVERED` + diğer elektronik; 1 Ocak 1990; ters tarih aralığı | T raporu filtreler | 1 kayıt (SR-00010); 0 kayıt; bitiş alanı hatalı işaretlenir. Kayıt sayısı satır sayısına eşittir |
| TC-34 | T-20 | Hata durumu (tarayıcı) | – | Kesilen istek | Liste açılır, sonra "Tekrar Dene"ye basılır | Önce hata, sonra liste görünür |
