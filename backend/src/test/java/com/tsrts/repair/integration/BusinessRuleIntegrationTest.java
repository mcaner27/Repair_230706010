package com.tsrts.repair.integration;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataAccessException;

import com.tsrts.repair.service.ApiException;
import com.tsrts.repair.web.SqlErrorTranslator;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Map;

import static com.tsrts.repair.service.UserRole.CUSTOMER;
import static com.tsrts.repair.service.UserRole.SERVICE_EMPLOYEE;
import static com.tsrts.repair.service.UserRole.TECHNICIAN;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowableOfType;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** At least one negative test per business rule; every test also checks that nothing was stored. */
@DisplayName("Business rules BR-01..BR-07 against SQL Server")
class BusinessRuleIntegrationTest extends IntegrationTestBase {

    @Autowired
    private SqlErrorTranslator translator;

    @Test
    @DisplayName("TC-06 BR-01: repair cannot start while the quotation is pending")
    void TC06_BR01_repairCannotStartWithoutAcceptedQuotation() throws Exception {
        int id = quoted();

        send(TECHNICIAN, technician, "/requests/" + id + "/repair", Map.of())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("BR-01"))
                .andExpect(jsonPath("$.message").value("Müşteri teklifi kabul etmeden onarım başlatılamaz."));

        assertThat(statusOf(id)).isEqualTo("QUOTED");
        assertThat(repairsOf(id)).isZero();
    }

    @Test
    @DisplayName("TC-07 BR-02: rejection closes the request and no repair can follow")
    void TC07_BR02_rejectedQuotationClosesRequestWithoutRepair() throws Exception {
        int id = quoted();

        send(CUSTOMER, customer, "/requests/" + id + "/quotation/decision", Map.of("decision", "REJECTED"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CLOSED"))
                .andExpect(jsonPath("$.timeline.length()").value(5));
        send(TECHNICIAN, technician, "/requests/" + id + "/repair", Map.of())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("BR-01"));

        assertThat(statusOf(id)).isEqualTo("CLOSED");
        assertThat(repairsOf(id)).isZero();
    }

    @Test
    @DisplayName("BR-02: a request cannot be closed while its quotation is not rejected")
    void BR02_requestCannotBeClosedWithoutRejection() throws Exception {
        int id = quoted();

        assertThat(errorOfDirectStatusChange(id, "CLOSED").getCode()).isEqualTo("BR-02");
        assertThat(statusOf(id)).isEqualTo("QUOTED");
    }

    @Test
    @DisplayName("TC-08 BR-03: a request has at most one quotation")
    void TC08_BR03_secondQuotationIsRejected() throws Exception {
        int id = quoted();

        send(TECHNICIAN, technician, "/requests/" + id + "/quotation",
                quote("1.00", "1.00", 1, LocalDate.now().plusDays(1)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("BR-03"));

        assertThat(jdbc.queryForObject("SELECT SUM(total_amount) FROM quotation WHERE request_id = ?",
                BigDecimal.class, id)).isEqualByComparingTo("2100.00");
    }

    @Test
    @DisplayName("BR-03: a request has at most one repair")
    void BR03_secondRepairIsRejected() throws Exception {
        int id = inRepair();

        send(TECHNICIAN, technician, "/requests/" + id + "/repair", Map.of())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("BR-03"));

        assertThat(repairsOf(id)).isEqualTo(1);
    }

    @Test
    @DisplayName("TC-04 BR-04: only a technician can be assigned")
    void TC04_BR04_serviceEmployeeCannotBeAssignedAsTechnician() throws Exception {
        int id = submitted();

        send(SERVICE_EMPLOYEE, serviceEmployee, "/requests/" + id + "/assignment",
                Map.of("technicianId", serviceEmployee))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("BR-04"));

        assertThat(statusOf(id)).isEqualTo("NEW");
    }

    @Test
    @DisplayName("BR-04: only the assigned technician can quote and repair")
    void BR04_otherTechnicianCannotQuoteOrRepair() throws Exception {
        int inspected = underInspection();
        send(TECHNICIAN, otherTechnician, "/requests/" + inspected + "/quotation",
                quote("1.00", "1.00", 1, LocalDate.now()))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("BR-04"));
        assertThat(statusOf(inspected)).isEqualTo("UNDER_INSPECTION");

        int approved = decided("ACCEPTED");
        send(TECHNICIAN, otherTechnician, "/requests/" + approved + "/repair", Map.of())
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("BR-04"));
        assertThat(statusOf(approved)).isEqualTo("APPROVED");
    }

    @Test
    @DisplayName("TC-09 BR-05: a decision is made only once")
    void TC09_BR05_secondDecisionIsRejected() throws Exception {
        int id = decided("ACCEPTED");

        send(CUSTOMER, customer, "/requests/" + id + "/quotation/decision", Map.of("decision", "REJECTED"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("BR-05"));

        assertThat(statusOf(id)).isEqualTo("APPROVED");
        assertThat(jdbc.queryForObject("SELECT decision FROM quotation WHERE request_id = ?", String.class, id))
                .isEqualTo("ACCEPTED");
    }

    @Test
    @DisplayName("TC-10 BR-06: no delivery before the repair is completed")
    void TC10_BR06_deviceCannotBeDeliveredBeforeRepairIsCompleted() throws Exception {
        int id = inRepair();

        send(SERVICE_EMPLOYEE, serviceEmployee, "/requests/" + id + "/delivery", Map.of("receivedByName", "Test"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("BR-06"));

        assertThat(statusOf(id)).isEqualTo("IN_REPAIR");
    }

    @Test
    @DisplayName("TC-11 BR-07: a status cannot be skipped")
    void TC11_BR07_statusCannotBeSkipped() throws Exception {
        int id = underInspection();

        assertThat(errorOfDirectStatusChange(id, "IN_REPAIR").getCode()).isEqualTo("BR-07");
        assertThat(statusOf(id)).isEqualTo("UNDER_INSPECTION");
    }

    /** The API offers no way to choose a status, so the trigger is tested with a direct update. */
    private ApiException errorOfDirectStatusChange(int requestId, String newStatus) {
        DataAccessException error = catchThrowableOfType(DataAccessException.class, () ->
                jdbc.update("UPDATE service_request SET status = ? WHERE request_id = ?", newStatus, requestId));
        assertThat(error).as("the database must reject the change").isNotNull();
        return translator.translate(error).orElseThrow();
    }

    private int repairsOf(int requestId) {
        return jdbc.queryForObject("SELECT COUNT(*) FROM repair r JOIN quotation q ON q.quotation_id = r.quotation_id "
                + "WHERE q.request_id = ?", Integer.class, requestId);
    }
}
