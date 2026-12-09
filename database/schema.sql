/* =====================================================================
   Technical Service and Repair Tracking System (TSRTS)
   schema.sql  -  Microsoft SQL Server 2019+ (T-SQL)
   Jira: REPAIR epic "Database Design and Implementation"
   Run order: 1) schema.sql  2) seed.sql  3) queries.sql  (4) tests/negative_tests.sql
   The script creates the database if it does not exist and rebuilds
   all objects, so it can run on an empty instance and can be re-run.
   ===================================================================== */
SET NOCOUNT ON;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;   -- required for filtered indexes and persisted computed columns
GO
IF DB_ID(N'TechnicalServiceDB') IS NULL
    CREATE DATABASE TechnicalServiceDB;
GO
USE TechnicalServiceDB;
GO

/* ---------- Clean rebuild (reverse dependency order) ---------- */
DROP PROCEDURE IF EXISTS dbo.usp_deliver_device, dbo.usp_complete_repair, dbo.usp_start_repair,
    dbo.usp_decide_quotation, dbo.usp_create_quotation, dbo.usp_record_examination,
    dbo.usp_assign_technician, dbo.usp_submit_service_request;
DROP TABLE IF EXISTS dbo.delivery, dbo.repair, dbo.quotation, dbo.service_request,
    dbo.device, dbo.employee, dbo.customer;
GO

/* =====================================================================
   TABLES
   ===================================================================== */

/* customer - owner of devices (A-01: registered at the service desk) */
CREATE TABLE dbo.customer (
    customer_id   INT IDENTITY(1,1) NOT NULL CONSTRAINT pk_customer PRIMARY KEY,
    full_name     NVARCHAR(100)     NOT NULL,
    phone         VARCHAR(20)       NOT NULL CONSTRAINT uq_customer_phone UNIQUE,
    email         NVARCHAR(150)     NULL,
    created_at    DATETIME2(0)      NOT NULL CONSTRAINT df_customer_created DEFAULT SYSDATETIME(),
    CONSTRAINT ck_customer_name  CHECK (LEN(LTRIM(RTRIM(full_name))) > 0),
    CONSTRAINT ck_customer_email CHECK (email IS NULL OR email LIKE N'%_@_%._%')
);
-- e-mail optional but unique when given
CREATE UNIQUE INDEX uq_customer_email ON dbo.customer(email) WHERE email IS NOT NULL;
GO

/* employee - service employees and technicians (A-05) */
CREATE TABLE dbo.employee (
    employee_id   INT IDENTITY(1,1) NOT NULL CONSTRAINT pk_employee PRIMARY KEY,
    full_name     NVARCHAR(100)     NOT NULL,
    email         NVARCHAR(150)     NOT NULL CONSTRAINT uq_employee_email UNIQUE,
    role          VARCHAR(20)       NOT NULL,
    is_active     BIT               NOT NULL CONSTRAINT df_employee_active DEFAULT 1,
    CONSTRAINT ck_employee_role CHECK (role IN ('SERVICE_EMPLOYEE', 'TECHNICIAN'))
);
GO

/* device - a customer's device; one device can have many requests (A-02) */
CREATE TABLE dbo.device (
    device_id     INT IDENTITY(1,1) NOT NULL CONSTRAINT pk_device PRIMARY KEY,
    customer_id   INT               NOT NULL CONSTRAINT fk_device_customer REFERENCES dbo.customer(customer_id),
    device_type   VARCHAR(20)       NOT NULL,
    brand         NVARCHAR(50)      NOT NULL,
    model         NVARCHAR(80)      NOT NULL,
    serial_number VARCHAR(50)       NOT NULL CONSTRAINT uq_device_serial UNIQUE,
    CONSTRAINT ck_device_type CHECK (device_type IN ('PHONE', 'LAPTOP', 'TABLET', 'DESKTOP', 'TV', 'APPLIANCE', 'OTHER'))
);
CREATE INDEX ix_device_customer ON dbo.device(customer_id);
GO

