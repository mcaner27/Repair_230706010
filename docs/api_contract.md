# API Kontratı – Teknik Servis ve Tamir Takip Sistemi

Sürüm 1.2 · 2026-12-29 (1.1: 7.4 filtreli rapor eklendi; 1.2: 7.4'te boş ve tekrarlanan parametreler açıklandı; diğer endpoint'ler değişmedi) · Backend ve frontend için tek kaynak bu dosyadır.

- Temel adres: `http://localhost:8080/api`
- Swagger UI: `http://localhost:8080/swagger-ui.html`
- İzin verilen frontend adresi (CORS): `http://localhost:5173`
- Gövde biçimi: `application/json; charset=utf-8`. Alan adları camelCase.

## 1. Genel kurallar

### 1.1 Kimlik başlıkları

Şifre ve token yoktur. Giriş ekranında rol ve kullanıcı seçilir, sonraki her istekte iki başlık gönderilir:

| Başlık | Değer |
|---|---|
| `X-User-Id` | Seçilen kullanıcının `id` değeri (müşteride `customer_id`, çalışanda `employee_id`) |
| `X-User-Role` | `CUSTOMER`, `SERVICE_EMPLOYEE` veya `TECHNICIAN` |

Müşteri ve çalışan id'leri ayrı tablolardan gelir ve çakışabilir; kullanıcıyı `role` + `id` ikilisi belirler.

Başlık istemeyen (herkese açık) endpoint'ler: `GET /health`, `GET /users`, `POST /track`.

### 1.2 Veri tipleri

| Tür | Biçim | Örnek |
|---|---|---|
| Tarih-saat | ISO 8601, yerel saat, saat dilimi yok | `"2026-12-02T16:00:00"` |
| Tarih | `YYYY-MM-DD` | `"2026-12-16"` |
| Para | JSON sayısı, TL, en fazla 2 ondalık | `2100.00` |

Değeri olmayan alanlar yanıttan çıkarılmaz, `null` döner. Boş listeler `[]` döner.

### 1.3 Talep durumları

| Kod | Türkçe karşılık | Açık mı? |
|---|---|---|
| `NEW` | Yeni | Evet |
| `ASSIGNED` | Teknisyene Atandı | Evet |
| `UNDER_INSPECTION` | İnceleniyor | Evet |
| `QUOTED` | Teklif Verildi | Evet |
| `APPROVED` | Teklif Onaylandı | Evet |
| `IN_REPAIR` | Onarımda | Evet |
| `REPAIRED` | Onarım Tamamlandı | Evet |
| `DELIVERED` | Teslim Edildi | Hayır (son durum) |
| `CLOSED` | Kapatıldı (Teklif Reddedildi) | Hayır (son durum) |

Geçişler: `NEW → ASSIGNED → UNDER_INSPECTION → QUOTED → APPROVED → IN_REPAIR → REPAIRED → DELIVERED` ve `QUOTED → CLOSED`.

### 1.4 Diğer sabit listeler

| Teklif kararı | Türkçe |
|---|---|
| `PENDING` | Karar Bekleniyor |
| `ACCEPTED` | Kabul Edildi |
| `REJECTED` | Reddedildi |

| Cihaz türü | Türkçe |
|---|---|
| `PHONE` | Telefon |
| `LAPTOP` | Dizüstü Bilgisayar |
| `TABLET` | Tablet |
| `DESKTOP` | Masaüstü Bilgisayar |
| `TV` | Televizyon |
| `OTHER` | Diğer Elektronik |

Yalnızca elektronik cihazlar kabul edilir. Veritabanı kısıtı vizeden kalan `APPLIANCE` değerine de izin verir; API bu değeri 400 ile reddeder.

### 1.5 Hata biçimi

Bütün hatalar aynı gövdeyle döner. `message` Türkçedir ve kullanıcıya doğrudan gösterilebilir.

```json
{
  "code": "BR-01",
  "message": "Müşteri teklifi kabul etmeden onarım başlatılamaz.",
  "fields": null
}
```

`fields` yalnızca `VALIDATION` hatasında doludur:

