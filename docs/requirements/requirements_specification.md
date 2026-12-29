# Gereksinim Spesifikasyonu
## Teknik Servis ve Tamir Takip Sistemi (TSRTS)

| Öğe | Değer |
|---|---|
| Ders | SE 342 – Yazılım Testi ve Doğrulama (Vize Projesi) |
| Ekip | Bireysel – Mehmet Caner Kahraman |
| Doküman sürümü | 1.3 (final aşaması; v1.0 → v1.1: FR-02, FR-05; v1.1 → v1.2: FR-09, FR-10 eklendi, web uygulaması kapsama alındı; v1.2 → v1.3: FR-09 AC3 ve NFR-01, statik inceleme SR-F03..SR-F05) |
| Tarih | 2026-12-29 (v1.1: 2026-12-09) |
| Jira projesi | REPAIR (URL için README'ye bakınız) |

---

## 1. Amaç

Teknik Servis ve Tamir Takip Sistemi, müşterinin teknik servise getirdiği arızalı bir cihazın yaşam döngüsünü kaydeder: talebin açılması, teknisyene atanması, inceleme, fiyat teklifi, müşteri kararı, onarım ve teslim. Vize kapsamı; gereksinimleri, planlamayı, tasarım modellerini, çalışan bir ilişkisel veritabanını ve statik incelemeyi içerir. Bu aşamada kullanıcı arayüzü veya çalışan bir uygulama geliştirilmez (uygulama geliştirme ve dinamik testler final kapsamındadır).

## 2. Kapsam

### 2.1 Kapsam dahilinde
- Müşterinin arızalı cihazı için servis talebi kaydı.
- Talebin servis görevlisi tarafından incelenmesi ve bir teknisyene atanması.
- Teknisyenin inceleme bulgularının kaydedilmesi.
- Atanan teknisyen tarafından onarım fiyat teklifinin hazırlanması.
- Müşterinin kabul / ret kararının kaydedilmesi.
- Onarımın başlatılması ve tamamlanması (yalnızca teklif kabul edildikten sonra).
- Onarılan cihazın müşteriye teslimi.
- İki operasyonel listeleme: teknisyene göre açık talepler, müşteri kararı bekleyen teklifler.
- *(v1.2 – final)* Yukarıdaki işlevlerin web uygulaması (REST API ve arayüz).
- *(v1.2 – final, yeni modül)* Filtreli raporlama: taleplerin tarih aralığı, durum ve cihaz türüne göre birlikte filtrelenmesi.

### 2.2 Kapsam dışında
- Şifreli kimlik doğrulama (arayüzde rol ve kullanıcı seçilir), bildirimler (SMS / e-posta), ödeme ve faturalama.
- Yedek parça stok yönetimi, garanti işlemleri, çok şubeli yapı.
- Ret sonrasında yeniden teklif verilmesi (reddedilen talep kapanır; müşteri yeni bir talep açabilir).
- Durum değişikliği geçmişi tablosu (yalnızca iki kişilik ekipler için zorunludur; bu proje bireyseldir).

## 3. Aktörler

| Aktör | Açıklama |
|---|---|
| Müşteri (Customer) | Arızalı cihazın sahibi. Talebi açar ve teklif hakkında karar verir. |
| Servis Görevlisi (Service Employee) | Ön büro personeli. Talepleri inceler, teknisyen atar ve onarılan cihazı teslim eder. |
| Teknisyen (Technician) | Cihazı inceler, teklifi hazırlar, onarımı yapar. |

## 4. Servis talebi durum modeli

| Durum | Anlamı | Açık mı? |
|---|---|---|
| `NEW` | Talep açıldı, henüz atanmadı | Evet |
| `ASSIGNED` | Bir teknisyene atandı | Evet |
| `UNDER_INSPECTION` | Teknisyen inceleme bulgularını kaydetti | Evet |
| `QUOTED` | Teklif verildi, müşteri kararı bekleniyor | Evet |
| `APPROVED` | Müşteri teklifi kabul etti; onarım başlayabilir | Evet |
| `IN_REPAIR` | Onarım sürüyor | Evet |
| `REPAIRED` | Onarım tamamlandı, teslim bekleniyor | Evet |
| `DELIVERED` | Cihaz müşteriye teslim edildi | **Hayır (son durum)** |
| `CLOSED` | Müşteri teklifi reddetti; onarım yapılmadı | **Hayır (son durum)** |

İzin verilen geçişler:
`NEW → ASSIGNED → UNDER_INSPECTION → QUOTED → APPROVED → IN_REPAIR → REPAIRED → DELIVERED` ve `QUOTED → CLOSED` (ret).

## 5. İşlevsel gereksinimler

| Kimlik | Gereksinim | Kabul kriterleri |
|---|---|---|
| **FR-01** | Sistem, müşterinin tek bir cihaz için servis talebi açmasına izin vermelidir; cihaz bilgisi (tür, marka, model, seri numarası) ve arıza açıklaması kaydedilir; talep benzersiz bir talep numarası, oluşturulma zamanı ve `NEW` durumu ile saklanır. | AC1: Yeni talebin durumu `NEW`'dir ve oluşturulma zamanı boş değildir. AC2: Arıza açıklaması veya cihazı olmayan talep reddedilir. AC3: Her talep benzersiz bir talep numarası alır. |
| **FR-02** | Sistem, servis görevlisinin `NEW` durumundaki taleplerin listesini (talep no, cihaz, arıza açıklaması, en eski önce) incelemesine ve `NEW` durumundaki bir talebi tam olarak bir teknisyene atamasına izin vermelidir; atamada teknisyen, atayan görevli ve atama zamanı kaydedilir ve durum `ASSIGNED` olur. *(v1.1 – inceleme adımı eklendi, bkz. statik inceleme bulgusu SR-F01)* | AC1: Yalnızca `TECHNICIAN` rolündeki çalışanlar atanabilir. AC2: Atama sonrası durum `ASSIGNED`'dır; teknisyen, atayan görevli ve zaman boş değildir. AC3: `NEW` dışındaki bir talep (yeniden) atanamaz. AC4: İnceleme listesi yalnızca `NEW` talepleri, en eski önce gösterir. |
| **FR-03** | Sistem, atanan teknisyenin `ASSIGNED` durumundaki bir talep için inceleme bulgularını (teşhis) kaydetmesine izin vermeli ve durumu `UNDER_INSPECTION` yapmalıdır. | AC1: Bulgular inceleme zamanıyla birlikte saklanır. AC2: Durum `UNDER_INSPECTION` olur. |
| **FR-04** | Sistem, atanan teknisyenin `UNDER_INSPECTION` durumundaki bir talep için tek bir onarım teklifi oluşturmasına izin vermelidir; teklif işçilik ve parça ücreti (her biri ≥ 0, toplam > 0, TL), gün cinsinden tahmini onarım süresi (≥ 1) ve geçerlilik tarihi içerir; teklif `PENDING` kararıyla oluşturulur ve talep durumu `QUOTED` olur. | AC1: Negatif ücret veya sıfır toplam reddedilir. AC2: Bir talebin en fazla bir teklifi olabilir. AC3: Teklifi talebe atanan teknisyen oluşturur. AC4: Talep durumu `QUOTED` olur. |
| **FR-05** | Sistem, müşterinin talebine ait `PENDING` teklifi (işçilik, parça, toplam tutar, tahmini süre, geçerlilik tarihi) görüntülemesine ve teklifi tam olarak bir kez kabul veya reddetmesine izin vermelidir; karar ve karar zamanı kaydedilir. Kabul talep durumunu `APPROVED`, ret ise `CLOSED` yapar. *(v1.1 – görüntüleme adımı eklendi, bkz. statik inceleme bulgusu SR-F02)* | AC1: Karar `ACCEPTED` veya `REJECTED`'dır ve karar zamanı boş değildir. AC2: Karar verilmiş bir teklif için tekrar karar verilemez. AC3: Kabul → `APPROVED`; Ret → `CLOSED`. AC4: Müşteri karar vermeden önce teklifin beş alanını da görür. |
| **FR-06** | Sistem, atanan teknisyenin yalnızca teklifi `ACCEPTED` olan (durumu `APPROVED`) bir talep için onarımı başlatmasına izin vermelidir; başlama zamanı kaydedilir ve durum `IN_REPAIR` olur; ardından teknisyen tamamlanmayı (tamamlanma zamanı, yapılan iş) kaydeder ve durum `REPAIRED` olur. | AC1: `PENDING` veya `REJECTED` bir teklif için onarım başlatma girişimi veritabanı tarafından reddedilir. AC2: Bir talebin en fazla bir onarım kaydı vardır. AC3: Tamamlanma zamanı başlama zamanından önce olamaz. |
| **FR-07** | Sistem, servis görevlisinin `REPAIRED` durumundaki bir talebin cihaz teslimini kaydetmesine izin vermelidir; teslim zamanı, teslim eden görevli ve cihazı teslim alan kişinin adı kaydedilir ve durum `DELIVERED` olur. | AC1: Talep `REPAIRED` değilse teslim reddedilir. AC2: Teslim zamanı, görevli ve teslim alan kişi boş değildir. |
| **FR-08** | Sistem iki listeleme sunmalıdır: (a) seçilen teknisyene atanmış açık servis talepleri (durumlar `NEW`…`REPAIRED`, bkz. §4) ve (b) müşteri kararı bekleyen `PENDING` teklifler; her biri müşteri, cihaz, tutar ve teklif tarihiyle. | AC1: (a) listesi yalnızca seçilen teknisyenin açık durumdaki taleplerini döndürür. AC2: (b) listesi yalnızca `PENDING` teklifleri döndürür. AC3: Her iki liste de örnek veriyle boş olmayan, doğru sonuçlar döndürür. |

### 5.1 Yeni modül: Filtreli raporlama (v1.2)

| Kimlik | Gereksinim | Kabul kriterleri |
|---|---|---|
| **FR-09** | Sistem, servis görevlisi ve teknisyenin servis taleplerini açılış tarihi aralığı (başlangıç, bitiş), durum (bir veya daha fazla) ve cihaz türüne göre **birlikte** filtrelemesine izin vermelidir. Her ölçüt isteğe bağlıdır. | AC1: Birden fazla ölçüt verildiğinde yalnızca hepsini sağlayan talepler döner. AC2: Başlangıç ve bitiş günleri aralığa dahildir. AC3: Bitiş tarihi başlangıçtan önceyse veya bir değer geçersizse istek reddedilir ve hangi alanın hatalı olduğu bildirilir. Birden fazla cihaz türü verilmesi de geçersizdir; boş bırakılan ölçüt uygulanmaz. AC4: Müşteri rolü rapora erişemez. |
| **FR-10** | Sistem, filtre sonucunda eşleşen taleplerin listesini (en yeni önce) ve kayıt sayısını göstermelidir. Eşleşme yoksa boş liste ve **0** gösterilir. Sonuç her istekte güncel veriden hesaplanır. | AC1: Gösterilen sayı listedeki kayıt sayısına eşittir. AC2: Eşleşme yoksa hata değil, boş liste ve 0 döner. AC3: Talebin durumu değiştikten sonra aynı filtre güncel sonucu verir. |

## 6. İşlevsel olmayan gereksinimler

| Kimlik | Kategori | Gereksinim | Ölçüm / doğrulama |
|---|---|---|---|
| **NFR-01** | Performans | FR-08'deki iki listeleme sorgusunun ve FR-09'daki filtreli raporun her biri, Microsoft SQL Server 2019 veya üzeri (Express sürüm kabul edilir) üzerinde **10.000 servis talebi** içeren veri setinde **≤ 2 saniyede** tamamlanmalıdır. | Test verisi yüklenir, her sorgu `SET STATISTICS TIME ON` ile çalıştırılır, geçen süre kaydedilir. |
| **NFR-02** | Veri bütünlüğü | Negatif test betiğindeki geçersiz işlemlerin (kabul edilmemiş teklifle onarım, ikinci teklif, ikinci karar, negatif ücret, onarım bitmeden teslim, teknisyen olmayan birine atama) **%100'ü** veritabanı kısıtları veya trigger'larca reddedilmeli; **0** geçersiz satır kalmalıdır. | Negatif test bloğu çalıştırılır, reddedilen ifadeler sayılır (beklenen: tümü) ve geçersiz satır olmadığı doğrulanır. |
| **NFR-03** | Tekrarlanabilirlik | `schema.sql`, `seed.sql` ve `queries.sql`, bu sırayla **boş** bir SQL Server örneğinde çalıştırıldığında toplam **≤ 60 saniyede** **0 hata** ile tamamlanmalıdır. | Üç betik temiz bir örnekte SSMS / `sqlcmd` ile çalıştırılır; mesaj logu ve süre kaydedilir. |

## 7. İş kuralları

| Kimlik | Kural | Uygulandığı yer |
|---|---|---|
| **BR-01** | **Müşteri teklifi kabul etmeden onarım asla başlayamaz.** | FR-06; `repair` tablosu teklife yalnızca `ACCEPTED` teklifleri kabul eden bileşik bir FK ile bağlanır; durum geçişi trigger'ı. |
| BR-02 | Reddedilen teklif servis talebini kapatır; onarım yapılmaz. | FR-05; trigger; BR-01 kısıtı. |
| BR-03 | Bir servis talebinin en fazla bir teklifi ve en fazla bir onarımı olur. | FR-04, FR-06; `UNIQUE` kısıtları. |
| BR-04 | Talebe yalnızca `TECHNICIAN` rolündeki bir çalışan atanabilir; teklifi hazırlayan ve onarımı yapan, talebe atanan teknisyen olmalıdır. | FR-02, FR-04, FR-06; CHECK / trigger. |
| BR-05 | Teklif kararı yalnızca bir kez verilebilir (`PENDING` → `ACCEPTED` veya `REJECTED`). | FR-05; trigger. |
| BR-06 | Cihaz yalnızca onarım tamamlandıktan sonra teslim edilebilir. | FR-07; trigger. |
| BR-07 | Servis talebi durum değişiklikleri yalnızca §4'teki geçişleri izler. | Durum geçişi trigger'ı. |

## 8. Varsayımlar

| Kimlik | Varsayım |
|---|---|
| A-01 | Müşteriler servis ön bürosunda kaydedilir; müşterinin kendi kendine kaydı ve girişi kapsam dışıdır. |
| A-02 | Bir servis talebi tam olarak bir cihazla ilgilidir; bir cihaz zaman içinde birden fazla talepte yer alabilir. |
| A-03 | Tüm fiyatlar Türk Lirası (TL) cinsindendir; vergiler teklif tutarına dahildir. |
| A-04 | Ret sonrasında talep kapanır; müşteri fikrini değiştirirse yeni bir talep açar. |
| A-05 | Servis görevlileri ve teknisyenler, `role` sütunuyla ayrılan tek bir `employee` tablosunda tutulur. |
| A-06 | Teklif geçerlilik tarihi bilgi amaçlı kaydedilir; otomatik süre dolumu kapsam dışıdır. |
| A-07 | Veritabanı Microsoft SQL Server 2019+'dır (öğrencinin önceki projesinde kullanılan ve yerelde kurulu olan ortam). |