/* service_request - central entity, carries the workflow status (FR-01..FR-03) */
CREATE TABLE dbo.service_request (
    request_id             INT IDENTITY(1,1) NOT NULL CONSTRAINT pk_service_request PRIMARY KEY,
    request_no             AS ('SR-' + RIGHT('00000' + CAST(request_id AS VARCHAR(10)), 5)) PERSISTED,
    device_id              INT            NOT NULL CONSTRAINT fk_request_device REFERENCES dbo.device(device_id),
    fault_description      NVARCHAR(1000) NOT NULL,
    status                 VARCHAR(20)    NOT NULL CONSTRAINT df_request_status DEFAULT 'NEW',
    created_at             DATETIME2(0)   NOT NULL CONSTRAINT df_request_created DEFAULT SYSDATETIME(),
    -- FR-02 assignment
    assigned_technician_id INT            NULL CONSTRAINT fk_request_technician REFERENCES dbo.employee(employee_id),
    assigned_by_id         INT            NULL CONSTRAINT fk_request_assigned_by REFERENCES dbo.employee(employee_id),
    assigned_at            DATETIME2(0)   NULL,
    -- FR-03 examination
    diagnosis              NVARCHAR(1000) NULL,
    examined_at            DATETIME2(0)   NULL,
    CONSTRAINT uq_request_no UNIQUE (request_no),
    CONSTRAINT ck_request_fault CHECK (LEN(LTRIM(RTRIM(fault_description))) > 0),
    CONSTRAINT ck_request_status CHECK (status IN
        ('NEW', 'ASSIGNED', 'UNDER_INSPECTION', 'QUOTED', 'APPROVED', 'IN_REPAIR', 'REPAIRED', 'DELIVERED', 'CLOSED')),
    -- assignment data exists exactly when the request has left NEW
    CONSTRAINT ck_request_assignment CHECK (
        (status = 'NEW' AND assigned_technician_id IS NULL AND assigned_by_id IS NULL AND assigned_at IS NULL)
     OR (status <> 'NEW' AND assigned_technician_id IS NOT NULL AND assigned_by_id IS NOT NULL AND assigned_at IS NOT NULL)),
    -- examination data exists exactly when the request is past ASSIGNED
    CONSTRAINT ck_request_examination CHECK (
        (status IN ('NEW', 'ASSIGNED') AND diagnosis IS NULL AND examined_at IS NULL)
     OR (status NOT IN ('NEW', 'ASSIGNED') AND diagnosis IS NOT NULL AND examined_at IS NOT NULL)),
    CONSTRAINT ck_request_dates CHECK (assigned_at IS NULL OR assigned_at >= created_at),
    CONSTRAINT ck_request_exam_date CHECK (examined_at IS NULL OR examined_at >= assigned_at)
);
CREATE INDEX ix_request_device ON dbo.service_request(device_id);
-- Query 1: open requests of a technician
CREATE INDEX ix_request_technician_status ON dbo.service_request(assigned_technician_id, status)
    INCLUDE (device_id, created_at);
GO

