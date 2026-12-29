# Teknik Servis ve Tamir Takip Sistemi

SE 342 – Yazılım Testi ve Doğrulama · Final Projesi · Maltepe Üniversitesi · 2026-12-29

Müşteri arızalı bir cihaz için servis talebi açar, servis görevlisi talebi bir teknisyene atar, teknisyen cihazı inceleyip bir fiyat teklifi hazırlar, müşteri teklifi kabul eder veya reddeder. **Müşteri teklifi kabul etmeden onarım asla başlayamaz (BR-01).** Onarımdan sonra cihaz teslim edilir. Reddedilen teklif, onarım yapılmadan talebi kapatır.

Vizede hazırlanan veritabanı ve tasarım, finalde REST API'si ve web arayüzü olan bir uygulamaya dönüştürüldü. Finalin yeni modülü **filtreli raporlama**: talepler tarih aralığı, durum ve cihaz türüne göre birlikte filtrelenir (FR-09, FR-10).

## Running the application

Gerekenler: Windows, SQL Server 2019+ (2025 ile denendi), `sqlcmd`, Java 21, Node.js 20+. SQL Server'da TCP 1433 ve karma kimlik doğrulama (SQL Server and Windows Authentication) açık olmalı.

**1. Veritabanı.** Komut İstemi'nde depo klasöründen çalıştırın. Betik tabloları silip yeniden kurar; eklediğiniz kayıtlar gider, 12 örnek talep geri gelir.

```bat
database\run_all.bat localhost
```

**2. Uygulama kullanıcısı.** SSMS'te bir kez çalıştırın ve parolayı kendiniz belirleyin:

```sql
CREATE LOGIN repair_app WITH PASSWORD = N'<parolanız>', DEFAULT_DATABASE = TechnicalServiceDB;
USE TechnicalServiceDB;
CREATE USER repair_app FOR LOGIN repair_app;
ALTER ROLE db_owner ADD MEMBER repair_app;
```

`db_owner` yalnızca yerel geliştirme içindir.

**3. Backend.** PowerShell'de depo klasöründen; değişkenler yalnızca o pencerede geçerlidir. Parolayı hiçbir dosyaya yazmayın.

```powershell
$env:REPAIR_DB_USER = "repair_app"
$env:REPAIR_DB_PASSWORD = "<parolanız>"
cd backend
.\mvnw spring-boot:run
```

- Durum: http://localhost:8080/api/health
- Swagger UI: http://localhost:8080/swagger-ui.html

**4. Arayüz.** İkinci bir PowerShell penceresinde. `VITE_USE_MOCK=false` olmazsa arayüz backend yerine sahte veriyle açılır.

```powershell
cd frontend
npm install
$env:VITE_USE_MOCK = "false"
npm run dev
```

Adres: http://localhost:5173

### Demo kullanıcıları

Şifre yoktur; giriş ekranında rol ve kullanıcı seçilir.

| Rol | Kullanıcı |
|---|---|
| Müşteri | Ali Kara |
| Servis Görevlisi | Ayşe Demir |
| Teknisyen | Emre Yılmaz |

### Demo senaryosu

1. **Ali Kara** yeni bir talep açar; özet ekranından sonra "Talebi Oluştur"a basar. Talep numarasını not edin.
2. **Ayşe Demir** yeni taleplerde "Teknisyen Ata" ile Emre Yılmaz'ı seçer.
3. **Emre Yılmaz** talebi açar, teşhisi kaydeder ve teklifi gönderir.
4. **Ali Kara** teklifi görür ve kabul eder. Reddederse talep kapanır ve onarım başlayamaz.
5. **Emre Yılmaz** onarımı başlatır ve tamamlar.
6. **Ayşe Demir** teslim bekleyenler listesinden cihazı teslim eder.
7. Çıkış yapıp takip sayfasında talep numarası ve `0532 111 00 01` ile bütün adımları görün.

Filtreli rapor, servis görevlisi ve teknisyen menüsündeki **Raporlar** sayfasındadır. API'den de denenebilir:

```powershell
curl.exe -H "X-User-Role: TECHNICIAN" -H "X-User-Id: 3" "http://localhost:8080/api/reports/requests?status=NEW&status=QUOTED&deviceType=PHONE"
```

### Testler

```powershell
cd backend
.\mvnw test
```

Entegrasyon testleri çalışan SQL Server'ı ve iki ortam değişkenini kullanır, kendi verisini siler. Arayüz testleri: `frontend` klasöründe `npm test`. Sonuçlar: [test_results.md](docs/testing/test_results.md).

Uçtan uca test, backend ve arayüz yukarıdaki gibi çalışırken başlatılır. Kendi verisini `sqlcmd` ve Windows kimlik doğrulamasıyla siler.

```powershell
cd e2e
npm install
npx playwright install chromium
npm test
```

## Ekip ve katkılar

