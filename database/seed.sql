/* =====================================================================
   Technical Service and Repair Tracking System (TSRTS)
   seed.sql  -  demo data, run after schema.sql
   Every workflow step goes through the FR stored procedures, so the
   seed data itself passes all constraints and triggers.
   Demo coverage (one or more requests per status):
     NEW (SR-00001, SR-00012), ASSIGNED (SR-00002), UNDER_INSPECTION (SR-00003),
     QUOTED / quotation PENDING (SR-00004, SR-00005), APPROVED / ACCEPTED (SR-00006),
     IN_REPAIR (SR-00007), CLOSED / REJECTED (SR-00008), REPAIRED (SR-00009),
     DELIVERED (SR-00010, SR-00011)
   ===================================================================== */
SET NOCOUNT ON;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO
USE TechnicalServiceDB;
GO

/* ---------- Master data ---------- */
INSERT INTO dbo.employee (full_name, email, role) VALUES
 (N'Ayşe Demir',   N'ayse.demir@tsrts.local',   'SERVICE_EMPLOYEE'),  -- 1
 (N'Burak Şahin',  N'burak.sahin@tsrts.local',  'SERVICE_EMPLOYEE'),  -- 2
 (N'Emre Yılmaz',  N'emre.yilmaz@tsrts.local',  'TECHNICIAN'),        -- 3  (Query 1 demo technician)
 (N'Zeynep Kaya',  N'zeynep.kaya@tsrts.local',  'TECHNICIAN'),        -- 4
 (N'Mert Aydın',   N'mert.aydin@tsrts.local',   'TECHNICIAN');        -- 5  (no assignments)

INSERT INTO dbo.customer (full_name, phone, email, created_at) VALUES
 (N'Ali Kara',      '05321110001', N'ali.kara@example.com',     '2026-11-10T09:10:00'),  -- 1
 (N'Elif Çelik',    '05321110002', N'elif.celik@example.com',   '2026-11-11T10:00:00'),  -- 2
 (N'Can Öztürk',    '05321110003', NULL,                         '2026-11-12T11:30:00'),  -- 3
 (N'Deniz Arslan',  '05321110004', N'deniz.arslan@example.com', '2026-11-13T14:00:00'),  -- 4
 (N'Selin Koç',     '05321110005', N'selin.koc@example.com',    '2026-11-14T09:45:00'),  -- 5
 (N'Murat Güneş',   '05321110006', NULL,                         '2026-11-15T16:20:00'),  -- 6
 (N'Gizem Polat',   '05321110007', N'gizem.polat@example.com',  '2026-11-16T13:05:00'),  -- 7
 (N'Okan Yıldız',   '05321110008', N'okan.yildiz@example.com',  '2026-11-17T10:40:00');  -- 8

INSERT INTO dbo.device (customer_id, device_type, brand, model, serial_number) VALUES
 (1, 'PHONE',     N'Samsung', N'Galaxy S23',       'SN-SAM-S23-0001'),   -- 1
 (2, 'LAPTOP',    N'Lenovo',  N'ThinkPad E14',     'SN-LEN-E14-0002'),   -- 2
 (3, 'TABLET',    N'Apple',   N'iPad Air 5',       'SN-APL-IPA-0003'),   -- 3
 (4, 'LAPTOP',    N'HP',      N'Pavilion 15',      'SN-HP-PAV-0004'),    -- 4
 (5, 'PHONE',     N'Xiaomi',  N'Redmi Note 12',    'SN-XIA-RN12-0005'),  -- 5
 (6, 'TV',        N'Vestel',  N'55U9500 4K',       'SN-VES-55U-0006'),   -- 6
 (7, 'DESKTOP',   N'Casper',  N'Nirvana M5',       'SN-CAS-NM5-0007'),   -- 7
 (8, 'PHONE',     N'Apple',   N'iPhone 13',        'SN-APL-I13-0008'),   -- 8
 (1, 'LAPTOP',    N'Asus',    N'VivoBook 15',      'SN-ASU-VB15-0009'),  -- 9
 (2, 'OTHER',     N'Sony',    N'PlayStation 5',    'SN-SNY-PS5-0010'),   -- 10
 (4, 'PHONE',     N'Huawei',  N'P30 Lite',         'SN-HUA-P30-0011'),   -- 11
 (6, 'TABLET',    N'Samsung', N'Galaxy Tab S8',    'SN-SAM-TS8-0012');   -- 12
GO

/* ---------- Workflow scenarios (through the FR procedures) ---------- */
DECLARE @r INT, @q INT, @rep INT;