/* quotation - at most one per request (BR-03); decision made once (BR-05) (FR-04, FR-05) */
CREATE TABLE dbo.quotation (
    quotation_id    INT IDENTITY(1,1) NOT NULL CONSTRAINT pk_quotation PRIMARY KEY,
    request_id      INT            NOT NULL CONSTRAINT fk_quotation_request REFERENCES dbo.service_request(request_id),
    technician_id   INT            NOT NULL CONSTRAINT fk_quotation_technician REFERENCES dbo.employee(employee_id),
    labour_cost     DECIMAL(10,2)  NOT NULL,
    parts_cost      DECIMAL(10,2)  NOT NULL,
    total_amount    AS (labour_cost + parts_cost) PERSISTED,
    estimated_days  INT            NOT NULL,
    valid_until     DATE           NOT NULL,
    decision        VARCHAR(10)    NOT NULL CONSTRAINT df_quotation_decision DEFAULT 'PENDING',
    created_at      DATETIME2(0)   NOT NULL CONSTRAINT df_quotation_created DEFAULT SYSDATETIME(),
    decided_at      DATETIME2(0)   NULL,
    CONSTRAINT uq_quotation_request UNIQUE (request_id),
    -- target of the composite FK from repair (BR-01)
    CONSTRAINT uq_quotation_id_decision UNIQUE (quotation_id, decision),
    CONSTRAINT ck_quotation_costs CHECK (labour_cost >= 0 AND parts_cost >= 0 AND labour_cost + parts_cost > 0),
    CONSTRAINT ck_quotation_days CHECK (estimated_days >= 1),
    CONSTRAINT ck_quotation_valid CHECK (valid_until >= CAST(created_at AS DATE)),
    CONSTRAINT ck_quotation_decision CHECK (decision IN ('PENDING', 'ACCEPTED', 'REJECTED')),
    CONSTRAINT ck_quotation_decided_at CHECK (
        (decision = 'PENDING' AND decided_at IS NULL)
     OR (decision <> 'PENDING' AND decided_at IS NOT NULL AND decided_at >= created_at))
);
CREATE INDEX ix_quotation_technician ON dbo.quotation(technician_id);
-- Query 2: quotations waiting for a customer decision
CREATE INDEX ix_quotation_pending ON dbo.quotation(created_at) INCLUDE (request_id, labour_cost, parts_cost, valid_until)
    WHERE decision = 'PENDING';
GO

/* repair - BR-01: can only reference an ACCEPTED quotation (FR-06) */
CREATE TABLE dbo.repair (
    repair_id           INT IDENTITY(1,1) NOT NULL CONSTRAINT pk_repair PRIMARY KEY,
    quotation_id        INT            NOT NULL,
    quotation_decision  VARCHAR(10)    NOT NULL CONSTRAINT df_repair_decision DEFAULT 'ACCEPTED',
    technician_id       INT            NOT NULL CONSTRAINT fk_repair_technician REFERENCES dbo.employee(employee_id),
    started_at          DATETIME2(0)   NOT NULL CONSTRAINT df_repair_started DEFAULT SYSDATETIME(),
    completed_at        DATETIME2(0)   NULL,
    work_performed      NVARCHAR(1000) NULL,
    CONSTRAINT uq_repair_quotation UNIQUE (quotation_id),
    CONSTRAINT ck_repair_only_accepted CHECK (quotation_decision = 'ACCEPTED'),
    CONSTRAINT fk_repair_accepted_quotation FOREIGN KEY (quotation_id, quotation_decision)
        REFERENCES dbo.quotation(quotation_id, decision),
    CONSTRAINT ck_repair_completion CHECK (
        (completed_at IS NULL AND work_performed IS NULL)
     OR (completed_at IS NOT NULL AND work_performed IS NOT NULL AND completed_at >= started_at))
);
CREATE INDEX ix_repair_technician ON dbo.repair(technician_id);
GO

/* delivery - hand-over of a repaired device (FR-07, BR-06) */
CREATE TABLE dbo.delivery (
    delivery_id       INT IDENTITY(1,1) NOT NULL CONSTRAINT pk_delivery PRIMARY KEY,
    request_id        INT            NOT NULL CONSTRAINT fk_delivery_request REFERENCES dbo.service_request(request_id),
    delivered_by_id   INT            NOT NULL CONSTRAINT fk_delivery_employee REFERENCES dbo.employee(employee_id),
    delivered_at      DATETIME2(0)   NOT NULL CONSTRAINT df_delivery_at DEFAULT SYSDATETIME(),
    received_by_name  NVARCHAR(100)  NOT NULL,
    CONSTRAINT uq_delivery_request UNIQUE (request_id),
    CONSTRAINT ck_delivery_receiver CHECK (LEN(LTRIM(RTRIM(received_by_name))) > 0)
);
CREATE INDEX ix_delivery_employee ON dbo.delivery(delivered_by_id);
GO

/* =====================================================================
   TRIGGERS - business rules that a CHECK/FK cannot express
   ===================================================================== */

