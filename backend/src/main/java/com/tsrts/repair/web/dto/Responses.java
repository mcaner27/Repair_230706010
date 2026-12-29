package com.tsrts.repair.web.dto;

import com.tsrts.repair.domain.DeviceType;
import com.tsrts.repair.domain.QuotationDecision;
import com.tsrts.repair.domain.RequestStatus;
import com.tsrts.repair.service.UserRole;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/** Response bodies of the API contract. */
public final class Responses {

    private Responses() {
    }

    public record User(int id, String fullName, UserRole role) {
    }

    public record Person(int id, String fullName) {
    }

    public record CustomerContact(int id, String fullName, String phone, String email) {
    }

    public record DeviceInfo(int id, DeviceType deviceType, String brand, String model, String serialNumber) {
    }

    public record DeviceName(DeviceType deviceType, String brand, String model) {
    }

    public record TechnicianInfo(int id, String fullName, String email, long openRequestCount) {
    }

    public enum StepState {
        DONE, CURRENT, UPCOMING
    }

    public record TimelineStep(RequestStatus status, String label, StepState state, LocalDateTime at) {
    }

    public record RequestSummary(int id, String requestNo, RequestStatus status, String statusLabel,
                                 LocalDateTime createdAt, String faultDescription, Person customer,
                                 DeviceInfo device, Person technician, BigDecimal quotationTotal,
                                 QuotationDecision quotationDecision) {
    }

    public record QuotationInfo(int id, BigDecimal labourCost, BigDecimal partsCost, BigDecimal totalAmount,
                                int estimatedDays, LocalDate validUntil, QuotationDecision decision,
                                LocalDateTime createdAt, LocalDateTime decidedAt) {
    }

    public record RepairInfo(int id, LocalDateTime startedAt, LocalDateTime completedAt, String workPerformed) {
    }

    public record DeliveryInfo(int id, LocalDateTime deliveredAt, String receivedByName, Person deliveredBy) {
    }

    public record RequestDetail(int id, String requestNo, RequestStatus status, String statusLabel,
                                LocalDateTime createdAt, String faultDescription, CustomerContact customer,
                                DeviceInfo device, Person technician, Person assignedBy, LocalDateTime assignedAt,
                                String diagnosis, LocalDateTime examinedAt, QuotationInfo quotation,
                                RepairInfo repair, DeliveryInfo delivery, List<TimelineStep> timeline) {
    }

    public record Tracking(String requestNo, RequestStatus status, String statusLabel, LocalDateTime createdAt,
                           DeviceName device, List<TimelineStep> timeline) {
    }

    public record OpenRequestRow(int requestId, String requestNo, RequestStatus status, String statusLabel,
                                 LocalDateTime createdAt, String customerName, DeviceName device,
                                 BigDecimal totalAmount, LocalDateTime quotationDate) {
    }

    public record PendingQuotationRow(int quotationId, int requestId, String requestNo, String customerName,
                                      DeviceName device, String technicianName, BigDecimal labourCost,
                                      BigDecimal partsCost, BigDecimal totalAmount, int estimatedDays,
                                      LocalDate validUntil, LocalDateTime quotationDate) {
    }

    public record RequestReport(int count, List<RequestSummary> items) {
    }

    public record Totals(long totalRequests, long openRequests, long awaitingAssignment, long pendingQuotations,
                         long awaitingDelivery) {
    }

    public record StatusCount(RequestStatus status, String label, long count) {
    }

    public record DayCount(LocalDate date, long count) {
    }

    public record Workload(int technicianId, String fullName, long openRequestCount) {
    }

    public record Dashboard(Totals totals, List<StatusCount> statusCounts, List<DayCount> last7Days,
                            List<Workload> technicianWorkload) {
    }
}