```json
{
  "code": "VALIDATION",
  "message": "Gönderilen bilgiler geçersiz.",
  "fields": { "faultDescription": "Arıza açıklaması boş olamaz." }
}
```

| HTTP | `code` | Ne zaman |
|---|---|---|
| 400 | `VALIDATION` | Zorunlu alan eksik, metin çok uzun veya JSON/parametre okunamıyor |
| 401 | `UNAUTHENTICATED` | Kimlik başlığı eksik/geçersiz veya kullanıcı bulunamadı |
| 403 | `FORBIDDEN` | Rol bu işlem için yetkili değil veya kayıt bu kullanıcıya ait değil |
| 404 | `NOT_FOUND` | Kayıt yok |
| 409 | `BR-xx` / `FR-xx` | İşlem talebin şu anki durumuyla çelişiyor |
| 422 | `BR-xx` / `FR-xx` | Değer iş kuralına uymuyor |
| 500 | `INTERNAL` | Beklenmeyen hata |

Sık görülecek iş kuralı hataları:

| HTTP | `code` | Durum |
|---|---|---|
| 409 | `BR-01` | Teklif kabul edilmeden onarım başlatma |
| 409 | `BR-03` | Aynı talebe ikinci teklif veya ikinci onarım |
| 422 | `BR-04` | Teknisyen olmayan birine atama; atanmamış teknisyenin teklif vermesi veya onarım başlatması |
| 409 | `BR-05` | Karar verilmiş teklife yeniden karar verme |
| 409 | `BR-06` | Onarım bitmeden teslim |
| 409 | `BR-07` | İzin verilmeyen durum geçişi |
| 409 | `FR-01` | Seri numarası başka bir cihazda kayıtlı |
| 409 | `FR-02` | `NEW` olmayan talebe atama |
| 409 | `FR-03` | Talep bu teknisyene atanmış ve `ASSIGNED` durumunda değil |
| 422 | `FR-04` | Negatif ücret, sıfır toplam, 1 günden kısa süre veya geçmiş geçerlilik tarihi |

## 2. Ortak yanıt nesneleri

### 2.1 `RequestSummary`

Listelerde kullanılır. Atanmamış talepte `technician`, teklifsiz talepte `quotationTotal` ve `quotationDecision` `null` olur.

```json
{
  "id": 4,
  "requestNo": "SR-00004",
  "status": "QUOTED",
  "statusLabel": "Teklif Verildi",
  "createdAt": "2026-12-01T13:20:00",
  "faultDescription": "Sıvı döküldükten sonra klavye tuşları çalışmıyor.",
  "customer": { "id": 4, "fullName": "Deniz Arslan" },
  "device": { "id": 4, "deviceType": "LAPTOP", "brand": "HP", "model": "Pavilion 15", "serialNumber": "SN-HP-PAV-0004" },
  "technician": { "id": 3, "fullName": "Emre Yılmaz" },
  "quotationTotal": 2100.00,
  "quotationDecision": "PENDING"
}
```

### 2.2 `RequestDetail`

Detay ekranında kullanılır. Bütün yazma işlemleri de güncel `RequestDetail` döndürür. Henüz oluşmamış bölümler (`quotation`, `repair`, `delivery`) `null` olur.

