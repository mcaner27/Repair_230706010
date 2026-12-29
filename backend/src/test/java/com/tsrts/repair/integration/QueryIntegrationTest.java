package com.tsrts.repair.integration;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.http.MediaType;

import java.util.Map;

import static com.tsrts.repair.service.UserRole.CUSTOMER;
import static com.tsrts.repair.service.UserRole.SERVICE_EMPLOYEE;
import static com.tsrts.repair.service.UserRole.TECHNICIAN;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@DisplayName("Lists, tracking, dashboard and access control against SQL Server")
class QueryIntegrationTest extends IntegrationTestBase {

    @Test
    @DisplayName("TC-13 FR-08: open requests of a technician and pending quotations")
    void TC13_FR08_listsShowOnlyOpenRequestsAndPendingQuotations() throws Exception {
        int open = quoted();
        int closed = decided("REJECTED");

        fetch(SERVICE_EMPLOYEE, serviceEmployee, "/reports/open-requests?technicianId=" + technician)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].requestId").value(open))
                .andExpect(jsonPath("$[0].customerName").value("Test Müşteri"))
                .andExpect(jsonPath("$[0].totalAmount").value(2100.00));

        JsonNode pending = body(fetch(SERVICE_EMPLOYEE, serviceEmployee, "/reports/pending-quotations")
                .andExpect(status().isOk()));
        assertThat(pending).extracting(row -> row.get("requestId").asInt()).contains(open).doesNotContain(closed);
    }

    @Test
    @DisplayName("TC-14 Tracking: the contact must belong to the customer")
    void TC14_TRACK_requestIsShownOnlyWithMatchingContact() throws Exception {
        int id = submitted();
        String number = jdbc.queryForObject("SELECT request_no FROM service_request WHERE request_id = ?",
                String.class, id);
        String spaced = "+90 " + phone.substring(1, 4) + " " + phone.substring(4);

        for (String contact : new String[]{phone, spaced, email.toUpperCase(java.util.Locale.ROOT)}) {
            track(number, contact).andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value("NEW"))
                    .andExpect(jsonPath("$.timeline.length()").value(8))
                    .andExpect(jsonPath("$.customer").doesNotExist());
        }
        track(number, "05000000000").andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Talep numarası veya iletişim bilgisi hatalı."));
        track("SR-99999999", phone).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Talep numarası veya iletişim bilgisi hatalı."));
    }

    @Test
    @DisplayName("TC-15 Access: identity, ownership and role are checked")
    void TC15_AUTH_accessIsCheckedByIdentityOwnerAndRole() throws Exception {
        int id = submitted();

        mvc.perform(get("/api/requests/" + id)).andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
        fetch(CUSTOMER, otherCustomer, "/requests/" + id).andExpect(status().isForbidden());
        send(CUSTOMER, customer, "/requests/" + id + "/assignment", Map.of("technicianId", technician))
                .andExpect(status().isForbidden());
        fetch(TECHNICIAN, serviceEmployee, "/dashboard").andExpect(status().isUnauthorized());

        assertThat(statusOf(id)).isEqualTo("NEW");
    }

    @Test
    @DisplayName("Lists: customers and technicians see only their own requests")
    void LIST_scopeDependsOnRole() throws Exception {
        int id = assigned();

        fetch(CUSTOMER, customer, "/requests").andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(id));
        fetch(CUSTOMER, otherCustomer, "/requests").andExpect(jsonPath("$.length()").value(0));
        fetch(TECHNICIAN, technician, "/requests").andExpect(jsonPath("$.length()").value(1));
        fetch(TECHNICIAN, otherTechnician, "/requests").andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    @DisplayName("Dashboard: a new request is counted")
    void DASH_newRequestIsCounted() throws Exception {
        JsonNode before = body(fetch(SERVICE_EMPLOYEE, serviceEmployee, "/dashboard").andExpect(status().isOk()));
        submitted();
        JsonNode after = body(fetch(SERVICE_EMPLOYEE, serviceEmployee, "/dashboard"));

        for (String path : new String[]{"/totals/totalRequests", "/totals/openRequests", "/statusCounts/0/count",
                "/last7Days/6/count"}) {
            assertThat(after.at(path).asLong()).as(path).isEqualTo(before.at(path).asLong() + 1);
        }
        assertThat(after.get("statusCounts")).hasSize(9);
        assertThat(after.get("last7Days")).hasSize(7);
    }

    private org.springframework.test.web.servlet.ResultActions track(String number, String contact) throws Exception {
        return mvc.perform(post("/api/track").contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("requestNo", number, "contact", contact))));
    }
}
