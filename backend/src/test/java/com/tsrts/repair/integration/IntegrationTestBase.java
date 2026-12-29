package com.tsrts.repair.integration;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tsrts.repair.service.UserRole;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import java.time.LocalDate;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

import static com.tsrts.repair.service.UserRole.CUSTOMER;
import static com.tsrts.repair.service.UserRole.SERVICE_EMPLOYEE;
import static com.tsrts.repair.service.UserRole.TECHNICIAN;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Runs against the real SQL Server. Requests commit like in production, so a test can check what is
 * really stored after an error. Each test creates its own people and devices and deletes only those.
 */
@SpringBootTest(properties = "server.servlet.encoding.force=true")
@AutoConfigureMockMvc
abstract class IntegrationTestBase {

    @Autowired
    protected MockMvc mvc;
    @Autowired
    protected JdbcTemplate jdbc;
    @Autowired
    protected ObjectMapper json;

    protected String tag;
    protected String phone;
    protected String email;
    protected int customer;
    protected int otherCustomer;
    protected int serviceEmployee;
    protected int technician;
    protected int otherTechnician;

    @BeforeEach
    void createPeople() {
        tag = "IT-" + UUID.randomUUID().toString().substring(0, 13);
        phone = randomPhone();
        email = tag.toLowerCase() + "@example.com";
        customer = insertCustomer("Test Müşteri", phone, email);
        otherCustomer = insertCustomer("Diğer Müşteri", randomPhone(), null);
        serviceEmployee = insertEmployee("Test Görevli", SERVICE_EMPLOYEE);
        technician = insertEmployee("Test Teknisyen", TECHNICIAN);
        otherTechnician = insertEmployee("Diğer Teknisyen", TECHNICIAN);
    }

    @AfterEach
    void deleteOwnData() {
        String ownRequests = "(SELECT sr.request_id FROM service_request sr JOIN device d ON d.device_id = sr.device_id "
                + "WHERE d.customer_id IN (" + customer + ", " + otherCustomer + "))";
        jdbc.update("DELETE FROM delivery WHERE request_id IN " + ownRequests);
        jdbc.update("DELETE FROM repair WHERE quotation_id IN (SELECT quotation_id FROM quotation WHERE request_id IN "
                + ownRequests + ")");
        jdbc.update("DELETE FROM quotation WHERE request_id IN " + ownRequests);
        jdbc.update("DELETE FROM service_request WHERE request_id IN " + ownRequests);
        jdbc.update("DELETE FROM device WHERE customer_id IN (?, ?)", customer, otherCustomer);
        jdbc.update("DELETE FROM customer WHERE customer_id IN (?, ?)", customer, otherCustomer);
        jdbc.update("DELETE FROM employee WHERE employee_id IN (?, ?, ?)", serviceEmployee, technician, otherTechnician);
    }

    private int insertCustomer(String name, String customerPhone, String customerEmail) {
        return jdbc.queryForObject("INSERT INTO customer (full_name, phone, email) OUTPUT inserted.customer_id "
                + "VALUES (?, ?, ?)", Integer.class, name, customerPhone, customerEmail);
    }

    private int insertEmployee(String name, UserRole role) {
        return jdbc.queryForObject("INSERT INTO employee (full_name, email, role) OUTPUT inserted.employee_id "
                + "VALUES (?, ?, ?)", Integer.class, name, UUID.randomUUID() + "@tsrts.local", role.name());
    }

    private static String randomPhone() {
        return "0" + ThreadLocalRandom.current().nextLong(5_000_000_000L, 6_000_000_000L);
    }

    // ---- HTTP helpers ----

    protected ResultActions send(UserRole role, int userId, String path, Object body) throws Exception {
        return mvc.perform(post("/api" + path).header("X-User-Role", role).header("X-User-Id", userId)
                .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body)));
    }

    protected ResultActions fetch(UserRole role, int userId, String path) throws Exception {
        return mvc.perform(get("/api" + path).header("X-User-Role", role).header("X-User-Id", userId));
    }

    protected JsonNode body(ResultActions result) throws Exception {
        return json.readTree(result.andReturn().getResponse().getContentAsByteArray());
    }

    protected Map<String, Object> newRequest(String faultDescription) {
        return Map.of("faultDescription", faultDescription, "device", Map.of("deviceType", "PHONE", "brand", "Test",
                "model", "Model", "serialNumber", tag + "-" + ThreadLocalRandom.current().nextInt(1_000_000)));
    }

    protected static Map<String, Object> quote(String labour, String parts, int days, LocalDate validUntil) {
        return Map.of("labourCost", new java.math.BigDecimal(labour), "partsCost", new java.math.BigDecimal(parts),
                "estimatedDays", days, "validUntil", validUntil);
    }

    // ---- workflow steps; each expects success ----

    protected int submitted() throws Exception {
        return body(send(CUSTOMER, customer, "/requests", newRequest("Şarj olmuyor"))
                .andExpect(status().isCreated())).get("id").asInt();
    }

    protected int assigned() throws Exception {
        int id = submitted();
        ok(send(SERVICE_EMPLOYEE, serviceEmployee, "/requests/" + id + "/assignment", Map.of("technicianId", technician)));
        return id;
    }

    protected int underInspection() throws Exception {
        int id = assigned();
        ok(send(TECHNICIAN, technician, "/requests/" + id + "/examination", Map.of("diagnosis", "Port arızalı")));
        return id;
    }

    protected int quoted() throws Exception {
        int id = underInspection();
        ok(send(TECHNICIAN, technician, "/requests/" + id + "/quotation",
                quote("650.00", "1450.00", 3, LocalDate.now().plusDays(14))));
        return id;
    }

    protected int decided(String decision) throws Exception {
        int id = quoted();
        ok(send(CUSTOMER, customer, "/requests/" + id + "/quotation/decision", Map.of("decision", decision)));
        return id;
    }

    protected int inRepair() throws Exception {
        int id = decided("ACCEPTED");
        ok(send(TECHNICIAN, technician, "/requests/" + id + "/repair", Map.of()));
        return id;
    }

    private static void ok(ResultActions result) throws Exception {
        result.andExpect(status().isOk());
    }

    protected String statusOf(int requestId) {
        return jdbc.queryForObject("SELECT status FROM service_request WHERE request_id = ?", String.class, requestId);
    }
}