```json
{
  "id": 4,
  "requestNo": "SR-00004",
  "status": "QUOTED",
  "statusLabel": "Teklif Verildi",
  "createdAt": "2026-12-01T13:20:00",
  "faultDescription": "Sıvı döküldükten sonra klavye tuşları çalışmıyor.",
  "customer": { "id": 4, "fullName": "Deniz Arslan", "phone": "05321110004", "email": "deniz.arslan@example.com" },
  "device": { "id": 4, "deviceType": "LAPTOP", "brand": "HP", "model": "Pavilion 15", "serialNumber": "SN-HP-PAV-0004" },
  "technician": { "id": 3, "fullName": "Emre Yılmaz" },
  "assignedBy": { "id": 1, "fullName": "Ayşe Demir" },
  "assignedAt": "2026-12-01T14:00:00",
  "diagnosis": "Klavye membranı sıvıdan zarar görmüş, anakart temiz.",
  "examinedAt": "2026-12-02T10:30:00",
  "quotation": {
    "id": 1,
    "labourCost": 650.00,
    "partsCost": 1450.00,
    "totalAmount": 2100.00,
    "estimatedDays": 3,
    "validUntil": "2026-12-16",
    "decision": "PENDING",
    "createdAt": "2026-12-02T16:00:00",
    "decidedAt": null
  },
  "repair": null,
  "delivery": null,
  "timeline": [
    { "status": "NEW", "label": "Yeni", "state": "DONE", "at": "2026-12-01T13:20:00" },
    { "status": "ASSIGNED", "label": "Teknisyene Atandı", "state": "DONE", "at": "2026-12-01T14:00:00" },
    { "status": "UNDER_INSPECTION", "label": "İnceleniyor", "state": "DONE", "at": "2026-12-02T10:30:00" },
    { "status": "QUOTED", "label": "Teklif Verildi", "state": "CURRENT", "at": "2026-12-02T16:00:00" },
    { "status": "APPROVED", "label": "Teklif Onaylandı", "state": "UPCOMING", "at": null },
    { "status": "IN_REPAIR", "label": "Onarımda", "state": "UPCOMING", "at": null },
    { "status": "REPAIRED", "label": "Onarım Tamamlandı", "state": "UPCOMING", "at": null },
    { "status": "DELIVERED", "label": "Teslim Edildi", "state": "UPCOMING", "at": null }
  ]
}
```

`repair` ve `delivery` dolduğunda:

```json
{
  "repair": { "id": 3, "startedAt": "2026-11-24T09:00:00", "completedAt": "2026-11-25T12:00:00", "workPerformed": "HDMI girişi değiştirildi, görüntü testi yapıldı." },
  "delivery": { "id": 1, "deliveredAt": "2026-11-26T17:00:00", "receivedByName": "Elif Çelik", "deliveredBy": { "id": 1, "fullName": "Ayşe Demir" } }
}
```

### 2.3 Zaman çizelgesi (`timeline`)

- Adımlar gösterim sırasıyla gelir; frontend yeniden sıralamaz.
- `state`: `DONE` (geçildi), `CURRENT` (talebin şu anki durumu), `UPCOMING` (henüz olmadı, `at` = `null`).
- Normal akışta 8 adım vardır. Reddedilen talepte 5 adım döner: `NEW, ASSIGNED, UNDER_INSPECTION, QUOTED, CLOSED`.
- `DELIVERED` ve `CLOSED` son durumlarında son adım `CURRENT` olur, `UPCOMING` adım kalmaz.

## 3. Endpoint özeti

M = Müşteri, S = Servis Görevlisi, T = Teknisyen

| # | Metot ve yol | Rol | Gereksinim |
|---|---|---|---|
| 1 | `GET /health` | Açık | – |
| 2 | `GET /users` | Açık | Giriş ekranı |
| 3 | `POST /track` | Açık | Takip |
| 4 | `GET /devices` | M | FR-01 |
| 5 | `POST /requests` | M | FR-01 |
| 6 | `GET /requests` | M, S, T | FR-02 ve listeler |
| 7 | `GET /requests/{id}` | M, S, T | FR-05 (görüntüleme) |
| 8 | `GET /technicians` | S, T | FR-02 |
| 9 | `POST /requests/{id}/assignment` | S | FR-02 |
| 10 | `POST /requests/{id}/examination` | T | FR-03 |
| 11 | `POST /requests/{id}/quotation` | T | FR-04 |
| 12 | `POST /requests/{id}/quotation/decision` | M | FR-05 |
| 13 | `POST /requests/{id}/repair` | T | FR-06 |
| 14 | `POST /requests/{id}/repair/completion` | T | FR-06 |
| 15 | `POST /requests/{id}/delivery` | S | FR-07 |
| 16 | `GET /reports/open-requests` | S, T | FR-08 (a) |
| 17 | `GET /reports/pending-quotations` | S, T | FR-08 (b) |
| 18 | `GET /dashboard` | S, T | Dashboard |
| 19 | `GET /reports/requests` | S, T | FR-09, FR-10 |

