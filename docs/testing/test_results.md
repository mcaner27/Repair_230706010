# Test Sonuçları (Dinamik Test)

SE 342 Final · Mehmet Caner Kahraman · 230706010

Test tasarımı ve beklenen sonuçlar: [test_cases.md](test_cases.md)

## 1. Çalıştırmalar

| # | Ne zaman | Commit | Test | PASS | FAIL | BLOCKED | Çıktı |
|---|---|---|---|---|---|---|---|
| 1 | Yeni modülden önce | `f90a5be` | 64 | 64 | 0 | 0 | [01_baseline_before_module.txt](results/01_baseline_before_module.txt) |
| 2 | Yeni modülden sonra (regresyon + modül) | `265d5da` | 75 | 75 | 0 | 0 | [02_regression_after_module.txt](results/02_regression_after_module.txt) |
| 3 | Statik incelemedeki düzeltmeden sonra | `c125dd5` | 79 | 79 | 0 | 0 | [03_after_static_review.txt](results/03_after_static_review.txt) |

Komut: `backend` klasöründe `./mvnw test`. Ortam: Java 21, Spring Boot 3.5.16, SQL Server 2025 (`localhost`). Üçüncü çalıştırmada birim (37) ve entegrasyon (42) testleri iki ayrı komutla aynı anda çalıştırıldı.
Çalıştırmadan önce ve sonra örnek veri sayıldı: 8 müşteri, 12 cihaz, 12 talep; değişmedi.

## 2. Test case sonuçları

| Test ID | Gerçek sonuç | Modülden önce | Modülden sonra | Kanıt (test) | Jira hata |
|---|---|---|---|---|---|
| TC-01 | 201; durum `NEW`; numara `SR-` ile başladı; "ığüşöç" aynen saklandı | PASS | PASS | `WorkflowIntegrationTest.TC01` | – |
| TC-02 | 400 `VALIDATION`, `faultDescription` hatalı; kayıt sayısı 0 | PASS | PASS | `WorkflowIntegrationTest.TC02` | – |
| TC-03 | 1000 karakter 201; 1001 karakter 400; toplam 1 kayıt | PASS | PASS | `WorkflowIntegrationTest.TC03` | – |
| TC-04 | 422 `BR-04`; durum `NEW` | PASS | PASS | `BusinessRuleIntegrationTest.TC04` | – |
| TC-05 | Dört geçersiz değer 422 `FR-04`; 0,01 TL + 1 gün + bugün 200 `QUOTED` | PASS | PASS | `WorkflowIntegrationTest.TC05` | – |
| TC-06 | 409 `BR-01`; durum `QUOTED`; onarım kaydı 0 | PASS | PASS | `BusinessRuleIntegrationTest.TC06` | – |
| TC-07 | `CLOSED`, 5 adım; onarım 409 `BR-01`; onarım kaydı 0 | PASS | PASS | `BusinessRuleIntegrationTest.TC07` | – |
| TC-08 | 409 `BR-03`; teklif toplamı 2100,00 kaldı | PASS | PASS | `BusinessRuleIntegrationTest.TC08` | – |
| TC-09 | 409 `BR-05`; karar `ACCEPTED`, durum `APPROVED` | PASS | PASS | `BusinessRuleIntegrationTest.TC09` | – |
| TC-10 | 409 `BR-06`; durum `IN_REPAIR` | PASS | PASS | `BusinessRuleIntegrationTest.TC10` | – |
| TC-11 | Veritabanı reddetti, `BR-07`; durum `UNDER_INSPECTION` | PASS | PASS | `BusinessRuleIntegrationTest.TC11` | – |
| TC-12 | `DELIVERED`; toplam 2100,00; 8 adımın hepsinde zaman dolu | PASS | PASS | `WorkflowIntegrationTest.TC12` | – |
| TC-13 | (a) 1 satır, yalnızca açık talep; (b) bekleyen teklif var, reddedilen yok | PASS | PASS | `QueryIntegrationTest.TC13` | – |
| TC-14 | Üç doğru biçim 200; yanlış telefon ve olmayan numara aynı 404 mesajı | PASS | PASS | `QueryIntegrationTest.TC14` | – |
| TC-15 | 401 / 403 / 403; durum `NEW` kaldı | PASS | PASS | `QueryIntegrationTest.TC15` | – |
| TC-16 | Önce: 5 ölçümün en yavaşı: açık talepler 357 ms, bekleyen teklifler 150 ms. Sonra: 389 ms, 223 ms | PASS | PASS | `PerformanceIntegrationTest.TC16` | – |
| TC-17 | Yalnızca beklenen talep; `count` = 1. İki durum birlikte seçilince 2 talep | – | PASS | `FilteredReportIntegrationTest.TC17` | – |
| TC-18 | İlk günün ilk saniyesi ve son günün son saniyesi döndü, 1 saniye dışındakiler dönmedi; `count` = 2 | – | PASS | `FilteredReportIntegrationTest.TC18` | – |
| TC-19 | 200; `count` = 0; `items` = `[]` | – | PASS | `FilteredReportIntegrationTest.TC19` | – |
| TC-20 | Geçersiz değerler 400 `VALIDATION`, hatalı alan bildirildi; `9999-12-31` 200 | – | PASS | `FilteredReportIntegrationTest.TC20` | – |
| TC-21 | `NEW` 1 → 0, `ASSIGNED` 0 → 1 | – | PASS | `FilteredReportIntegrationTest.TC21` | – |
| TC-22 | 403; 401; teknisyen 200 | – | PASS | `FilteredReportIntegrationTest.TC22` | – |
| TC-23 | Modülden önceki 64 otomatik testin 64'ü aynı sonucu verdi (TC-01..TC-16 dahil) | – | PASS | `02_regression_after_module.txt` | – |

