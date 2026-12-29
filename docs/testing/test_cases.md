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

Modülün test case'leri, bölüm A'nın ilk çalıştırması kaydedildikten sonra ve modülün kodu çalıştırılmadan önce eklenir.
