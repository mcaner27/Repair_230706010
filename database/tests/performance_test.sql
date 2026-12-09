/* =====================================================================
   Technical Service and Repair Tracking System (TSRTS)
   tests/performance_test.sql  -  NFR-01 verification
   Adds 10,000 service requests inside a transaction, runs Query 1 and
   Query 2 with SET STATISTICS TIME ON, then ROLLS BACK so the demo
   seed data is unchanged. Target: elapsed time <= 2000 ms per query.
   ===================================================================== */
SET NOCOUNT ON;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO
USE TechnicalServiceDB;
GO

BEGIN TRANSACTION;

-- 10,000 requests on existing devices (FR-01: inserted as NEW)
;WITH n AS (
    SELECT TOP (10000) ROW_NUMBER() OVER (ORDER BY (SELECT NULL)) AS i
    FROM sys.all_objects a CROSS JOIN sys.all_objects b
)
INSERT INTO dbo.service_request (device_id, fault_description, created_at)
SELECT 1 + (i % 12), N'Load-test request ' + CAST(i AS NVARCHAR(10)), DATEADD(MINUTE, -i, '2026-12-08T18:00:00')
FROM n;

-- assign three quarters of them evenly to the three technicians 3, 4, 5
-- (valid NEW -> ASSIGNED transition; ~2,500 open requests per technician)
UPDATE dbo.service_request
   SET assigned_technician_id = 3 + (request_id % 3),
       assigned_by_id = 1,
       assigned_at = DATEADD(MINUTE, 30, created_at),
       status = 'ASSIGNED'
 WHERE status = 'NEW' AND fault_description LIKE N'Load-test%' AND request_id % 4 <> 0;

SELECT COUNT(*) AS total_requests_in_test FROM dbo.service_request;

SET STATISTICS TIME ON;

-- Query 1 (same text as queries.sql)
DECLARE @technician_email NVARCHAR(150) = N'emre.yilmaz@tsrts.local';
SELECT COUNT(*) AS query_1_rows FROM (
    SELECT sr.request_no
    FROM dbo.service_request sr
    JOIN dbo.employee t ON t.employee_id = sr.assigned_technician_id
    JOIN dbo.device   d ON d.device_id   = sr.device_id
    JOIN dbo.customer c ON c.customer_id = d.customer_id
    WHERE t.email = @technician_email AND t.role = 'TECHNICIAN'
      AND sr.status IN ('NEW', 'ASSIGNED', 'UNDER_INSPECTION', 'QUOTED', 'APPROVED', 'IN_REPAIR', 'REPAIRED')
) x;

-- Query 2 (same text as queries.sql)
SELECT COUNT(*) AS query_2_rows FROM (
    SELECT q.quotation_id
    FROM dbo.quotation q
    JOIN dbo.service_request sr ON sr.request_id = q.request_id
    JOIN dbo.device d ON d.device_id = sr.device_id
    JOIN dbo.customer c ON c.customer_id = d.customer_id
    JOIN dbo.employee t ON t.employee_id = q.technician_id
    WHERE q.decision = 'PENDING' AND sr.status = 'QUOTED'
) y;

SET STATISTICS TIME OFF;

ROLLBACK TRANSACTION;
SELECT COUNT(*) AS requests_after_rollback FROM dbo.service_request;
GO