Statik incelemeden sonra eklenen testler. "Önce" sütunu yeni testlerin düzeltilmemiş kodla sonucudur:

| Test ID | Gerçek sonuç | Düzeltmeden önce | Düzeltmeden sonra | Kanıt (test) | Bulgu |
|---|---|---|---|---|---|
| TC-25 | Önce: `deviceType` iki kez verilince 200, ikinci değer yok sayıldı. Sonra: 400, `fields.deviceType` dolu | FAIL | PASS | `FilteredReportIntegrationTest.TC25` | SR-F03, REPAIR-86 |
| TC-26 | Boş parametrelerle ve filtresiz istekte aynı `count` | PASS | PASS | `FilteredReportIntegrationTest.TC26` | SR-F05 |
| TC-27 | 5 ölçümün en yavaşı. Önce: filtresiz 483 ms, filtreli 120 ms. Sonra: 797 ms, 203 ms (birim testleriyle aynı anda çalıştı) | PASS | PASS | `PerformanceIntegrationTest.TC27` | SR-F04 |

## 3. Bütün otomatik testler

"n veri" yazan testler aynı kontrolü n farklı girdiyle çalıştırır; toplam sayıya her girdi ayrı test olarak girer.

| Test | FR/BR/NFR | Jira | Sonuç |
|---|---|---|---|
| **FilteredReportIntegrationTest** | | | |
| `TC17_FR09_FR10_allCriteriaAreAppliedTogether` | FR-09, FR-10 | REPAIR-74, REPAIR-75 | PASS |
| `TC18_FR09_dateRangeBoundaries` | FR-09 | REPAIR-74 | PASS |
| `TC19_FR10_noMatchReturnsEmptyListAndZero` | FR-10 | REPAIR-75 | PASS |
| `TC20_FR09_invalidFilterIsRejected` (5 veri) | FR-09 | REPAIR-74 | PASS |
| `TC20_FR09_lastSupportedDateIsAccepted` | FR-09 | REPAIR-74 | PASS |
| `TC21_FR10_reportFollowsStatusChange` | FR-10 | REPAIR-75 | PASS |
| `TC22_FR09_reportIsForStaffOnly` | FR-09 | REPAIR-74 | PASS |
| `TC25_FR09_secondDeviceTypeIsRejected` (2 veri) | FR-09 | REPAIR-74, REPAIR-82 | PASS |
| `TC26_FR09_emptyParametersAreNotApplied` | FR-09 | REPAIR-74, REPAIR-82 | PASS |
| **WorkflowIntegrationTest** | | | |
| `FR01_duplicateSerialNumberIsRejected` | FR-01 | REPAIR-64 | PASS |
| `FR02_assignedRequestCannotBeReassigned` | FR-02 | REPAIR-65 | PASS |
| `FR02_reviewListShowsOnlyNewRequestsOldestFirst` | FR-02 | REPAIR-65 | PASS |
| `FR03_otherTechnicianCannotRecordExamination` | FR-03 | REPAIR-66 | PASS |
| `FR05_otherCustomerCannotDecide` | FR-05 | REPAIR-68 | PASS |
| `FR06_otherTechnicianCannotCompleteRepair` | FR-06 | REPAIR-69 | PASS |
| `TC01_FR01_newRequestIsStoredAsNew` | FR-01 | REPAIR-64 | PASS |
| `TC02_FR01_blankFaultDescriptionIsRejected` | FR-01 | REPAIR-64 | PASS |
| `TC03_FR01_faultDescriptionLengthBoundary` | FR-01 | REPAIR-64 | PASS |
| `TC05_FR04_quotationBoundaries` | FR-04 | REPAIR-67 | PASS |
| `TC12_FR01toFR07_completeWorkflowEndsDelivered` | FR-01..FR-07 | REPAIR-64..70 | PASS |
| **BusinessRuleIntegrationTest** | | | |
| `BR02_requestCannotBeClosedWithoutRejection` | BR-02 | REPAIR-68 | PASS |
| `BR03_secondRepairIsRejected` | BR-03 | REPAIR-67, REPAIR-69 | PASS |
| `BR04_otherTechnicianCannotQuoteOrRepair` | BR-04 | REPAIR-65, REPAIR-67, REPAIR-69 | PASS |
| `TC04_BR04_serviceEmployeeCannotBeAssignedAsTechnician` | BR-04 | REPAIR-65, REPAIR-67, REPAIR-69 | PASS |
| `TC06_BR01_repairCannotStartWithoutAcceptedQuotation` | BR-01 | REPAIR-69 | PASS |
| `TC07_BR02_rejectedQuotationClosesRequestWithoutRepair` | BR-02 | REPAIR-68 | PASS |
| `TC08_BR03_secondQuotationIsRejected` | BR-03 | REPAIR-67, REPAIR-69 | PASS |
| `TC09_BR05_secondDecisionIsRejected` | BR-05 | REPAIR-68 | PASS |
| `TC10_BR06_deviceCannotBeDeliveredBeforeRepairIsCompleted` | BR-06 | REPAIR-70 | PASS |
| `TC11_BR07_statusCannotBeSkipped` | BR-07 | REPAIR-9 | PASS |
| **QueryIntegrationTest** | | | |
| `DASH_newRequestIsCounted` | Dashboard | – | PASS |
| `LIST_scopeDependsOnRole` | FR-02, FR-08 | REPAIR-65, REPAIR-71 | PASS |
| `TC13_FR08_listsShowOnlyOpenRequestsAndPendingQuotations` | FR-08 | REPAIR-71 | PASS |
| `TC14_TRACK_requestIsShownOnlyWithMatchingContact` | Takip | – | PASS |
| `TC15_AUTH_accessIsCheckedByIdentityOwnerAndRole` | Yetki | – | PASS |
| **PerformanceIntegrationTest** | | | |
| `TC16_NFR01_FR08_listsAnswerWithinTwoSeconds` | NFR-01, FR-08 | REPAIR-8, REPAIR-71 | PASS |
| `TC27_NFR01_FR09_filteredReportAnswersWithinTwoSeconds` | NFR-01, FR-09 | REPAIR-74, REPAIR-82 | PASS |
| **WorkflowServiceTest** | | | |
| `BR01_repairWithoutQuotationIsRejected` | BR-01 | REPAIR-69 | PASS |
| `BR04_FR06_otherTechnicianCannotComplete` | BR-04, FR-06 | REPAIR-65, REPAIR-67, REPAIR-69 | PASS |
| `FR01_deviceIsRequiredExactlyOnce` | FR-01 | REPAIR-64 | PASS |
| `FR01_foreignDeviceIsForbidden` | FR-01 | REPAIR-64 | PASS |
| `FR02_assignmentCallsProcedureThenReloads` | FR-02 | REPAIR-65 | PASS |
| `FR02_unknownRequestOrTechnicianIsNotFound` | FR-02 | REPAIR-65 | PASS |
| `FR05_onlyOwnerCanDecide` | FR-05 | REPAIR-68 | PASS |
| `FR06_repairMustBeStartedBeforeCompletion` | FR-06 | REPAIR-69 | PASS |
| **TimelineTest** | | | |
| `BR02_rejectedRequestEndsWithClosed` | BR-02 | REPAIR-68 | PASS |
| `BR07_newRequestShowsUpcomingSteps` | BR-07 | REPAIR-9 | PASS |
| **ContactMatcherTest** | | | |
| `TRACK_contactFormats` (9 veri) | Takip | – | PASS |
| `TRACK_customerWithoutEmail` (3 veri) | Takip | – | PASS |
| **SqlErrorTranslatorTest** | | | |
| `BR_constraintErrorsAreRecognisedByName` (5 veri) | BR-01..BR-07 | – | PASS |
| `BR_triggerErrorsKeepTheirRule` (9 veri) | BR-01..BR-07 | – | PASS |
| `SQL_unknownErrorsAreNotTranslated` | Hata yönetimi | – | PASS |