| Üye | Öğrenci no | Katkı |
|---|---|---|
| Mehmet Caner Kahraman (bireysel proje) | 230706010 | Gereksinimler, Jira planı, UML, ERD, SQL uygulaması ve testleri, statik inceleme, web uygulaması, sunum (%100) |

## Jira

- Proje: **REPAIR** – https://mcaner27.atlassian.net/jira/software/projects/REPAIR/boards/35
- Vize: 6 epik, 8 hikaye (FR-01..FR-08), 18 görev, 40 alt görev, bir haftalık 4 sprint (11 Kasım – 9 Aralık 2026; takvim, öğretim elemanının önerisiyle dört haftalık bir proje olarak modellendi, kayıtlar 9 Aralık'ta girildi).
- Final: 1 epik, 2 hikaye (FR-09, FR-10), 9 görev ve 2 hata kaydı (REPAIR-85, REPAIR-86), "Sprint 5 - Final".
- Her kayıt, gereksinim kimliklerini etiket olarak taşır. Ayrıntılar: [docs/jira/jira_project_plan.md](docs/jira/jira_project_plan.md)

## Veritabanı

- **Microsoft SQL Server 2019+ (T-SQL)**, geliştirme ve testte 2025, veritabanı adı `TechnicalServiceDB`.
- Tablolar: `customer`, `employee`, `device`, `service_request`, `quotation`, `repair`, `delivery` + 5 trigger + 8 saklı yordam (her FR için bir tane).

### Çalıştırma sırası

| # | Dosya | Amaç |
|---|---|---|
| 1 | `database/schema.sql` | Veritabanını (yoksa) ve tüm nesneleri oluşturur; tekrar çalıştırılırsa tabloları silip yeniden kurar |
| 2 | `database/seed.sql` | Demo verisi – her durumu kapsayan 12 servis talebi |
| 3 | `database/queries.sql` | Sorgu 1 ve Sorgu 2 |
| 4 | `database/tests/negative_tests.sql` | NFR-02: 12 geçersiz işlem; hepsinin reddedilmesi gerekir |
| 5 | `database/tests/performance_test.sql` | NFR-01: 10.000 talep üzerinde sorgular (sonunda geri alınır) |

Tek komutla (Windows, `sqlcmd`, Windows kimlik doğrulaması):

```
cd /d D:\Repair_230706010\database
run_all.bat localhost        :: varsayılan örnek (MSSQLSERVER)
run_all.bat .\SQLEXPRESS     :: adlandırılmış örnek
```

Loglar ve sonuçlar `database/outputs/` klasörüne yazılır. SSMS'te dosyaları aynı sırayla açıp F5 ile de çalıştırabilirsiniz.

### Açık servis talebi durumları

Bir talep, durumu şunlardan biriyse **açık** sayılır:
`NEW`, `ASSIGNED`, `UNDER_INSPECTION`, `QUOTED`, `APPROVED`, `IN_REPAIR`, `REPAIRED`.
`DELIVERED` ve `CLOSED` (teklif reddedildi) son durumlardır ve açık **değildir**. `NEW` bir talebin henüz teknisyeni olmadığından Sorgu 1'de hiçbir zaman görünmez.

### İstenen sorgular

| Sorgu | Anlamı | Çıktı |
|---|---|---|
| Sorgu 1 | Seçilen teknisyene atanmış açık servis talepleri (`@technician_email`, demo: Emre Yılmaz) | [database/outputs/query_1_output.csv](database/outputs/query_1_output.csv) |
| Sorgu 2 | Müşteri kararı bekleyen onarım teklifleri (`decision = 'PENDING'`) | [database/outputs/query_2_output.csv](database/outputs/query_2_output.csv) |

## Kanıtlar

| Ne | Dosya |
|---|---|
| Temiz çalıştırma logları (şema, örnek veri, sorgular, testler) | `database/outputs/01_schema_log.txt` … `05_performance_test_output.txt` |
| Sorgu çıktıları (CSV) | `database/outputs/query_1_output.csv`, `query_2_output.csv` |
| Negatif testler – 12/12 reddedildi (NFR-02) | `database/outputs/negative_tests_output.csv`, `evidence/database/negative_tests_ssms.png` |
| SSMS'te sorgular | `evidence/database/queries_ssms.png` |
| 10.012 talepte performans – Sorgu 1: 0–1 ms çalışma (NFR-01, hedef ≤ 2 sn) | `evidence/database/performance_ssms_results.png`, `performance_ssms_messages.png` |
| Diyagramlar (PNG/SVG) | `evidence/diagrams/` |

## Teslim edilenler

| Alan | Dosyalar |
|---|---|
| Gereksinimler | [requirements_specification.md](docs/requirements/requirements_specification.md) (10 FR, 3 NFR, BR-01..07, varsayımlar), [traceability_matrix.md](docs/requirements/traceability_matrix.md) |
| Jira | [jira_project_plan.md](docs/jira/jira_project_plan.md) |
| UML | draw.io: [use_case_diagram.drawio](docs/design/use_case_diagram.drawio), [sequence_diagram.drawio](docs/design/sequence_diagram.drawio); PlantUML kaynakları: [use_case_diagram.puml](docs/design/use_case_diagram.puml), [sequence_diagram.puml](docs/design/sequence_diagram.puml); PNG/SVG `evidence/diagrams/` içinde |
| State machine (ek) | [state_machine_diagram.drawio](docs/design/state_machine_diagram.drawio) – servis talebi yaşam döngüsü, koşullar ve engellenen QUOTED → IN_REPAIR geçişi |
| ERD | [erd.md](docs/design/erd.md), [erd.drawio](docs/design/erd.drawio), [erd.puml](docs/design/erd.puml), `evidence/diagrams/erd.png` |
| Tasarım kararları | [design_decisions.md](docs/design/design_decisions.md) |
| SQL | `database/schema.sql`, `seed.sql`, `queries.sql`, `tests/`, `outputs/` |
| API | [api_contract.md](docs/api_contract.md), kaynak kod `backend/` |
| Arayüz | `frontend/` |
| Dinamik test | [test_cases.md](docs/testing/test_cases.md), [test_results.md](docs/testing/test_results.md) |
| Statik test (final) | [static_review_module.md](docs/testing/static_review_module.md) – yeni modülün incelemesi, SR-F03..SR-F05 |
| Statik test (vize) | [static_review_report.md](docs/testing/static_review_report.md) – 4 ISTQB inceleme türü, Denetim (Inspection), SR-F01 ve SR-F02 bulguları ve düzeltmeleri |
| Sunum | `presentation/project_presentation.pptx` (konuşma notları slaytların içinde) |

## Klasör yapısı

```
Repair_230706010/
├── README.md
├── backend/           Spring Boot API ve JUnit testleri
├── frontend/          React arayüzü ve Vitest testleri
├── e2e/               Playwright ana akış testi
├── docs/
│   ├── api_contract.md
│   ├── requirements/  requirements_specification.md, traceability_matrix.md
│   ├── design/        *.drawio (use case, sequence, state machine, ERD), *.puml kaynakları, erd.md, design_decisions.md
│   ├── testing/       static_review_report.md, static_review_module.md, test_cases.md, test_results.md, results/
│   └── jira/          jira_project_plan.md
├── database/
│   ├── schema.sql, seed.sql, queries.sql, run_all.bat
│   ├── tests/         negative_tests.sql, performance_test.sql
│   └── outputs/       query_1_output.csv, query_2_output.csv, çalıştırma logları
├── presentation/      project_presentation.pptx
└── evidence/          diagrams/, database/, jira/
```

## Varsayımlar

Gereksinim spesifikasyonunun 8. bölümüne bakınız (A-01..A-07). Bu proje bireysel olduğundan durum geçmişi özelliği kapsam dışıdır.

## Dil

Dokümanlar ve sunum Türkçedir. SQL kodu, tablo/sütun adları, durum değerleri, gereksinim kimlikleri ve diyagramlar İngilizcedir.

## LLM kullanımı ve doğrulama

Finalde backend, otomatik testler, statik inceleme ve belgeler Claude Code ile yazıldı. Arayüzün ilk sürümünü, panelleri ve Raporlar sayfasını Antigravity (Gemini) geliştirdi; ana sayfanın ve giriş sayfasının son tasarımını, renkleri ve arayüz düzeltmelerini Claude Code yaptı. Doğrulama: 80 backend testi gerçek SQL Server üzerinde, 22 arayüz testi ve 6 tarayıcı testi çalıştırıldı; her FR'nin kabul kriterleri ekranlarla karşılaştırıldı. Bu kontrollerin bulduğu dört kusur düzeltildi (REPAIR-85, REPAIR-86 ve [test_results.md](docs/testing/test_results.md) bölüm 6'daki iki kusur).

Vizede:

Doküman, diyagram ve SQL taslakları için yardımcı olarak bir LLM (Claude) kullanıldı. Çıktılar şöyle kontrol edildi:

- SQL, temiz bir SQL Server örneğinde çalıştırıldı (`run_all.bat`); `database/outputs/` içindeki loglar ve SSMS ekran görüntüleri kanıttır.
- BR-01 negatif testlerle doğrulandı (`tests/negative_tests.sql`, NT-01..NT-04): kabul edilmiş teklif olmadan onarım başlatma girişimlerinin hepsi veritabanı tarafından reddedildi.
- Üretilen performans testinde bir hata bulundu (yük verisinin hiçbiri ölçülen teknisyene atanmıyordu); düzeltildi ve yeniden çalıştırıldı.
- Gereksinim sayıları (8 FR / 3 NFR) ve belgeler arası tutarlılık elle denetlendi; denetim iki hatayı buldu ve düzeltti (SR-F01, SR-F02).