/* FR-01: a new request always starts in NEW */
CREATE TRIGGER dbo.trg_service_request_insert ON dbo.service_request
AFTER INSERT AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS (SELECT 1 FROM inserted WHERE status <> 'NEW')
        THROW 50001, N'FR-01: A new service request must start with status NEW.', 1;
END;
GO

/* BR-07 status transitions + preconditions of each target status (BR-01, BR-02, BR-04, BR-06) */
CREATE TRIGGER dbo.trg_service_request_status ON dbo.service_request
AFTER UPDATE AS
BEGIN
    SET NOCOUNT ON;

    -- 1) only the transitions of the status model are allowed
    IF EXISTS (
        SELECT 1
        FROM inserted i
        JOIN deleted d ON d.request_id = i.request_id
        WHERE i.status <> d.status
          AND NOT EXISTS (
              SELECT 1 FROM (VALUES
                  ('NEW', 'ASSIGNED'), ('ASSIGNED', 'UNDER_INSPECTION'), ('UNDER_INSPECTION', 'QUOTED'),
                  ('QUOTED', 'APPROVED'), ('QUOTED', 'CLOSED'), ('APPROVED', 'IN_REPAIR'),
                  ('IN_REPAIR', 'REPAIRED'), ('REPAIRED', 'DELIVERED')
              ) AS t(from_status, to_status)
              WHERE t.from_status = d.status AND t.to_status = i.status))
        THROW 50010, N'BR-07: Invalid service request status transition.', 1;

    -- 2) assignment data cannot be changed after the request left ASSIGNED
    IF EXISTS (
        SELECT 1 FROM inserted i JOIN deleted d ON d.request_id = i.request_id
        WHERE d.status NOT IN ('NEW')
          AND (ISNULL(i.assigned_technician_id, -1) <> ISNULL(d.assigned_technician_id, -1)))
        THROW 50011, N'FR-02: The technician of an assigned request cannot be changed.', 1;

    -- 3) BR-04: assigned employee must be an active TECHNICIAN, assigner a SERVICE_EMPLOYEE
    IF EXISTS (
        SELECT 1 FROM inserted i
        JOIN employee t ON t.employee_id = i.assigned_technician_id
        WHERE t.role <> 'TECHNICIAN' OR t.is_active = 0)
        THROW 50012, N'BR-04: A request can only be assigned to an active technician.', 1;
    IF EXISTS (
        SELECT 1 FROM inserted i
        JOIN employee e ON e.employee_id = i.assigned_by_id
        WHERE e.role <> 'SERVICE_EMPLOYEE')
        THROW 50013, N'FR-02: Only a service employee can assign a request.', 1;

    -- 4) preconditions of the target status
    IF EXISTS (SELECT 1 FROM inserted i JOIN deleted d ON d.request_id = i.request_id
               WHERE i.status = 'QUOTED' AND d.status <> 'QUOTED'
                 AND NOT EXISTS (SELECT 1 FROM quotation q WHERE q.request_id = i.request_id AND q.decision = 'PENDING'))
        THROW 50014, N'FR-04: Status QUOTED requires a PENDING quotation.', 1;

    IF EXISTS (SELECT 1 FROM inserted i JOIN deleted d ON d.request_id = i.request_id
               WHERE i.status = 'APPROVED' AND d.status <> 'APPROVED'
                 AND NOT EXISTS (SELECT 1 FROM quotation q WHERE q.request_id = i.request_id AND q.decision = 'ACCEPTED'))
        THROW 50015, N'FR-05: Status APPROVED requires an ACCEPTED quotation.', 1;

    IF EXISTS (SELECT 1 FROM inserted i JOIN deleted d ON d.request_id = i.request_id
               WHERE i.status = 'CLOSED' AND d.status <> 'CLOSED'
                 AND NOT EXISTS (SELECT 1 FROM quotation q WHERE q.request_id = i.request_id AND q.decision = 'REJECTED'))
        THROW 50016, N'BR-02: Status CLOSED requires a REJECTED quotation.', 1;

    IF EXISTS (SELECT 1 FROM inserted i JOIN deleted d ON d.request_id = i.request_id
               WHERE i.status = 'IN_REPAIR' AND d.status <> 'IN_REPAIR'
                 AND NOT EXISTS (SELECT 1 FROM quotation q JOIN repair r ON r.quotation_id = q.quotation_id
                                 WHERE q.request_id = i.request_id AND q.decision = 'ACCEPTED'))
        THROW 50017, N'BR-01: Status IN_REPAIR requires a repair started on an ACCEPTED quotation.', 1;

    IF EXISTS (SELECT 1 FROM inserted i JOIN deleted d ON d.request_id = i.request_id
               WHERE i.status = 'REPAIRED' AND d.status <> 'REPAIRED'
                 AND NOT EXISTS (SELECT 1 FROM quotation q JOIN repair r ON r.quotation_id = q.quotation_id
                                 WHERE q.request_id = i.request_id AND r.completed_at IS NOT NULL))
        THROW 50018, N'FR-06: Status REPAIRED requires a completed repair.', 1;

    IF EXISTS (SELECT 1 FROM inserted i JOIN deleted d ON d.request_id = i.request_id
               WHERE i.status = 'DELIVERED' AND d.status <> 'DELIVERED'
                 AND NOT EXISTS (SELECT 1 FROM delivery dl WHERE dl.request_id = i.request_id))
        THROW 50019, N'BR-06: Status DELIVERED requires a delivery record.', 1;