## 4. Bulunan hata: REPAIR-85

Arayüz gerçek API ile ilk kez denendiğinde bulundu. Yeni talep formunda üçüncü "İleri" tıklaması, özet ekranı onaylanmadan talebi oluşturuyordu.

| | Düzeltmeden önce | Düzeltmeden sonra |
|---|---|---|
| Tarayıcıda onaydan önce gönderilen istek | 1 | 0 |
| "Talebi Oluştur"dan sonra gönderilen istek | – | 1 |
| TC-24 (`frontend/src/test/NewRequestSummary.test.tsx`) | FAIL | PASS |
| Bütün arayüz testleri | – | 17/17 PASS |
| Görüntü | [önce](results/REPAIR-85_before_fix.png) | [sonra](results/REPAIR-85_after_fix.png) |

**Neden:** React iki düğme için aynı öğeyi kullanıyordu; "İleri" tıklaması sırasında öğe gönder düğmesine dönüştüğü için tarayıcı formu gönderiyordu. **Düzeltme:** `NewRequestPage.tsx` içindeki iki düğmeye ayrı `key` verildi.

jsdom bu davranışı taklit etmediğinden TC-24, düğmenin yeniden kullanılmadığını kontrol eder. Davranışın kendisi tarayıcıda (Chromium) denendi.

## 5. Uçtan uca test

| Test ID | Gerçek sonuç | Sonuç | Sürüm | Kanıt (test) |
|---|---|---|---|---|
| TC-28 | Talep `NEW` durumundan `DELIVERED` durumuna geldi; özet onayından önce istek gönderilmedi; takip sayfası teslimi gösterdi (19,2 sn) | PASS | Arayüzün ilk sürümü (`d2916ce`), Chromium | `e2e/tests/main-flow.spec.js` |

Test kendi talebini ve cihazını sonunda siler; örnek veri 12 talep olarak kaldı.

## 6. Kapsam sınırları

- Entegrasyon testleri HTTP katmanını MockMvc ile çağırır; ağ gecikmesi ve tarayıcı bu ölçümde yoktur.
- BR-02 ve BR-07'nin doğrudan durum değişikliği testleri SQL ile yapılır, çünkü API durum seçmeye izin vermez.
- Aynı anda çok kullanıcı ile yük testi yapılmadı.
- Giriş şifresizdir (kapsam kararı). Başlıkları elle değiştiren biri başka kullanıcı gibi davranabilir.