-- SR-00001  NEW  (FR-01)
EXEC dbo.usp_submit_service_request 1, N'Ekran titriyor, alt yarısı dokunmaya tepki vermiyor.', '2026-12-08T09:15:00', @r OUTPUT;

-- SR-00002  ASSIGNED to Emre (FR-02)
EXEC dbo.usp_submit_service_request 2, N'Dizüstü bilgisayar açılmıyor, şarj ışığı yanmıyor.', '2026-12-05T10:00:00', @r OUTPUT;
EXEC dbo.usp_assign_technician @r, 3, 1, '2026-12-05T11:00:00';

-- SR-00003  UNDER_INSPECTION by Emre (FR-03)
EXEC dbo.usp_submit_service_request 3, N'Tabletin bataryası iki saat içinde bitiyor.', '2026-12-03T09:30:00', @r OUTPUT;
EXEC dbo.usp_assign_technician @r, 3, 2, '2026-12-03T10:15:00';
EXEC dbo.usp_record_examination @r, 3, N'Batarya sağlığı %61. Batarya değişimi öneriliyor.', '2026-12-04T14:00:00';

-- SR-00004  QUOTED, quotation PENDING (Emre) (FR-04)
EXEC dbo.usp_submit_service_request 4, N'Sıvı döküldükten sonra klavye tuşları çalışmıyor.', '2026-12-01T13:20:00', @r OUTPUT;
EXEC dbo.usp_assign_technician @r, 3, 1, '2026-12-01T14:00:00';
EXEC dbo.usp_record_examination @r, 3, N'Klavye membranı sıvıdan zarar görmüş, anakart temiz.', '2026-12-02T10:30:00';
EXEC dbo.usp_create_quotation @r, 3, 650.00, 1450.00, 3, '2026-12-16', '2026-12-02T16:00:00', @q OUTPUT;

-- SR-00005  QUOTED, quotation PENDING (Zeynep)
EXEC dbo.usp_submit_service_request 5, N'Telefonun kamerası siyah ekran gösteriyor.', '2026-12-04T11:00:00', @r OUTPUT;
EXEC dbo.usp_assign_technician @r, 4, 2, '2026-12-04T11:30:00';
EXEC dbo.usp_record_examination @r, 4, N'Arka kamera modülü arızalı.', '2026-12-05T09:40:00';
EXEC dbo.usp_create_quotation @r, 4, 400.00, 1100.00, 2, '2026-12-19', '2026-12-05T15:10:00', @q OUTPUT;

-- SR-00006  APPROVED, quotation ACCEPTED, repair not yet started (Emre) (FR-05)
EXEC dbo.usp_submit_service_request 6, N'Televizyonda ses var, görüntü yok.', '2026-11-28T10:00:00', @r OUTPUT;
EXEC dbo.usp_assign_technician @r, 3, 1, '2026-11-28T10:30:00';
EXEC dbo.usp_record_examination @r, 3, N'Arka aydınlatma LED şeridi arızalı.', '2026-11-29T11:00:00';
EXEC dbo.usp_create_quotation @r, 3, 800.00, 2200.00, 4, '2026-12-13', '2026-11-29T15:00:00', @q OUTPUT;
EXEC dbo.usp_decide_quotation @q, 'ACCEPTED', '2026-12-07T09:20:00';

-- SR-00007  IN_REPAIR (Zeynep) (FR-06 start)
EXEC dbo.usp_submit_service_request 7, N'Masaüstü bilgisayar yük altında rastgele yeniden başlıyor.', '2026-11-27T09:00:00', @r OUTPUT;
EXEC dbo.usp_assign_technician @r, 4, 2, '2026-11-27T09:30:00';
EXEC dbo.usp_record_examination @r, 4, N'Güç kaynağı yüksek yükte kararsız çalışıyor.', '2026-11-28T10:00:00';
EXEC dbo.usp_create_quotation @r, 4, 500.00, 1800.00, 2, '2026-12-12', '2026-11-28T14:00:00', @q OUTPUT;
EXEC dbo.usp_decide_quotation @q, 'ACCEPTED', '2026-11-30T10:00:00';
EXEC dbo.usp_start_repair @q, 4, '2026-12-01T09:00:00', @rep OUTPUT;