END;
GO

/* FR-04 / BR-04 / BR-05: quotation creation and one-time decision */
CREATE TRIGGER dbo.trg_quotation_guard ON dbo.quotation
AFTER INSERT, UPDATE AS
BEGIN
    SET NOCOUNT ON;
    IF NOT EXISTS (SELECT 1 FROM deleted)   -- INSERT
    BEGIN
        IF EXISTS (SELECT 1 FROM inserted WHERE decision <> 'PENDING')
            THROW 50020, N'FR-04: A new quotation must have decision PENDING.', 1;
        IF EXISTS (SELECT 1 FROM inserted i JOIN service_request sr ON sr.request_id = i.request_id
                   WHERE sr.status <> 'UNDER_INSPECTION')
            THROW 50021, N'FR-04: A quotation can only be created for a request UNDER_INSPECTION.', 1;
        IF EXISTS (SELECT 1 FROM inserted i JOIN service_request sr ON sr.request_id = i.request_id
                   WHERE i.technician_id <> sr.assigned_technician_id)
            THROW 50022, N'BR-04: Only the assigned technician can prepare the quotation.', 1;
    END
    ELSE                                     -- UPDATE
    BEGIN
        IF EXISTS (SELECT 1 FROM inserted i JOIN deleted d ON d.quotation_id = i.quotation_id
                   WHERE d.decision <> 'PENDING'
                     AND (i.decision <> d.decision OR i.labour_cost <> d.labour_cost OR i.parts_cost <> d.parts_cost))
            THROW 50023, N'BR-05: A decided quotation cannot be changed.', 1;
        IF EXISTS (SELECT 1 FROM inserted i JOIN deleted d ON d.quotation_id = i.quotation_id
                   JOIN service_request sr ON sr.request_id = i.request_id
                   WHERE d.decision = 'PENDING' AND i.decision <> 'PENDING' AND sr.status <> 'QUOTED')
            THROW 50024, N'FR-05: A decision requires the request to be in status QUOTED.', 1;
        IF EXISTS (SELECT 1 FROM inserted i JOIN deleted d ON d.quotation_id = i.quotation_id
                   WHERE i.request_id <> d.request_id OR i.technician_id <> d.technician_id)
            THROW 50025, N'FR-04: Request and technician of a quotation cannot be changed.', 1;
    END
END;
GO

