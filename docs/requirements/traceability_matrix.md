# Gereksinim İzlenebilirlik Matrisi

Jira projesi: **REPAIR** (https://mcaner27.atlassian.net/jira/software/projects/REPAIR/boards/35)
UC = `docs/design/use_case_diagram.drawio` içindeki use case; SD = `docs/design/sequence_diagram.drawio` içindeki mesaj / parça.

"Uygulama testi" sütunu final aşamasında eklendi: TC-xx `docs/testing/test_cases.md` içindeki test case, `FR01_*` biçimi `backend/src/test` içindeki test adıdır.

## İşlevsel gereksinimler

| Gereksinim | Jira (hikaye / görevler) | UML öğesi | Veritabanı nesneleri | Doğrulama yöntemi | Uygulama testi |
|---|---|---|---|---|---|
| FR-01 Servis talebi açma | REPAIR-64; REPAIR-12, REPAIR-13 | UC "Submit Service Request"; SD bölüm "FR-01" (mesaj 1-4) | `service_request` (varsayılan durum NEW, `request_no` UNIQUE, `ck_request_fault`), `device`, `customer`; `trg_service_request_insert`; `usp_submit_service_request` | İnceleme; seed.sql SR-00001/00012; negatif test NT-12 | TC-01, TC-02, TC-03, TC-12, TC-24; `FR01_*`, TC-28, TC-31 |
| FR-02 Teknisyene atama | REPAIR-65; REPAIR-15 | UC "Review and Assign Request"; SD "FR-02" | `service_request.assigned_technician_id / assigned_by_id / assigned_at`, `ck_request_assignment`; `trg_service_request_status` içindeki rol kontrolleri; `usp_assign_technician` | seed.sql SR-00002; negatif test NT-10 | TC-04, TC-12; `FR02_*`, TC-28, TC-29, TC-30 |
| FR-03 İnceleme kaydı | REPAIR-66; REPAIR-15 | UC "Record Examination Findings"; SD "FR-03" | `service_request.diagnosis / examined_at`, `ck_request_examination`; `usp_record_examination` | seed.sql SR-00003 | TC-12; `FR03_*`, TC-28 |
| FR-04 Teklif hazırlama | REPAIR-67; REPAIR-15 | UC "Prepare Repair Quotation"; SD "FR-04" | `quotation` (`uq_quotation_request`, `ck_quotation_costs`, `ck_quotation_days`, hesaplanan `total_amount`); `trg_quotation_guard`; `usp_create_quotation` | seed.sql SR-00004/00005; negatif testler NT-05, NT-08, NT-11 | TC-05, TC-08, TC-12, TC-28 |
| FR-05 Müşteri kararı | REPAIR-68; REPAIR-13 | UC "Decide on Quotation" `<<include>>` "View Quotation" + Accept / Reject; SD `viewQuotation` + `alt` parçası | `quotation.decision / decided_at`, `ck_quotation_decided_at`; `trg_quotation_guard`; `usp_decide_quotation` | seed.sql SR-00006 (kabul), SR-00008 (ret); NT-06, NT-07 | TC-07, TC-09, TC-12; `FR05_*`, TC-28, TC-31, TC-32 |
| FR-06 Kabulden sonra onarım | REPAIR-69; REPAIR-13, REPAIR-15 | UC "Perform Repair" `<<include>>` "Verify Quotation Is Accepted"; SD ACCEPTED dalı + reddedilen `opt` girişimi | `repair` tablosu: `fk_repair_accepted_quotation` (quotation_id, 'ACCEPTED'), `ck_repair_only_accepted`, `ck_repair_completion`; `trg_repair_guard`; `usp_start_repair`, `usp_complete_repair` | seed.sql SR-00007, SR-00009; NT-01, NT-02, NT-03, NT-04 | TC-06, TC-12; `FR06_*`, TC-28 |
| FR-07 Cihaz teslimi | REPAIR-70; REPAIR-15 | UC "Deliver Device" | `delivery` (`uq_delivery_request`); `trg_delivery_guard`; `usp_deliver_device` | seed.sql SR-00010/00011; NT-09 | TC-10, TC-12, TC-28, TC-31 |
| FR-08 Listelemeler | REPAIR-71; REPAIR-17 | UC "List Open Requests of a Technician", UC "List Quotations Awaiting Decision" | `queries.sql` Sorgu 1, Sorgu 2; `ix_request_technician_status`, `ix_quotation_pending` | Sorgu çalıştırma; `database/outputs/query_1_output.csv`, `query_2_output.csv` | TC-13, TC-16, TC-30 |
| FR-09 Filtreli rapor (yeni modül) | REPAIR-74 | UC "View Filtered Request Report" | `service_request`, `device`, `customer`, `quotation` (okuma; şema değişmedi) | Otomatik test | TC-17, TC-18, TC-20, TC-22, TC-25, TC-26, TC-27, TC-31, TC-33 |
| FR-10 Rapor sonucu ve kayıt sayısı (yeni modül) | REPAIR-75 | UC "View Filtered Request Report" | FR-09 ile aynı | Otomatik test | TC-17, TC-19, TC-21, TC-33 |

## İşlevsel olmayan gereksinimler

| Gereksinim | Jira | UML öğesi | Veritabanı nesneleri | Doğrulama yöntemi | Uygulama testi |
|---|---|---|---|---|---|
| NFR-01 Performans (10.000 talepte ≤ 2 sn) | REPAIR-8, REPAIR-17 | - | `ix_request_technician_status`, `ix_quotation_pending` indeksleri | `tests/performance_test.sql`: 10.012 talep, Sorgu 1 = 2.505 satır, çalışma süresi 0–1 ms (+~50 ms derleme), Sorgu 2 = 0 ms → hedef karşılandı (`outputs/05_performance_test_output.txt`, `evidence/database/performance_ssms_messages.png`) | TC-16, TC-27 |
| NFR-02 Veri bütünlüğü (%100 ret) | REPAIR-8, REPAIR-18 | SD reddedilen `opt` onarım girişimi | tüm CHECK / UNIQUE / FK kısıtları ve trigger'lar | `database/tests/negative_tests.sql` (12 test) → 12/12 PASS | TC-04..TC-11 (geçersiz işlem sonrası kayıt kontrolü) |
| NFR-03 Tekrarlanabilirlik (0 hata, ≤ 60 sn) | REPAIR-8, REPAIR-18 | - | `schema.sql`, `seed.sql`, `queries.sql`, `run_all.bat` | `run_all.bat` ile temiz çalıştırma; loglar `database/outputs/` içinde | – |

## İş kuralları

| Kural | Jira | UML | Veritabanı | Doğrulama | Uygulama testi |
|---|---|---|---|---|---|
| BR-01 Kabulden önce onarım yok | REPAIR-9, REPAIR-69 | UC include; SD `alt` / `opt`; State Machine diyagramı | `repair` üzerinde bileşik FK + CHECK; `trg_repair_guard`; durum trigger'ında IN_REPAIR ön koşulu | NT-01..NT-04 | TC-06, TC-07; `BR01_*` |
| BR-02 Ret talebi kapatır | REPAIR-68 | SD REJECTED dalı | durum trigger'ında CLOSED ön koşulu | seed SR-00008, NT-02 | TC-07; `BR02_*` |
| BR-03 Talep başına bir teklif / bir onarım | REPAIR-67, REPAIR-69 | ERD 1:0..1 | `uq_quotation_request`, `uq_repair_quotation` | NT-05 | TC-08; `BR03_*` |
| BR-04 Yalnızca atanan teknisyen | REPAIR-65, REPAIR-67, REPAIR-69 | - | trigger'lardaki rol kontrolleri | NT-10, NT-11 | TC-04; `BR04_*` |
| BR-05 Karar yalnızca bir kez | REPAIR-68 | - | `trg_quotation_guard` | NT-06, NT-07 | TC-09 |
| BR-06 Teslim onarımdan sonra | REPAIR-70 | - | `trg_delivery_guard`, DELIVERED ön koşulu | NT-09 | TC-10 |
| BR-07 Yalnızca izinli geçişler | REPAIR-9 | durum modeli; State Machine diyagramı | `trg_service_request_status` içindeki geçiş tablosu | NT-04 | TC-11 |