`{id}` sayısal `id` alanıdır, `requestNo` değildir.

### Hangi durumda hangi işlem gösterilir

| Durum | Rol | İşlem |
|---|---|---|
| `NEW` | S | Teknisyen ata |
| `ASSIGNED` | T (atanan) | Teşhis gir |
| `UNDER_INSPECTION` | T (atanan) | Teklif hazırla |
| `QUOTED` | M (talep sahibi) | Teklifi kabul et / reddet |
| `APPROVED` | T (atanan) | Onarımı başlat |
| `IN_REPAIR` | T (atanan) | Onarımı tamamla |
| `REPAIRED` | S | Teslim et |

## 4. Herkese açık endpoint'ler

### 4.1 `GET /health`

`200`; veritabanına ulaşılamazsa `503` ve iki alan da `"DOWN"`.

```json
{ "status": "UP", "database": "UP" }
```

### 4.2 `GET /users?role={role}`

Giriş ekranındaki kullanıcı listesi. `role` zorunludur. Ada göre sıralıdır, pasif çalışanlar gelmez. Telefon ve e-posta takip sayfasında doğrulama için kullanıldığından burada dönmez.

`GET /users?role=TECHNICIAN` → `200`

```json
[
  { "id": 3, "fullName": "Emre Yılmaz", "role": "TECHNICIAN" },
  { "id": 5, "fullName": "Mert Aydın", "role": "TECHNICIAN" },
  { "id": 4, "fullName": "Zeynep Kaya", "role": "TECHNICIAN" }
]
```

### 4.3 `POST /track`

Talep numarası ile müşterinin telefonu veya e-postası eşleşirse durumu döndürür. Kişisel veri adres satırına ve sunucu kayıtlarına düşmesin diye `POST` kullanılır.

İstek:

```json
{ "requestNo": "SR-00004", "contact": "0532 111 00 04" }
```

- `requestNo`: büyük/küçük harf fark etmez.
- `contact`: telefon veya e-posta. Telefonda boşluk, tire, parantez ve baştaki `0` / `+90` farkı önemsizdir. E-postada büyük/küçük harf fark etmez. Bazı müşterilerin e-postası yoktur, onlar telefonla doğrulanır.

Yanıt `200` (müşteri adı, teşhis ve tutar bilerek dönmez):

```json
{
  "requestNo": "SR-00004",
  "status": "QUOTED",
  "statusLabel": "Teklif Verildi",
  "createdAt": "2026-12-01T13:20:00",
  "device": { "deviceType": "LAPTOP", "brand": "HP", "model": "Pavilion 15" },
  "timeline": [
    { "status": "NEW", "label": "Yeni", "state": "DONE", "at": "2026-12-01T13:20:00" }
  ]
}
```

`timeline` örnekte kısaltılmıştır; gerçek yanıt 2.3'teki bütün adımları içerir.

Numara yanlışsa da iletişim bilgisi eşleşmezse de aynı yanıt döner, `404`:

```json
{ "code": "NOT_FOUND", "message": "Talep numarası veya iletişim bilgisi hatalı.", "fields": null }
```

## 5. Talepler

### 5.1 `GET /devices`

Giriş yapan müşterinin kayıtlı cihazları. Talep formunda "kayıtlı cihazımı seç" adımı için.

```json
[
  { "id": 1, "deviceType": "PHONE", "brand": "Samsung", "model": "Galaxy S23", "serialNumber": "SN-SAM-S23-0001" },
  { "id": 9, "deviceType": "LAPTOP", "brand": "Asus", "model": "VivoBook 15", "serialNumber": "SN-ASU-VB15-0009" }
]
```

### 5.2 `POST /requests` (FR-01)

`deviceId` veya `device` alanlarından **tam olarak biri** gönderilir.

Kayıtlı cihazla:

```json
{ "deviceId": 1, "faultDescription": "Ekran titriyor, alt yarıda dokunmatik çalışmıyor." }
```

Yeni cihazla:

```json
{
  "device": { "deviceType": "PHONE", "brand": "Samsung", "model": "Galaxy S24", "serialNumber": "SN-SAM-S24-0100" },
  "faultDescription": "Ekran titriyor, alt yarıda dokunmatik çalışmıyor."
}
```