/* FR-06 / BR-01 / BR-04: repair start */
CREATE TRIGGER dbo.trg_repair_guard ON dbo.repair
AFTER INSERT AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS (SELECT 1 FROM inserted i JOIN quotation q ON q.quotation_id = i.quotation_id
               JOIN service_request sr ON sr.request_id = q.request_id
               WHERE sr.status <> 'APPROVED')
        THROW 50030, N'BR-01: A repair can only start for an APPROVED request (accepted quotation).', 1;
    IF EXISTS (SELECT 1 FROM inserted i JOIN quotation q ON q.quotation_id = i.quotation_id
               JOIN service_request sr ON sr.request_id = q.request_id
               WHERE i.technician_id <> sr.assigned_technician_id)
        THROW 50031, N'BR-04: Only the assigned technician can perform the repair.', 1;
END;
GO

/* FR-07 / BR-06: delivery only after repair, by a service employee */
CREATE TRIGGER dbo.trg_delivery_guard ON dbo.delivery
AFTER INSERT AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS (SELECT 1 FROM inserted i JOIN service_request sr ON sr.request_id = i.request_id
               WHERE sr.status <> 'REPAIRED')
        THROW 50040, N'BR-06: A device can only be delivered when the request is REPAIRED.', 1;
    IF EXISTS (SELECT 1 FROM inserted i JOIN employee e ON e.employee_id = i.delivered_by_id
               WHERE e.role <> 'SERVICE_EMPLOYEE')
        THROW 50041, N'FR-07: Delivery must be recorded by a service employee.', 1;
END;
GO

/* =====================================================================
   STORED PROCEDURES - one transaction per functional requirement.
   @at lets seed.sql create realistic historical timestamps; the
   application would omit it and use the current time.
   ===================================================================== */

CREATE PROCEDURE dbo.usp_submit_service_request          -- FR-01
    @device_id INT, @fault_description NVARCHAR(1000), @at DATETIME2(0) = NULL,
    @request_id INT = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON; SET XACT_ABORT ON;
    INSERT INTO service_request (device_id, fault_description, created_at)
    VALUES (@device_id, @fault_description, ISNULL(@at, SYSDATETIME()));
    SET @request_id = SCOPE_IDENTITY();
END;
GO

CREATE PROCEDURE dbo.usp_assign_technician               -- FR-02
    @request_id INT, @technician_id INT, @assigned_by_id INT, @at DATETIME2(0) = NULL
AS
BEGIN
    SET NOCOUNT ON; SET XACT_ABORT ON;
    UPDATE service_request
       SET assigned_technician_id = @technician_id, assigned_by_id = @assigned_by_id,
           assigned_at = ISNULL(@at, SYSDATETIME()), status = 'ASSIGNED'
     WHERE request_id = @request_id AND status = 'NEW';
    IF @@ROWCOUNT = 0 THROW 50100, N'FR-02: Request not found or not in status NEW.', 1;
END;
GO

CREATE PROCEDURE dbo.usp_record_examination              -- FR-03
    @request_id INT, @technician_id INT, @diagnosis NVARCHAR(1000), @at DATETIME2(0) = NULL
AS
BEGIN
    SET NOCOUNT ON; SET XACT_ABORT ON;
    UPDATE service_request
       SET diagnosis = @diagnosis, examined_at = ISNULL(@at, SYSDATETIME()), status = 'UNDER_INSPECTION'
     WHERE request_id = @request_id AND status = 'ASSIGNED' AND assigned_technician_id = @technician_id;
    IF @@ROWCOUNT = 0 THROW 50101, N'FR-03: Request not ASSIGNED to this technician.', 1;
END;
GO

CREATE PROCEDURE dbo.usp_create_quotation                -- FR-04
    @request_id INT, @technician_id INT, @labour_cost DECIMAL(10,2), @parts_cost DECIMAL(10,2),
    @estimated_days INT, @valid_until DATE, @at DATETIME2(0) = NULL, @quotation_id INT = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON; SET XACT_ABORT ON;
    BEGIN TRANSACTION;
        INSERT INTO quotation (request_id, technician_id, labour_cost, parts_cost, estimated_days, valid_until, created_at)
        VALUES (@request_id, @technician_id, @labour_cost, @parts_cost, @estimated_days, @valid_until, ISNULL(@at, SYSDATETIME()));
        SET @quotation_id = SCOPE_IDENTITY();
        UPDATE service_request SET status = 'QUOTED' WHERE request_id = @request_id;
    COMMIT TRANSACTION;
