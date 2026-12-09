/* =====================================================================
   Technical Service and Repair Tracking System (TSRTS)
   tests/negative_tests.sql  -  NFR-02 data-integrity check
   Run after seed.sql. Every test tries an INVALID operation inside a
   transaction that is always rolled back, so the seed data is unchanged.
   Expected result: every line shows PASS (operation rejected).
   ===================================================================== */
SET NOCOUNT ON;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO
USE TechnicalServiceDB;
GO

IF OBJECT_ID('tempdb..#result') IS NOT NULL DROP TABLE #result;
CREATE TABLE #result (test_id VARCHAR(10), rule_id VARCHAR(10), description NVARCHAR(200), outcome VARCHAR(4), db_message NVARCHAR(400));
GO

IF OBJECT_ID('tempdb..#expect_failure') IS NOT NULL DROP PROCEDURE #expect_failure;
GO
CREATE PROCEDURE #expect_failure
    @test_id VARCHAR(10), @rule_id VARCHAR(10), @description NVARCHAR(200), @sql NVARCHAR(MAX)
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT OFF;
    BEGIN TRY
        BEGIN TRANSACTION;
        EXEC sys.sp_executesql @sql;
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        INSERT INTO #result VALUES (@test_id, @rule_id, @description, 'FAIL', N'Operation was accepted');
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        INSERT INTO #result VALUES (@test_id, @rule_id, @description, 'PASS', ERROR_MESSAGE());
    END CATCH
END;
GO

DECLARE @q_pending  INT = (SELECT q.quotation_id FROM quotation q JOIN service_request sr ON sr.request_id = q.request_id WHERE sr.request_no = 'SR-00004');
DECLARE @q_rejected INT = (SELECT q.quotation_id FROM quotation q JOIN service_request sr ON sr.request_id = q.request_id WHERE sr.request_no = 'SR-00008');
DECLARE @q_accepted INT = (SELECT q.quotation_id FROM quotation q JOIN service_request sr ON sr.request_id = q.request_id WHERE sr.request_no = 'SR-00006');
DECLARE @sql NVARCHAR(MAX);

-- NT-01  BR-01: repair on a PENDING quotation (direct INSERT, bypassing procedures)
SET @sql = N'INSERT INTO repair (quotation_id, technician_id) VALUES (' + CAST(@q_pending AS NVARCHAR) + N', 3);';
EXEC #expect_failure 'NT-01', 'BR-01', N'Start repair on PENDING quotation (direct INSERT)', @sql;

-- NT-02  BR-01: repair on a REJECTED quotation via procedure
SET @sql = N'EXEC dbo.usp_start_repair ' + CAST(@q_rejected AS NVARCHAR) + N', 3;';
EXEC #expect_failure 'NT-02', 'BR-01', N'Start repair on REJECTED quotation (procedure)', @sql;

-- NT-03  BR-01: forcing quotation_decision column to PENDING
SET @sql = N'INSERT INTO repair (quotation_id, quotation_decision, technician_id) VALUES (' + CAST(@q_pending AS NVARCHAR) + N', ''PENDING'', 3);';
EXEC #expect_failure 'NT-03', 'BR-01', N'Insert repair with quotation_decision = PENDING', @sql;

-- NT-04  BR-01 / BR-07: jump status QUOTED -> IN_REPAIR
SET @sql = N'UPDATE service_request SET status = ''IN_REPAIR'' WHERE request_no = ''SR-00004'';';
EXEC #expect_failure 'NT-04', 'BR-07', N'Skip customer decision: QUOTED -> IN_REPAIR', @sql;

-- NT-05  BR-03: second quotation for the same request
SET @sql = N'INSERT INTO quotation (request_id, technician_id, labour_cost, parts_cost, estimated_days, valid_until)
             SELECT request_id, 3, 100, 100, 1, ''2026-12-31'' FROM service_request WHERE request_no = ''SR-00004'';';
EXEC #expect_failure 'NT-05', 'BR-03', N'Second quotation for the same request', @sql;

-- NT-06  BR-05: decide an already decided quotation
SET @sql = N'EXEC dbo.usp_decide_quotation ' + CAST(@q_rejected AS NVARCHAR) + N', ''ACCEPTED'';';
EXEC #expect_failure 'NT-06', 'BR-05', N'Change a REJECTED quotation to ACCEPTED', @sql;

-- NT-07  BR-05: revert ACCEPTED quotation to PENDING by direct UPDATE
SET @sql = N'UPDATE quotation SET decision = ''PENDING'', decided_at = NULL WHERE quotation_id = ' + CAST(@q_accepted AS NVARCHAR) + N';';
EXEC #expect_failure 'NT-07', 'BR-05', N'Revert ACCEPTED quotation to PENDING', @sql;

-- NT-08  FR-04: negative cost
SET @sql = N'EXEC dbo.usp_create_quotation 3, 3, -50, 100, 1, ''2026-12-31'';';
EXEC #expect_failure 'NT-08', 'FR-04', N'Quotation with negative labour cost', @sql;

-- NT-09  BR-06: deliver a device that is not repaired
SET @sql = N'EXEC dbo.usp_deliver_device 7, 1, N''Gizem Polat'';';
EXEC #expect_failure 'NT-09', 'BR-06', N'Deliver device of request IN_REPAIR', @sql;

-- NT-10  BR-04: assign a request to a service employee (not a technician)
SET @sql = N'EXEC dbo.usp_assign_technician 1, 2, 1;';
EXEC #expect_failure 'NT-10', 'BR-04', N'Assign request to a non-technician', @sql;

-- NT-11  BR-04: quotation by a technician who is not assigned
SET @sql = N'EXEC dbo.usp_create_quotation 3, 4, 100, 100, 1, ''2026-12-31'';';
EXEC #expect_failure 'NT-11', 'BR-04', N'Quotation by non-assigned technician', @sql;

-- NT-12  FR-01: new request inserted with a status other than NEW
SET @sql = N'INSERT INTO service_request (device_id, fault_description, status) VALUES (1, N''test'', ''APPROVED'');';
EXEC #expect_failure 'NT-12', 'FR-01', N'Create request directly in status APPROVED', @sql;
GO

SELECT test_id, rule_id, description, outcome, db_message FROM #result ORDER BY test_id;
SELECT COUNT(*) AS total_tests,
       SUM(CASE WHEN outcome = 'PASS' THEN 1 ELSE 0 END) AS passed,
       SUM(CASE WHEN outcome = 'FAIL' THEN 1 ELSE 0 END) AS failed
FROM #result;

-- seed data must be unchanged (no invalid rows): repairs only on ACCEPTED quotations
SELECT COUNT(*) AS invalid_repairs
FROM repair r JOIN quotation q ON q.quotation_id = r.quotation_id
WHERE q.decision <> 'ACCEPTED';
GO