| Alan | Kural |
|---|---|
| `faultDescription` | Zorunlu, en fazla 1000 karakter |
| `device.deviceType` | Zorunlu, 1.4'teki kodlardan biri |
| `device.brand` | Zorunlu, en fazla 50 karakter |
| `device.model` | Zorunlu, en fazla 80 karakter |
| `device.serialNumber` | Zorunlu, en fazla 50 karakter, sistemde benzersiz; Türkçe karakter kullanılmaz |

Yanıt: `201` + `RequestDetail` (`status` = `NEW`). Hatalar: `400 VALIDATION`, `403` (cihaz başka müşterinin), `409 FR-01` (seri numarası kayıtlı).

### 5.3 `GET /requests`

`RequestSummary` listesi. Kapsam role göre sunucuda belirlenir:

| Rol | Görülen talepler |
|---|---|
| `CUSTOMER` | Yalnızca kendi talepleri |
| `TECHNICIAN` | Yalnızca kendisine atananlar |
| `SERVICE_EMPLOYEE` | Hepsi |

| Parametre | Açıklama |
|---|---|
| `status` | İsteğe bağlı, tekrarlanabilir: `?status=NEW&status=ASSIGNED` |
| `sort` | `newest` (varsayılan) veya `oldest`; oluşturulma zamanına göre |

Örnekler:

- FR-02 yeni talepler: `GET /requests?status=NEW&sort=oldest`
- Teslim bekleyenler: `GET /requests?status=REPAIRED&sort=oldest`
- Teknisyenin işleri: `GET /requests`

### 5.4 `GET /requests/{id}`

`200` + `RequestDetail`. Müşteri başkasının talebini açarsa `403`. Çalışanlar bütün talepleri görebilir.

### 5.5 `GET /technicians`

Atama ekranı için aktif teknisyenler, ada göre sıralı.

```json
[
  { "id": 3, "fullName": "Emre Yılmaz", "email": "emre.yilmaz@tsrts.local", "openRequestCount": 5 },
  { "id": 5, "fullName": "Mert Aydın", "email": "mert.aydin@tsrts.local", "openRequestCount": 0 },
  { "id": 4, "fullName": "Zeynep Kaya", "email": "zeynep.kaya@tsrts.local", "openRequestCount": 2 }
]
```

## 6. İş akışı işlemleri

Hepsi başarıda `200` + güncel `RequestDetail` döndürür. İşlemi yapan kişi başlıktan alınır, gövdede gönderilmez.

### 6.1 `POST /requests/{id}/assignment` (FR-02) → `ASSIGNED`

```json
{ "technicianId": 3 }
```

Hatalar: `409 FR-02`, `422 BR-04`, `404` (çalışan yok).

### 6.2 `POST /requests/{id}/examination` (FR-03) → `UNDER_INSPECTION`

```json
{ "diagnosis": "Batarya sağlığı %61. Batarya değişimi önerilir." }
```

`diagnosis` zorunlu, en fazla 1000 karakter. Hata: `409 FR-03`.

### 6.3 `POST /requests/{id}/quotation` (FR-04) → `QUOTED`

```json
{ "labourCost": 650.00, "partsCost": 1450.00, "estimatedDays": 3, "validUntil": "2027-01-15" }
```

| Alan | Kural |
|---|---|
| `labourCost`, `partsCost` | Zorunlu, her biri ≥ 0, toplam > 0, en fazla 2 ondalık |
| `estimatedDays` | Zorunlu tam sayı, ≥ 1 |
| `validUntil` | Zorunlu, bugün veya sonrası |

Hatalar: `400 VALIDATION` (alan eksik), `422 FR-04` (değer kurala uymuyor), `409 FR-04` (talep `UNDER_INSPECTION` değil), `409 BR-03` (teklif zaten var), `422 BR-04` (atanan teknisyen değil).

### 6.4 `POST /requests/{id}/quotation/decision` (FR-05) → `APPROVED` veya `CLOSED`

```json
{ "decision": "ACCEPTED" }
```

