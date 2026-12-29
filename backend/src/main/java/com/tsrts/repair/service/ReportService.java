package com.tsrts.repair.service;

import com.tsrts.repair.domain.EmployeeRole;
import com.tsrts.repair.domain.Quotation;
import com.tsrts.repair.domain.QuotationDecision;
import com.tsrts.repair.domain.RequestStatus;
import com.tsrts.repair.domain.ServiceRequest;
import com.tsrts.repair.repository.EmployeeRepository;
import com.tsrts.repair.repository.QuotationRepository;
import com.tsrts.repair.repository.ServiceRequestRepository;
import com.tsrts.repair.web.dto.Responses.Dashboard;
import com.tsrts.repair.web.dto.Responses.DayCount;
import com.tsrts.repair.web.dto.Responses.OpenRequestRow;
import com.tsrts.repair.web.dto.Responses.PendingQuotationRow;
import com.tsrts.repair.web.dto.Responses.StatusCount;
import com.tsrts.repair.web.dto.Responses.Totals;
import com.tsrts.repair.web.dto.Responses.Workload;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/** The two FR-08 lists and the dashboard figures. */
@Service
@Transactional(readOnly = true)
public class ReportService {

    private static final int DASHBOARD_DAYS = 7;

    private final ServiceRequestRepository requests;
    private final QuotationRepository quotations;
    private final EmployeeRepository employees;

    public ReportService(ServiceRequestRepository requests, QuotationRepository quotations,
                         EmployeeRepository employees) {
        this.requests = requests;
        this.quotations = quotations;
        this.employees = employees;
    }

    /** FR-08 (a) */
    public List<OpenRequestRow> openRequests(int technicianId) {
        if (!employees.existsByIdAndRole(technicianId, EmployeeRole.TECHNICIAN)) {
            throw ApiException.notFound("Teknisyen bulunamadı.");
        }
        return requests.search(RequestStatus.openStatuses(), null, technicianId, Sort.by("createdAt", "id")).stream()
                .map(row -> openRequestRow(row.request(), row.quotation()))
                .toList();
    }

    /** FR-08 (b) */
    public List<PendingQuotationRow> pendingQuotations() {
        return quotations.findPending().stream().map(q -> {
            ServiceRequest request = q.getRequest();
            return new PendingQuotationRow(q.getId(), request.getId(), request.getRequestNo(),
                    request.getDevice().getCustomer().getFullName(), Mapper.deviceName(request.getDevice()),
                    q.getTechnician().getFullName(), q.getLabourCost(), q.getPartsCost(), q.getTotalAmount(),
                    q.getEstimatedDays(), q.getValidUntil(), q.getCreatedAt());
        }).toList();
    }

    public Dashboard dashboard() {
        Map<RequestStatus, Long> counts = new EnumMap<>(RequestStatus.class);
        requests.countByStatus().forEach(row -> counts.put(row.getStatus(), row.getTotal()));
        long total = counts.values().stream().mapToLong(Long::longValue).sum();
        long open = RequestStatus.openStatuses().stream().mapToLong(s -> counts.getOrDefault(s, 0L)).sum();
        Totals totals = new Totals(total, open, counts.getOrDefault(RequestStatus.NEW, 0L),
                quotations.countByDecision(QuotationDecision.PENDING),
                counts.getOrDefault(RequestStatus.REPAIRED, 0L));
        List<StatusCount> statusCounts = Arrays.stream(RequestStatus.values())
                .map(s -> new StatusCount(s, s.label(), counts.getOrDefault(s, 0L))).toList();
        return new Dashboard(totals, statusCounts, lastDays(LocalDate.now()), workload());
    }

    private List<DayCount> lastDays(LocalDate today) {
        LocalDate first = today.minusDays(DASHBOARD_DAYS - 1);
        Map<LocalDate, Long> perDay = requests.findCreationTimesSince(first.atStartOfDay()).stream()
                .map(LocalDateTime::toLocalDate)
                .collect(Collectors.groupingBy(Function.identity(), Collectors.counting()));
        return first.datesUntil(today.plusDays(1))
                .map(day -> new DayCount(day, perDay.getOrDefault(day, 0L))).toList();
    }

    private List<Workload> workload() {
        return employees.findTechnicianLoads(RequestStatus.openStatuses()).stream()
                .map(t -> new Workload(t.getId(), t.getFullName(), t.getOpenRequestCount()))
                .sorted(Comparator.comparingLong(Workload::openRequestCount).reversed())
                .toList();
    }

    private static OpenRequestRow openRequestRow(ServiceRequest request, Quotation quotation) {
        return new OpenRequestRow(request.getId(), request.getRequestNo(), request.getStatus(),
                request.getStatus().label(), request.getCreatedAt(), request.getDevice().getCustomer().getFullName(),
                Mapper.deviceName(request.getDevice()),
                quotation == null ? null : quotation.getTotalAmount(),
                quotation == null ? null : quotation.getCreatedAt());
    }
}
