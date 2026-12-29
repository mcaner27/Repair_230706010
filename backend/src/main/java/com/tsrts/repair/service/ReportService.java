package com.tsrts.repair.service;

import com.tsrts.repair.domain.DeviceType;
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
import com.tsrts.repair.web.dto.Responses.RequestReport;
import com.tsrts.repair.web.dto.Responses.RequestSummary;
import com.tsrts.repair.web.dto.Responses.StatusCount;
import com.tsrts.repair.web.dto.Responses.Totals;
import com.tsrts.repair.web.dto.Responses.Workload;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.Arrays;
import java.util.Collection;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/** The two FR-08 lists, the filtered report (FR-09, FR-10) and the dashboard figures. */
@Service
@Transactional(readOnly = true)
public class ReportService {

    private static final int DASHBOARD_DAYS = 7;
    /** Range of the DATE and DATETIME2 types of SQL Server. */
    private static final LocalDate MIN_DATE = LocalDate.of(1, 1, 1);
    private static final LocalDate MAX_DATE = LocalDate.of(9999, 12, 31);
    /** created_at has a precision of one second. */
    private static final LocalTime END_OF_DAY = LocalTime.of(23, 59, 59);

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

    /** FR-09, FR-10; a null or empty criterion is not applied. */
    public RequestReport filteredRequests(LocalDate from, LocalDate to, Collection<RequestStatus> statuses,
                                          DeviceType deviceType) {
        LocalDate first = dateOrDefault("from", from, MIN_DATE);
        LocalDate last = dateOrDefault("to", to, MAX_DATE);
        if (last.isBefore(first)) {
            throw ApiException.validation("to", "Bitiş tarihi başlangıç tarihinden önce olamaz.");
        }
        List<RequestSummary> items = requests.report(first.atStartOfDay(), last.atTime(END_OF_DAY),
                        statuses == null || statuses.isEmpty() ? EnumSet.allOf(RequestStatus.class) : statuses,
                        deviceType == null ? EnumSet.allOf(DeviceType.class) : EnumSet.of(deviceType)).stream()
                .map(row -> Mapper.summary(row.request(), row.quotation()))
                .toList();
        return new RequestReport(items.size(), items);
    }

    private static LocalDate dateOrDefault(String field, LocalDate date, LocalDate defaultDate) {
        if (date == null) {
            return defaultDate;
        }
        if (date.isBefore(MIN_DATE) || date.isAfter(MAX_DATE)) {
            throw ApiException.validation(field, "Tarih geçersiz.");
        }
        return date;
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
