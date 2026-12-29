package com.tsrts.repair.repository;

import org.springframework.jdbc.core.CallableStatementCallback;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.sql.Date;
import java.sql.Types;
import java.time.LocalDate;

/** Calls the stored procedures of schema.sql, one per functional requirement (FR-01..FR-07). */
@Repository
public class WorkflowProcedures {

    private final JdbcTemplate jdbc;

    public WorkflowProcedures(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** FR-01; returns the id of the new request. */
    public int submitServiceRequest(int deviceId, String faultDescription) {
        Integer id = jdbc.execute("{call dbo.usp_submit_service_request(?, ?, ?, ?)}",
                (CallableStatementCallback<Integer>) call -> {
                    call.setInt(1, deviceId);
                    call.setString(2, faultDescription);
                    call.setNull(3, Types.TIMESTAMP);
                    call.registerOutParameter(4, Types.INTEGER);
                    call.execute();
                    return call.getInt(4);
                });
        return id;
    }

    /** FR-02 */
    public void assignTechnician(int requestId, int technicianId, int assignedById) {
        jdbc.update("EXEC dbo.usp_assign_technician @request_id = ?, @technician_id = ?, @assigned_by_id = ?",
                requestId, technicianId, assignedById);
    }

    /** FR-03 */
    public void recordExamination(int requestId, int technicianId, String diagnosis) {
        jdbc.update("EXEC dbo.usp_record_examination @request_id = ?, @technician_id = ?, @diagnosis = ?",
                requestId, technicianId, diagnosis);
    }

    /** FR-04 */
    public void createQuotation(int requestId, int technicianId, BigDecimal labourCost, BigDecimal partsCost,
                                int estimatedDays, LocalDate validUntil) {
        jdbc.update("EXEC dbo.usp_create_quotation @request_id = ?, @technician_id = ?, @labour_cost = ?, "
                        + "@parts_cost = ?, @estimated_days = ?, @valid_until = ?",
                requestId, technicianId, labourCost, partsCost, estimatedDays, Date.valueOf(validUntil));
    }

    /** FR-05 */
    public void decideQuotation(int quotationId, String decision) {
        jdbc.update("EXEC dbo.usp_decide_quotation @quotation_id = ?, @decision = ?", quotationId, decision);
    }

    /** FR-06, start */
    public void startRepair(int quotationId, int technicianId) {
        jdbc.update("EXEC dbo.usp_start_repair @quotation_id = ?, @technician_id = ?", quotationId, technicianId);
    }

    /** FR-06, completion */
    public void completeRepair(int repairId, String workPerformed) {
        jdbc.update("EXEC dbo.usp_complete_repair @repair_id = ?, @work_performed = ?", repairId, workPerformed);
    }

    /** FR-07 */
    public void deliverDevice(int requestId, int deliveredById, String receivedByName) {
        jdbc.update("EXEC dbo.usp_deliver_device @request_id = ?, @delivered_by_id = ?, @received_by_name = ?",
                requestId, deliveredById, receivedByName);
    }
}
