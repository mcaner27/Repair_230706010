# Varlık-İlişki Tasarımı (ERD)

![ERD](../../evidence/diagrams/erd.png)

Kaynaklar: `erd.drawio` (diagrams.net'te düzenlenebilir, `evidence/diagrams/erd.png` olarak dışa aktarıldı) ve `erd.puml` (PlantUML). İkisi de `database/schema.sql` ile birebir aynıdır.

## Varlıklar

| Varlık | Amaç | Temel kısıtlar | Gereksinimler |
|---|---|---|---|
| `customer` | Cihaz sahibi | PK; `phone` UNIQUE; `email` boş değilse UNIQUE (filtreli indeks) | FR-01 |
| `employee` | Servis görevlileri ve teknisyenler (A-05) | PK; `email` UNIQUE; `role` CHECK | FR-02, BR-04 |
| `device` | Müşterinin cihazı | PK; FK customer; `serial_number` UNIQUE; `device_type` CHECK | FR-01 |
| `service_request` | Bir onarım vakası ve iş akışı durumu | PK; hesaplanan UNIQUE `request_no`; FK device, teknisyen, atayan; durum CHECK (9 değer); atama / inceleme tutarlılık CHECK'leri | FR-01..FR-03, FR-08 |
| `quotation` | Fiyat teklifi ve müşteri kararı | PK; FK request UNIQUE (1:0..1); ücret / gün CHECK'leri; karar CHECK; UNIQUE (quotation_id, decision) | FR-04, FR-05 |
| `repair` | Onarım işi, yalnızca kabul edilen teklifler için | PK; quotation'a bileşik FK (quotation_id, quotation_decision); CHECK quotation_decision = 'ACCEPTED'; quotation_id UNIQUE | FR-06, BR-01 |
| `delivery` | Onarılan cihazın teslimi | PK; FK request UNIQUE (1:0..1); FK employee | FR-07, BR-06 |

## İlişkiler

| İlişki | Kardinalite | Uygulanışı |
|---|---|---|
| customer – device (sahiplik) | 1 : 0..N | `device.customer_id` NOT NULL FK |
| device – service_request | 1 : 0..N | `service_request.device_id` NOT NULL FK |
| employee (teknisyen) – service_request (atanan) | 0..1 : 0..N | `assigned_technician_id` FK (NEW iken NULL) |
| employee (servis görevlisi) – service_request (atayan) | 0..1 : 0..N | `assigned_by_id` FK |
| service_request – quotation | 1 : 0..1 | `quotation.request_id` FK + UNIQUE |
| employee – quotation (hazırlar) | 1 : 0..N | `quotation.technician_id` FK |
| quotation – repair (yetkilendirir) | 1 : 0..1, **yalnızca ACCEPTED ise** | bileşik FK + CHECK + UNIQUE |
| employee – repair (yapar) | 1 : 0..N | `repair.technician_id` FK |
| service_request – delivery | 1 : 0..1 | `delivery.request_id` FK + UNIQUE |
| employee – delivery (teslim eder) | 1 : 0..N | `delivery.delivered_by_id` FK |

## Normalizasyon (3NF)

- Her anahtar dışı öznitelik, anahtarın tamamına ve yalnızca anahtara bağlıdır.
- `service_request` tablosunda `customer_id` tutulmaz: müşteriye `device` üzerinden ulaşılır; böylece bir talep, cihazın sahibi olmayan bir müşteriyi gösteremez (geçişli bağımlılık yok).
- `quotation.total_amount` ve `service_request.request_no` **hesaplanan** sütunlardır; kaynak sütunlarıyla asla çelişemezler.
- İki roldeki çalışanlar tek bir tabloyu paylaşır (A-05); rol CHECK'i ve trigger'lar, tekrarlı kişi tabloları olmadan teknisyen ve servis görevlilerini ayırır.
- Kapsamda çoka-çok ilişki yoktur, bu yüzden ara tabloya gerek yoktur.
