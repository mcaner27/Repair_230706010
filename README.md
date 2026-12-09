# Teknik Servis ve Tamir Takip Sistemi

SE 342 – Yazılım Testi ve Doğrulama · Vize Projesi · Maltepe Üniversitesi · 2026-12-09

Müşteri arızalı bir cihaz için servis talebi açar, servis görevlisi talebi bir teknisyene atar, teknisyen cihazı inceleyip bir fiyat teklifi hazırlar, müşteri teklifi kabul eder veya reddeder. **Müşteri teklifi kabul etmeden onarım asla başlayamaz (BR-01).** Onarımdan sonra cihaz teslim edilir. Reddedilen teklif, onarım yapılmadan talebi kapatır.

## Ekip ve katkılar

| Üye | Öğrenci no | Katkı |
|---|---|---|
| Mehmet Caner Kahraman (bireysel proje) | 230706010 | Gereksinimler, Jira planı, UML, ERD, SQL uygulaması ve testleri, statik inceleme, sunum (%100) |

## Jira

- Proje: **REPAIR** – https://mcaner27.atlassian.net/jira/software/projects/REPAIR/boards/35
- 6 epik, 8 hikaye (FR-01..FR-08), 18 görev, 40 alt görev, bir haftalık 4 sprint (11 Kasım – 9 Aralık 2026; takvim, öğretim elemanının önerisiyle dört haftalık bir proje olarak modellendi, kayıtlar 9 Aralık'ta girildi).
- Her kayıt, gereksinim kimliklerini etiket olarak taşır. Ayrıntılar: [docs/jira/jira_project_plan.md](docs/jira/jira_project_plan.md)

## Veritabanı

- **Microsoft SQL Server 2022 (T-SQL)**, veritabanı adı `TechnicalServiceDB`.
- Tablolar: `customer`, `employee`, `device`, `service_request`, `quotation`, `repair`, `delivery` + 5 trigger + 8 saklı yordam (her FR için bir tane).

### Çalıştırma sırası

| # | Dosya | Amaç |
|---|---|---|
| 1 | `database/schema.sql` | Veritabanını (yoksa) ve tüm nesneleri oluşturur; boş bir örnekte güvenle tekrar çalıştırılabilir |
| 2 | `database/seed.sql` | Demo verisi – her durumu kapsayan 12 servis talebi |
| 3 | `database/queries.sql` | Sorgu 1 ve Sorgu 2 |
| 4 | `database/tests/negative_tests.sql` | NFR-02: 12 geçersiz işlem; hepsinin reddedilmesi gerekir |
| 5 | `database/tests/performance_test.sql` | NFR-01: 10.000 talep üzerinde sorgular (sonunda geri alınır) |

Tek komutla (Windows, `sqlcmd`, Windows kimlik doğrulaması):

```
cd /d D:\Repair\database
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
| Gereksinimler | [requirements_specification.md](docs/requirements/requirements_specification.md) (8 FR, 3 NFR, BR-01..07, varsayımlar), [traceability_matrix.md](docs/requirements/traceability_matrix.md) |
| Jira | [jira_project_plan.md](docs/jira/jira_project_plan.md) |
| UML | draw.io: [use_case_diagram.drawio](docs/design/use_case_diagram.drawio), [sequence_diagram.drawio](docs/design/sequence_diagram.drawio); PlantUML kaynakları: [use_case_diagram.puml](docs/design/use_case_diagram.puml), [sequence_diagram.puml](docs/design/sequence_diagram.puml); PNG/SVG `evidence/diagrams/` içinde |
| State machine (ek) | [state_machine_diagram.drawio](docs/design/state_machine_diagram.drawio) – servis talebi yaşam döngüsü, koşullar ve engellenen QUOTED → IN_REPAIR geçişi |
| ERD | [erd.md](docs/design/erd.md), [erd.drawio](docs/design/erd.drawio), [erd.puml](docs/design/erd.puml), `evidence/diagrams/erd.png` |
| Tasarım kararları | [design_decisions.md](docs/design/design_decisions.md) |
| SQL | `database/schema.sql`, `seed.sql`, `queries.sql`, `tests/`, `outputs/` |
| Statik test | [static_review_report.md](docs/testing/static_review_report.md) – 4 ISTQB inceleme türü, Denetim (Inspection), SR-F01 ve SR-F02 bulguları ve düzeltmeleri |
| Sunum | `presentation/project_presentation.pptx` (konuşma notları slaytların içinde) |

## Klasör yapısı

```
Repair/
├── README.md
├── docs/
│   ├── requirements/  requirements_specification.md, traceability_matrix.md
│   ├── design/        *.drawio (use case, sequence, state machine, ERD), *.puml kaynakları, erd.md, design_decisions.md
│   ├── testing/       static_review_report.md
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

Doküman, diyagram ve SQL taslakları için yardımcı olarak bir LLM (Claude) kullanıldı. Her çıktı yazar tarafından kontrol edildi:

- SQL, temiz bir SQL Server örneğinde çalıştırıldı (`run_all.bat`); `database/outputs/` içindeki loglar ve SSMS ekran görüntüleri kanıttır.
- BR-01 negatif testlerle doğrulandı (`tests/negative_tests.sql`, NT-01..NT-04): kabul edilmiş teklif olmadan onarım başlatma girişimlerinin hepsi veritabanı tarafından reddedildi.
- Üretilen performans testinde bir hata bulundu (yük verisinin hiçbiri ölçülen teknisyene atanmıyordu); düzeltildi ve yeniden çalıştırıldı.
- Gereksinim sayıları (8 FR / 3 NFR) ve belgeler arası tutarlılık elle denetlendi; denetim iki hatayı buldu ve düzeltti (SR-F01, SR-F02).
