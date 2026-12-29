package com.tsrts.repair.web;

import com.tsrts.repair.domain.DeviceType;
import com.tsrts.repair.domain.RequestStatus;
import com.tsrts.repair.service.ApiException;
import com.tsrts.repair.service.ReportService;
import com.tsrts.repair.web.dto.Responses.Dashboard;
import com.tsrts.repair.web.dto.Responses.OpenRequestRow;
import com.tsrts.repair.web.dto.Responses.PendingQuotationRow;
import com.tsrts.repair.web.dto.Responses.RequestReport;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

import static com.tsrts.repair.service.UserRole.SERVICE_EMPLOYEE;
import static com.tsrts.repair.service.UserRole.TECHNICIAN;

/** FR-08 lists, the filtered report (FR-09, FR-10) and the dashboard, for staff only. */
@RestController
@RequestMapping("/api")
public class ReportController {

    private final ReportService reports;

    public ReportController(ReportService reports) {
        this.reports = reports;
    }

    @AllowedRoles({SERVICE_EMPLOYEE, TECHNICIAN})
    @GetMapping("/reports/open-requests")
    public List<OpenRequestRow> openRequests(@RequestParam int technicianId) {
        return reports.openRequests(technicianId);
    }

    @AllowedRoles({SERVICE_EMPLOYEE, TECHNICIAN})
    @GetMapping("/reports/pending-quotations")
    public List<PendingQuotationRow> pendingQuotations() {
        return reports.pendingQuotations();
    }

    @AllowedRoles({SERVICE_EMPLOYEE, TECHNICIAN})
    @GetMapping("/reports/requests")
    public RequestReport filteredRequests(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) List<RequestStatus> status,
            @RequestParam(required = false) List<DeviceType> deviceType) {
        // Bound as a list: with a single value Spring would silently use the first one and drop the rest.
        if (deviceType != null && deviceType.size() > 1) {
            throw ApiException.validation("deviceType", "Yalnızca bir cihaz türü seçilebilir.");
        }
        return reports.filteredRequests(from, to, status,
                deviceType == null || deviceType.isEmpty() ? null : deviceType.getFirst());
    }

    @AllowedRoles({SERVICE_EMPLOYEE, TECHNICIAN})
    @GetMapping("/dashboard")
    public Dashboard dashboard() {
        return reports.dashboard();
    }
}
