package com.tsrts.repair.integration;

import com.fasterxml.jackson.databind.JsonNode;
import com.tsrts.repair.service.UserRole;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.Map;

import static com.tsrts.repair.service.UserRole.CUSTOMER;
import static com.tsrts.repair.service.UserRole.SERVICE_EMPLOYEE;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Requests are dated 2001, where no other data exists, so exact counts can be checked. */
@DisplayName("Filtered reporting module FR-09, FR-10 against SQL Server")
class FilteredReportIntegrationTest extends IntegrationTestBase {

    @Test
    @DisplayName("TC-17 FR-09, FR-10: date, status and device type are applied together")
    void TC17_FR09_FR10_allCriteriaAreAppliedTogether() throws Exception {
        int match = submitted("PHONE", "2001-05-05T10:00:00");
        submitted("LAPTOP", "2001-05-05T10:00:00");
        submitted("PHONE", "2001-05-06T10:00:00");
        int assigned = assigned();
        openedAt(assigned, "2001-05-05T10:00:00");

        JsonNode report = report("from=2001-05-05&to=2001-05-05&status=NEW&deviceType=PHONE");

        assertThat(report.get("count").asInt()).isEqualTo(1);
        assertThat(report.get("items")).extracting(item -> item.get("id").asInt()).containsExactly(match);
        assertThat(report("from=2001-05-05&to=2001-05-05&status=NEW&status=ASSIGNED&deviceType=PHONE").get("items"))
                .extracting(item -> item.get("id").asInt()).containsExactly(assigned, match);
    }

    @Test
    @DisplayName("TC-18 FR-09: the first and last day are included, one second outside is not")
    void TC18_FR09_dateRangeBoundaries() throws Exception {
        submitted("PHONE", "2001-03-09T23:59:59");
        int firstSecond = submitted("PHONE", "2001-03-10T00:00:00");
        int lastSecond = submitted("PHONE", "2001-03-12T23:59:59");
        submitted("PHONE", "2001-03-13T00:00:00");

        JsonNode report = report("from=2001-03-10&to=2001-03-12");

        assertThat(report.get("count").asInt()).isEqualTo(2);
        assertThat(report.get("items")).extracting(item -> item.get("id").asInt())
                .containsExactly(lastSecond, firstSecond);
    }

    @Test
    @DisplayName("TC-19 FR-10: no match gives an empty list and 0")
    void TC19_FR10_noMatchReturnsEmptyListAndZero() throws Exception {
        JsonNode report = report("from=1990-01-01&to=1990-01-01");

        assertThat(report.get("count").asInt()).isZero();
        assertThat(report.get("items").isArray()).isTrue();
        assertThat(report.get("items")).isEmpty();
    }

    @ParameterizedTest(name = "TC20_FR09 {0} -> {1}")
    @CsvSource({"from=2026-12-02&to=2026-12-01,to", "from=2026-02-30,from", "status=DONE,status",
            "deviceType=CAR,deviceType", "deviceType=APPLIANCE,deviceType", "to=%2B10000-01-01,to"})
    void TC20_FR09_invalidFilterIsRejected(String query, String field) throws Exception {
        fetch(SERVICE_EMPLOYEE, serviceEmployee, "/reports/requests?" + query)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION"))
                .andExpect(jsonPath("$.fields." + field).isNotEmpty());
    }

    @Test
    @DisplayName("TC-20 FR-09: the last supported date is valid")
    void TC20_FR09_lastSupportedDateIsAccepted() throws Exception {
        int id = submitted();

        assertThat(report("to=9999-12-31").get("items")).extracting(item -> item.get("id").asInt()).contains(id);
    }

    @Test
    @DisplayName("TC-21 FR-10: the report follows a status change")
    void TC21_FR10_reportFollowsStatusChange() throws Exception {
        int id = submitted("PHONE", "2001-07-07T10:00:00");
        String day = "from=2001-07-07&to=2001-07-07&status=";
        assertThat(report(day + "NEW").get("count").asInt()).isEqualTo(1);
        assertThat(report(day + "ASSIGNED").get("count").asInt()).isZero();

        send(SERVICE_EMPLOYEE, serviceEmployee, "/requests/" + id + "/assignment", Map.of("technicianId", technician))
                .andExpect(status().isOk());

        assertThat(report(day + "NEW").get("count").asInt()).isZero();
        assertThat(report(day + "ASSIGNED").get("count").asInt()).isEqualTo(1);
    }

    @Test
    @DisplayName("TC-22 FR-09: customers and anonymous users cannot read the report")
    void TC22_FR09_reportIsForStaffOnly() throws Exception {
        fetch(CUSTOMER, customer, "/reports/requests").andExpect(status().isForbidden());
        mvc.perform(get("/api/reports/requests")).andExpect(status().isUnauthorized());
        fetch(UserRole.TECHNICIAN, technician, "/reports/requests").andExpect(status().isOk());
    }

    @ParameterizedTest(name = "TC25_FR09 {0}")
    @ValueSource(strings = {"deviceType=PHONE&deviceType=LAPTOP", "deviceType=PHONE,LAPTOP"})
    void TC25_FR09_secondDeviceTypeIsRejected(String query) throws Exception {
        fetch(SERVICE_EMPLOYEE, serviceEmployee, "/reports/requests?" + query)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.deviceType").isNotEmpty());
    }

    @Test
    @DisplayName("TC-26 FR-09: empty parameters are not applied")
    void TC26_FR09_emptyParametersAreNotApplied() throws Exception {
        submitted();

        assertThat(report("from=&to=&status=&deviceType=").get("count").asInt())
                .isEqualTo(report("").get("count").asInt())
                .isPositive();
    }

    private JsonNode report(String query) throws Exception {
        return body(fetch(SERVICE_EMPLOYEE, serviceEmployee, "/reports/requests?" + query).andExpect(status().isOk()));
    }

    private int submitted(String deviceType, String openedAt) throws Exception {
        int id = submitted();
        jdbc.update("UPDATE device SET device_type = ? WHERE device_id = "
                + "(SELECT device_id FROM service_request WHERE request_id = ?)", deviceType, id);
        openedAt(id, openedAt);
        return id;
    }

    private void openedAt(int requestId, String time) {
        jdbc.update("UPDATE service_request SET created_at = CAST(? AS DATETIME2(0)) WHERE request_id = ?",
                time, requestId);
    }
}
