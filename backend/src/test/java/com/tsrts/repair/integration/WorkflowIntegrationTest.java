package com.tsrts.repair.integration;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import com.fasterxml.jackson.databind.JsonNode;

import java.time.LocalDate;
import java.util.Map;

import static com.tsrts.repair.service.UserRole.CUSTOMER;
import static com.tsrts.repair.service.UserRole.SERVICE_EMPLOYEE;
import static com.tsrts.repair.service.UserRole.TECHNICIAN;
import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@DisplayName("Workflow FR-01..FR-07 against SQL Server")
class WorkflowIntegrationTest extends IntegrationTestBase {

    @Test
    @DisplayName("TC-12 FR-01..FR-07: complete workflow from request to delivery")
    void TC12_FR01toFR07_completeWorkflowEndsDelivered() throws Exception {
        int id = inRepair();
        send(TECHNICIAN, technician, "/requests/" + id + "/repair/completion", Map.of("workPerformed", "Port değişti"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REPAIRED"));
        JsonNode detail = body(send(SERVICE_EMPLOYEE, serviceEmployee, "/requests/" + id + "/delivery",
                Map.of("receivedByName", "Test Müşteri")).andExpect(status().isOk()));

        assertThat(detail.get("status").asText()).isEqualTo("DELIVERED");
        assertThat(detail.at("/quotation/totalAmount").decimalValue()).isEqualByComparingTo("2100.00");
        assertThat(detail.at("/quotation/decision").asText()).isEqualTo("ACCEPTED");
        assertThat(detail.at("/repair/workPerformed").asText()).isEqualTo("Port değişti");
        assertThat(detail.at("/delivery/receivedByName").asText()).isEqualTo("Test Müşteri");
        assertThat(detail.at("/delivery/deliveredBy/id").asInt()).isEqualTo(serviceEmployee);
        assertThat(detail.get("timeline")).hasSize(8).allSatisfy(step -> assertThat(step.get("at").isNull()).isFalse());
    }

    @Test
    @DisplayName("TC-01 FR-01: a new request starts as NEW with a number and a creation time")
    void TC01_FR01_newRequestIsStoredAsNew() throws Exception {
        send(CUSTOMER, customer, "/requests", newRequest("Şarj olmuyor, ığüşöç"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("NEW"))
                .andExpect(jsonPath("$.requestNo").value(startsWith("SR-")))
                .andExpect(jsonPath("$.createdAt").isNotEmpty())
                .andExpect(jsonPath("$.faultDescription").value("Şarj olmuyor, ığüşöç"));
    }

    @Test
    @DisplayName("TC-02 FR-01: a blank fault description is rejected")
    void TC02_FR01_blankFaultDescriptionIsRejected() throws Exception {
        send(CUSTOMER, customer, "/requests", newRequest("   "))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION"))
                .andExpect(jsonPath("$.fields.faultDescription").isNotEmpty());

        assertThat(ownRequestCount()).isZero();
    }

    @Test
    @DisplayName("TC-03 FR-01: fault description limit is 1000 characters")
    void TC03_FR01_faultDescriptionLengthBoundary() throws Exception {
        send(CUSTOMER, customer, "/requests", newRequest("ş".repeat(1000))).andExpect(status().isCreated());
        send(CUSTOMER, customer, "/requests", newRequest("ş".repeat(1001)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION"));

        assertThat(ownRequestCount()).isEqualTo(1);
    }

    @Test
    @DisplayName("FR-01: a failed request does not leave a device behind")
    void FR01_duplicateSerialNumberIsRejected() throws Exception {
        Map<String, Object> request = newRequest("Ekran kırık");
        send(CUSTOMER, customer, "/requests", request).andExpect(status().isCreated());
        send(CUSTOMER, otherCustomer, "/requests", request)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("FR-01"));

        fetch(CUSTOMER, otherCustomer, "/devices").andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    @DisplayName("FR-02: an assigned request cannot be assigned again")
    void FR02_assignedRequestCannotBeReassigned() throws Exception {
        int id = assigned();

        send(SERVICE_EMPLOYEE, serviceEmployee, "/requests/" + id + "/assignment",
                Map.of("technicianId", otherTechnician))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("FR-02"));
        fetch(SERVICE_EMPLOYEE, serviceEmployee, "/requests/" + id)
                .andExpect(jsonPath("$.technician.id").value(technician));
    }

    @Test
    @DisplayName("FR-02: the review list has only NEW requests, oldest first")
    void FR02_reviewListShowsOnlyNewRequestsOldestFirst() throws Exception {
        int waiting = submitted();
        int alreadyAssigned = assigned();

        JsonNode list = body(fetch(SERVICE_EMPLOYEE, serviceEmployee, "/requests?status=NEW&sort=oldest")
                .andExpect(status().isOk()));

        assertThat(list).allSatisfy(row -> assertThat(row.get("status").asText()).isEqualTo("NEW"));
        assertThat(list.findValuesAsText("createdAt")).isSorted();
        assertThat(list).extracting(row -> row.get("id").asInt()).contains(waiting).doesNotContain(alreadyAssigned);
    }

    @Test
    @DisplayName("FR-03: only the assigned technician can record the examination")
    void FR03_otherTechnicianCannotRecordExamination() throws Exception {
        int id = assigned();

        send(TECHNICIAN, otherTechnician, "/requests/" + id + "/examination", Map.of("diagnosis", "x"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("FR-03"));
        assertThat(statusOf(id)).isEqualTo("ASSIGNED");
    }

    @Test
    @DisplayName("TC-05 FR-04: boundaries of cost, duration and validity date")
    void TC05_FR04_quotationBoundaries() throws Exception {
        int id = underInspection();
        LocalDate today = LocalDate.now();

        for (Map<String, Object> invalid : java.util.List.of(
                quote("0.00", "0.00", 1, today),
                quote("-0.01", "5.00", 1, today),
                quote("0.01", "0.00", 0, today),
                quote("0.01", "0.00", 1, today.minusDays(1)))) {
            send(TECHNICIAN, technician, "/requests/" + id + "/quotation", invalid)
                    .andExpect(status().isUnprocessableEntity())
                    .andExpect(jsonPath("$.code").value("FR-04"));
            assertThat(statusOf(id)).isEqualTo("UNDER_INSPECTION");
        }
        send(TECHNICIAN, technician, "/requests/" + id + "/quotation", quote("0.01", "0.00", 1, today))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("QUOTED"))
                .andExpect(jsonPath("$.quotation.totalAmount").value(0.01));
    }

    @Test
    @DisplayName("FR-05: a customer cannot decide on another customer's quotation")
    void FR05_otherCustomerCannotDecide() throws Exception {
        int id = quoted();

        send(CUSTOMER, otherCustomer, "/requests/" + id + "/quotation/decision", Map.of("decision", "ACCEPTED"))
                .andExpect(status().isForbidden());
        assertThat(statusOf(id)).isEqualTo("QUOTED");
    }

    @Test
    @DisplayName("FR-06: only the assigned technician can complete the repair")
    void FR06_otherTechnicianCannotCompleteRepair() throws Exception {
        int id = inRepair();

        send(TECHNICIAN, otherTechnician, "/requests/" + id + "/repair/completion", Map.of("workPerformed", "x"))
                .andExpect(status().isForbidden());
        assertThat(statusOf(id)).isEqualTo("IN_REPAIR");
    }

    private int ownRequestCount() {
        return jdbc.queryForObject("SELECT COUNT(*) FROM service_request sr JOIN device d "
                + "ON d.device_id = sr.device_id WHERE d.customer_id = ?", Integer.class, customer);
    }
}
