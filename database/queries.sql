/* =====================================================================
   Technical Service and Repair Tracking System (TSRTS)
   queries.sql  -  required queries (FR-08), run after seed.sql

   Open service request = any status except the terminal statuses
   DELIVERED and CLOSED, i.e.
   NEW, ASSIGNED, UNDER_INSPECTION, QUOTED, APPROVED, IN_REPAIR, REPAIRED.
   (A NEW request has no technician yet, so it can never appear in Query 1.)
   ===================================================================== */
SET NOCOUNT ON;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO
USE TechnicalServiceDB;
GO

/* ---------------------------------------------------------------------
   Query 1 (FR-08a): open service requests assigned to a selected technician
   Change @technician_email to select another technician.
   --------------------------------------------------------------------- */
DECLARE @technician_email NVARCHAR(150) = N'emre.yilmaz@tsrts.local';

SELECT
    sr.request_no,
    t.full_name                                   AS technician,
    sr.status,
    c.full_name                                   AS customer,
    c.phone                                       AS customer_phone,
    d.device_type,
    CONCAT(d.brand, N' ', d.model)                AS device,
    sr.fault_description,
    sr.created_at,
    sr.assigned_at,
    DATEDIFF(DAY, sr.created_at, CAST('2026-12-09' AS DATE)) AS days_open   -- report date of the demo
FROM dbo.service_request sr
JOIN dbo.employee t ON t.employee_id = sr.assigned_technician_id
JOIN dbo.device   d ON d.device_id   = sr.device_id
JOIN dbo.customer c ON c.customer_id = d.customer_id
WHERE t.email = @technician_email
  AND t.role  = 'TECHNICIAN'
  AND sr.status IN ('NEW', 'ASSIGNED', 'UNDER_INSPECTION', 'QUOTED', 'APPROVED', 'IN_REPAIR', 'REPAIRED')
ORDER BY sr.created_at, sr.request_no;
GO

/* ---------------------------------------------------------------------
   Query 2 (FR-08b): repair quotations waiting for a customer decision
   --------------------------------------------------------------------- */
SELECT
    sr.request_no,
    q.quotation_id,
    c.full_name                                   AS customer,
    c.phone                                       AS customer_phone,
    CONCAT(d.brand, N' ', d.model)                AS device,
    t.full_name                                   AS technician,
    q.labour_cost,
    q.parts_cost,
    q.total_amount,
    q.estimated_days,
    q.created_at                                  AS quoted_at,
    q.valid_until,
    DATEDIFF(DAY, q.created_at, CAST('2026-12-09' AS DATE)) AS days_waiting  -- report date of the demo
FROM dbo.quotation q
JOIN dbo.service_request sr ON sr.request_id  = q.request_id
JOIN dbo.device          d  ON d.device_id    = sr.device_id
JOIN dbo.customer        c  ON c.customer_id  = d.customer_id
JOIN dbo.employee        t  ON t.employee_id  = q.technician_id
WHERE q.decision = 'PENDING'
  AND sr.status  = 'QUOTED'
ORDER BY q.created_at;
GO