END;
GO

CREATE PROCEDURE dbo.usp_decide_quotation                -- FR-05
    @quotation_id INT, @decision VARCHAR(10), @at DATETIME2(0) = NULL
AS
BEGIN
    SET NOCOUNT ON; SET XACT_ABORT ON;
    IF @decision NOT IN ('ACCEPTED', 'REJECTED')
        THROW 50102, N'FR-05: Decision must be ACCEPTED or REJECTED.', 1;
    BEGIN TRANSACTION;
        UPDATE quotation SET decision = @decision, decided_at = ISNULL(@at, SYSDATETIME())
         WHERE quotation_id = @quotation_id AND decision = 'PENDING';
        IF @@ROWCOUNT = 0 THROW 50103, N'BR-05: Quotation not found or already decided.', 1;
        UPDATE sr SET status = CASE WHEN @decision = 'ACCEPTED' THEN 'APPROVED' ELSE 'CLOSED' END
          FROM service_request sr JOIN quotation q ON q.request_id = sr.request_id
         WHERE q.quotation_id = @quotation_id;
    COMMIT TRANSACTION;
END;
GO

CREATE PROCEDURE dbo.usp_start_repair                    -- FR-06 (start), BR-01
    @quotation_id INT, @technician_id INT, @at DATETIME2(0) = NULL, @repair_id INT = NULL OUTPUT
AS
BEGIN
    SET NOCOUNT ON; SET XACT_ABORT ON;
    BEGIN TRANSACTION;
        -- the composite FK fk_repair_accepted_quotation rejects non-ACCEPTED quotations
        INSERT INTO repair (quotation_id, technician_id, started_at)
        VALUES (@quotation_id, @technician_id, ISNULL(@at, SYSDATETIME()));
        SET @repair_id = SCOPE_IDENTITY();
        UPDATE sr SET status = 'IN_REPAIR'
          FROM service_request sr JOIN quotation q ON q.request_id = sr.request_id
         WHERE q.quotation_id = @quotation_id;
    COMMIT TRANSACTION;
END;
GO

CREATE PROCEDURE dbo.usp_complete_repair                 -- FR-06 (completion)
    @repair_id INT, @work_performed NVARCHAR(1000), @at DATETIME2(0) = NULL
AS
BEGIN
    SET NOCOUNT ON; SET XACT_ABORT ON;
    BEGIN TRANSACTION;
        UPDATE repair SET completed_at = ISNULL(@at, SYSDATETIME()), work_performed = @work_performed
         WHERE repair_id = @repair_id AND completed_at IS NULL;
        IF @@ROWCOUNT = 0 THROW 50104, N'FR-06: Repair not found or already completed.', 1;
        UPDATE sr SET status = 'REPAIRED'
          FROM service_request sr
          JOIN quotation q ON q.request_id = sr.request_id
          JOIN repair r ON r.quotation_id = q.quotation_id
         WHERE r.repair_id = @repair_id;
    COMMIT TRANSACTION;
END;
GO

CREATE PROCEDURE dbo.usp_deliver_device                  -- FR-07
    @request_id INT, @delivered_by_id INT, @received_by_name NVARCHAR(100), @at DATETIME2(0) = NULL
AS
BEGIN
    SET NOCOUNT ON; SET XACT_ABORT ON;
    BEGIN TRANSACTION;
        INSERT INTO delivery (request_id, delivered_by_id, delivered_at, received_by_name)
        VALUES (@request_id, @delivered_by_id, ISNULL(@at, SYSDATETIME()), @received_by_name);
        UPDATE service_request SET status = 'DELIVERED' WHERE request_id = @request_id;
    COMMIT TRANSACTION;
END;
GO

PRINT 'schema.sql completed: 7 tables, 5 triggers, 8 stored procedures.';
GO