`decision`: `ACCEPTED` veya `REJECTED`. Müşteri karardan önce teklifin beş alanını (işçilik, parça, toplam, süre, geçerlilik) `RequestDetail.quotation` içinde görür. Ret geri alınamaz; frontend onay penceresi göstermelidir.

Hatalar: `403` (talep başkasının), `409 BR-05` (karar verilmiş), `409 FR-05` (teklif yok).

### 6.5 `POST /requests/{id}/repair` (FR-06) → `IN_REPAIR`

Gövde yoktur. Hatalar: `409 BR-01` (teklif yok, bekliyor veya reddedilmiş), `409 BR-03` (onarım zaten var), `422 BR-04` (atanan teknisyen değil).

### 6.6 `POST /requests/{id}/repair/completion` (FR-06) → `REPAIRED`

```json
{ "workPerformed": "Batarya değiştirildi, şarj testi yapıldı." }
```

`workPerformed` zorunlu, en fazla 1000 karakter. Hatalar: `403` (atanan teknisyen değil), `409 FR-06` (onarım başlamamış veya tamamlanmış).

### 6.7 `POST /requests/{id}/delivery` (FR-07) → `DELIVERED`

```json
{ "receivedByName": "Deniz Arslan" }
```

`receivedByName` zorunlu, en fazla 100 karakter. Hata: `409 BR-06` (onarım tamamlanmamış).

## 7. Listeler ve dashboard

### 7.1 `GET /reports/open-requests?technicianId={id}` (FR-08 a)

Seçilen teknisyenin açık talepleri, en eski önce. `technicianId` zorunludur. Teklif verilmemişse `totalAmount` ve `quotationDate` `null` olur. Teknisyen bulunamazsa `404`.

```json
[
  {
    "requestId": 4,
    "requestNo": "SR-00004",
    "status": "QUOTED",
    "statusLabel": "Teklif Verildi",
    "createdAt": "2026-12-01T13:20:00",
    "customerName": "Deniz Arslan",
    "device": { "deviceType": "LAPTOP", "brand": "HP", "model": "Pavilion 15" },
    "totalAmount": 2100.00,
    "quotationDate": "2026-12-02T16:00:00"
  }
]
```

### 7.2 `GET /reports/pending-quotations` (FR-08 b)

Müşteri kararı bekleyen teklifler, en eski teklif önce.

```json
[
  {
    "quotationId": 1,
    "requestId": 4,
    "requestNo": "SR-00004",
    "customerName": "Deniz Arslan",
    "device": { "deviceType": "LAPTOP", "brand": "HP", "model": "Pavilion 15" },
    "technicianName": "Emre Yılmaz",
    "labourCost": 650.00,
    "partsCost": 1450.00,
    "totalAmount": 2100.00,
    "estimatedDays": 3,
    "validUntil": "2026-12-16",
    "quotationDate": "2026-12-02T16:00:00"
  }
]
```

### 7.3 `GET /dashboard`

- `statusCounts`: her zaman 9 durumun hepsi, akış sırasıyla; talebi olmayan durum `0`.
- `last7Days`: bugün dahil son 7 gün, eskiden yeniye, her zaman 7 öğe; talep açılmayan gün `0`.
- `technicianWorkload`: aktif teknisyenler, açık işi olmayanlar dahil; en yoğun olan önce.