-- SR-00008  CLOSED, quotation REJECTED, no repair (Emre) (FR-05, BR-02)
EXEC dbo.usp_submit_service_request 8, N'Yüz tanıma çalışmıyor.', '2026-11-26T15:00:00', @r OUTPUT;
EXEC dbo.usp_assign_technician @r, 3, 1, '2026-11-26T15:30:00';
EXEC dbo.usp_record_examination @r, 3, N'Ön kameradaki yüz tanıma modülü hasarlı.', '2026-11-27T11:00:00';
EXEC dbo.usp_create_quotation @r, 3, 900.00, 5600.00, 5, '2026-12-11', '2026-11-27T16:00:00', @q OUTPUT;
EXEC dbo.usp_decide_quotation @q, 'REJECTED', '2026-11-28T12:00:00';

-- SR-00009  REPAIRED, waiting for delivery (Emre) (FR-06 completion)
EXEC dbo.usp_submit_service_request 9, N'Dizüstü bilgisayar aşırı ısınıp kapanıyor.', '2026-11-24T10:00:00', @r OUTPUT;
EXEC dbo.usp_assign_technician @r, 3, 2, '2026-11-24T10:20:00';
EXEC dbo.usp_record_examination @r, 3, N'Fan tozla tıkanmış, termal macun kurumuş.', '2026-11-24T16:00:00';
EXEC dbo.usp_create_quotation @r, 3, 450.00, 150.00, 1, '2026-12-08', '2026-11-25T09:00:00', @q OUTPUT;
EXEC dbo.usp_decide_quotation @q, 'ACCEPTED', '2026-11-25T13:00:00';
EXEC dbo.usp_start_repair @q, 3, '2026-11-26T09:00:00', @rep OUTPUT;
EXEC dbo.usp_complete_repair @rep, N'Fan temizlendi, termal macun yenilendi, yük testinden geçti.', '2026-11-26T15:30:00';

-- SR-00010  DELIVERED (Zeynep) (FR-07)
EXEC dbo.usp_submit_service_request 10, N'Oyun konsolu açılıyor ama televizyona görüntü vermiyor.', '2026-11-21T09:00:00', @r OUTPUT;
EXEC dbo.usp_assign_technician @r, 4, 1, '2026-11-21T09:45:00';
EXEC dbo.usp_record_examination @r, 4, N'HDMI girişinin pinleri kırılmış.', '2026-11-21T15:00:00';
EXEC dbo.usp_create_quotation @r, 4, 600.00, 950.00, 2, '2026-12-05', '2026-11-22T10:00:00', @q OUTPUT;
EXEC dbo.usp_decide_quotation @q, 'ACCEPTED', '2026-11-22T14:30:00';
EXEC dbo.usp_start_repair @q, 4, '2026-11-24T09:00:00', @rep OUTPUT;
EXEC dbo.usp_complete_repair @rep, N'HDMI girişi değiştirildi, görüntü testi yapıldı.', '2026-11-25T12:00:00';
EXEC dbo.usp_deliver_device @r, 1, N'Elif Çelik', '2026-11-26T17:00:00';

-- SR-00011  DELIVERED (Emre) - shows that delivered requests are not "open"
EXEC dbo.usp_submit_service_request 11, N'Şarj girişi gevşek, telefon yalnızca belli bir açıda şarj oluyor.', '2026-11-20T11:00:00', @r OUTPUT;
EXEC dbo.usp_assign_technician @r, 3, 2, '2026-11-20T11:20:00';
EXEC dbo.usp_record_examination @r, 3, N'USB-C girişi aşınmış.', '2026-11-20T15:00:00';
EXEC dbo.usp_create_quotation @r, 3, 300.00, 250.00, 1, '2026-12-04', '2026-11-20T16:00:00', @q OUTPUT;
EXEC dbo.usp_decide_quotation @q, 'ACCEPTED', '2026-11-21T09:00:00';
EXEC dbo.usp_start_repair @q, 3, '2026-11-21T10:00:00', @rep OUTPUT;
EXEC dbo.usp_complete_repair @rep, N'Şarj girişi değiştirildi.', '2026-11-21T14:00:00';
EXEC dbo.usp_deliver_device @r, 2, N'Deniz Arslan', '2026-11-22T10:30:00';

-- SR-00012  NEW
EXEC dbo.usp_submit_service_request 12, N'Tablet düştükten sonra ekranı çatladı.', '2026-12-08T16:40:00', @r OUTPUT;
GO

/* ---------- Summary ---------- */
SELECT status, COUNT(*) AS request_count
FROM dbo.service_request
GROUP BY status
ORDER BY MIN(request_id);
GO
PRINT 'seed.sql completed.';
GO
