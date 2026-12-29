package com.tsrts.repair.integration;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.transaction.AfterTransaction;
import org.springframework.transaction.annotation.Transactional;

import static com.tsrts.repair.service.UserRole.CUSTOMER;
import static com.tsrts.repair.service.UserRole.SERVICE_EMPLOYEE;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Loads 10,000 requests inside a transaction that is rolled back after the test. */
@Transactional
@DisplayName("NFR-01 response time with 10,000 requests")
class PerformanceIntegrationTest extends IntegrationTestBase {

    private static final int LIMIT_MS = 2000;
    private static final int RUNS = 5;
    private static final int BATCH = 250;

    @Override
    void deleteOwnData() {
        // the rollback removes everything
    }

    /**
     * A rollback does not give identity values back. request_no keeps only five digits of the id, so
     * without this the numbers would run out after a few runs and new requests would be refused.
     */
    @AfterTransaction
    void giveRequestNumbersBack() {
        int last = jdbc.queryForObject("SELECT ISNULL(MAX(request_id), 0) FROM service_request", Integer.class);
        jdbc.execute("DBCC CHECKIDENT ('dbo.service_request', RESEED, " + last + ") WITH NO_INFOMSGS");
    }

    @Test
    @DisplayName("TC-16 NFR-01: both FR-08 lists answer within 2 seconds")
    void TC16_NFR01_FR08_listsAnswerWithinTwoSeconds() throws Exception {
        send(CUSTOMER, customer, "/requests", newRequest("Load test")).andExpect(status().isCreated());
        loadRequests();

        long openRequests = slowest("/reports/open-requests?technicianId=" + technician, 2500);
        long pendingQuotations = slowest("/reports/pending-quotations", 2000);

        System.out.printf("NFR-01 slowest of %d runs: open-requests %d ms, pending-quotations %d ms%n",
                RUNS, openRequests, pendingQuotations);
        assertThat(openRequests).isLessThanOrEqualTo(LIMIT_MS);
        assertThat(pendingQuotations).isLessThanOrEqualTo(LIMIT_MS);
    }

    @Test
    @DisplayName("TC-27 NFR-01: the filtered report answers within 2 seconds, even without a filter")
    void TC27_NFR01_FR09_filteredReportAnswersWithinTwoSeconds() throws Exception {
        send(CUSTOMER, customer, "/requests", newRequest("Load test")).andExpect(status().isCreated());
        loadRequests();

        long all = slowest("/reports/requests", 10_000);
        long filtered = slowest("/reports/requests?status=QUOTED&deviceType=PHONE&to=9999-12-31", 0);

        System.out.printf("NFR-01 slowest of %d runs: report without filter %d ms, with filters %d ms%n",
                RUNS, all, filtered);
        assertThat(all).isLessThanOrEqualTo(LIMIT_MS);
        assertThat(filtered).isLessThanOrEqualTo(LIMIT_MS);
    }

    private long slowest(String path, int minimumRows) throws Exception {
        long slowest = 0;
        for (int i = 0; i < RUNS; i++) {
            long start = System.nanoTime();
            var result = fetch(SERVICE_EMPLOYEE, serviceEmployee, path).andExpect(status().isOk());
            slowest = Math.max(slowest, (System.nanoTime() - start) / 1_000_000);
            JsonNode body = body(result);
            JsonNode rows = body.has("items") ? body.get("items") : body;
            assertThat(rows.size()).isGreaterThanOrEqualTo(minimumRows);
        }
        return slowest;
    }

    /** 2,500 open requests for the technician; 2,000 quotations of the other technician wait for a decision. */
    private void loadRequests() {
        int device = jdbc.queryForObject("SELECT device_id FROM device WHERE customer_id = ?", Integer.class, customer);
        jdbc.update("""
                INSERT INTO service_request (device_id, fault_description, created_at)
                SELECT TOP (10000) ?, N'Load test', DATEADD(DAY, -1, SYSDATETIME())
                FROM sys.all_objects a CROSS JOIN sys.all_objects b""", device);
        int first = jdbc.queryForObject("SELECT MIN(request_id) FROM service_request WHERE device_id = ? "
                + "AND fault_description = N'Load test' AND created_at < DATEADD(HOUR, -1, SYSDATETIME())",
                Integer.class, device);
        inBatches(first, 0, 2500, "UPDATE service_request SET status = 'ASSIGNED', assigned_at = SYSDATETIME(), "
                + "assigned_technician_id = " + technician + ", assigned_by_id = " + serviceEmployee);
        inBatches(first, 2500, 7500, "UPDATE service_request SET status = 'ASSIGNED', assigned_at = SYSDATETIME(), "
                + "assigned_technician_id = " + otherTechnician + ", assigned_by_id = " + serviceEmployee);
        inBatches(first, 5500, 7500, "UPDATE service_request SET status = 'UNDER_INSPECTION', "
                + "diagnosis = N'Load test', examined_at = DATEADD(MINUTE, 1, SYSDATETIME())");
        inBatches(first, 5500, 7500, "INSERT INTO quotation (request_id, technician_id, labour_cost, parts_cost, "
                + "estimated_days, valid_until) SELECT request_id, assigned_technician_id, 100, 200, 3, "
                + "DATEADD(DAY, 14, SYSDATETIME()) FROM service_request");
        inBatches(first, 5500, 7500, "UPDATE service_request SET status = 'QUOTED'");
    }

    /** The triggers compare every changed row with every other one, so small batches load much faster. */
    private void inBatches(int first, int from, int to, String sql) {
        for (int start = from; start < to; start += BATCH) {
            jdbc.update(sql + " WHERE request_id BETWEEN ? AND ?", first + start, first + start + BATCH - 1);
        }
    }
}