```json
{
  "totals": {
    "totalRequests": 12,
    "openRequests": 9,
    "awaitingAssignment": 2,
    "pendingQuotations": 2,
    "awaitingDelivery": 1
  },
  "statusCounts": [
    { "status": "NEW", "label": "Yeni", "count": 2 },
    { "status": "ASSIGNED", "label": "Teknisyene Atandı", "count": 1 },
    { "status": "UNDER_INSPECTION", "label": "İnceleniyor", "count": 1 },
    { "status": "QUOTED", "label": "Teklif Verildi", "count": 2 },
    { "status": "APPROVED", "label": "Teklif Onaylandı", "count": 1 },
    { "status": "IN_REPAIR", "label": "Onarımda", "count": 1 },
    { "status": "REPAIRED", "label": "Onarım Tamamlandı", "count": 1 },
    { "status": "DELIVERED", "label": "Teslim Edildi", "count": 2 },
    { "status": "CLOSED", "label": "Kapatıldı (Teklif Reddedildi)", "count": 1 }
  ],
  "last7Days": [
    { "date": "2026-12-23", "count": 0 },
    { "date": "2026-12-24", "count": 0 },
    { "date": "2026-12-25", "count": 0 },
    { "date": "2026-12-26", "count": 0 },
    { "date": "2026-12-27", "count": 0 },
    { "date": "2026-12-28", "count": 0 },
    { "date": "2026-12-29", "count": 0 }
  ],
  "technicianWorkload": [
    { "technicianId": 3, "fullName": "Emre Yılmaz", "openRequestCount": 5 },
    { "technicianId": 4, "fullName": "Zeynep Kaya", "openRequestCount": 2 },
    { "technicianId": 5, "fullName": "Mert Aydın", "openRequestCount": 0 }
  ]
}
```

Örnek verideki talepler 20 Kasım – 8 Aralık tarihlidir, bu yüzden `last7Days` yeni talep açılana kadar sıfırdır. Frontend bu durum için boş görünüm hazırlamalıdır.

### 7.4 `GET /reports/requests` (FR-09, FR-10) – yeni modül

Talepleri birlikte uygulanan ölçütlerle filtreler. Bütün parametreler isteğe bağlıdır; verilenlerin **hepsini** sağlayan talepler döner. Parametre yoksa veya boşsa (`status=`) o ölçüt uygulanmaz; hiçbiri yoksa bütün talepler döner.

| Parametre | Açıklama |
|---|---|
| `from` | Açılış tarihi başlangıcı, `YYYY-MM-DD`, gün dahil |
| `to` | Açılış tarihi bitişi, `YYYY-MM-DD`, gün dahil |
| `status` | Durum kodu, tekrarlanabilir: `status=NEW&status=QUOTED` |
| `deviceType` | Cihaz türü kodu (1.4), tek değer; ikinci bir değer `400` alır |

Örnek: `GET /reports/requests?from=2026-12-01&to=2026-12-08&status=NEW&status=QUOTED&deviceType=PHONE` → `200`

```json
{
  "count": 2,
  "items": [
    {
      "id": 1,
      "requestNo": "SR-00001",
      "status": "NEW",
      "statusLabel": "Yeni",
      "createdAt": "2026-12-08T09:15:00",
      "faultDescription": "Ekran titriyor, alt yarısı dokunmaya tepki vermiyor.",
      "customer": { "id": 1, "fullName": "Ali Kara" },
      "device": { "id": 1, "deviceType": "PHONE", "brand": "Samsung", "model": "Galaxy S23", "serialNumber": "SN-SAM-S23-0001" },
      "technician": null,
      "quotationTotal": null,
      "quotationDecision": null
    },
    {
      "id": 5,
      "requestNo": "SR-00005",
      "status": "QUOTED",
      "statusLabel": "Teklif Verildi",
      "createdAt": "2026-12-04T11:00:00",
      "faultDescription": "Telefonun kamerası siyah ekran gösteriyor.",
      "customer": { "id": 5, "fullName": "Selin Koç" },
      "device": { "id": 5, "deviceType": "PHONE", "brand": "Xiaomi", "model": "Redmi Note 12", "serialNumber": "SN-XIA-RN12-0005" },
      "technician": { "id": 4, "fullName": "Zeynep Kaya" },
      "quotationTotal": 1500.00,
      "quotationDecision": "PENDING"
    }
  ]
}
```

- `items` öğeleri `RequestSummary` nesnesidir (2.1), en yeni önce sıralıdır. `count` her zaman `items` uzunluğudur.
- Eşleşme yoksa `200` ve `{ "count": 0, "items": [] }` döner. Frontend "0 kayıt" ve boş görünüm gösterir.
- Hatalar `400 VALIDATION`: `to` tarihi `from` tarihinden önceyse `fields.to`; tarih, durum veya cihaz türü okunamıyorsa ya da birden fazla cihaz türü verilmişse ilgili alan dolu gelir. Müşteri rolü `403` alır.
