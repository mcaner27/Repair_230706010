package com.tsrts.repair.web;

import com.tsrts.repair.service.ReportService;
import com.tsrts.repair.web.dto.Responses.Dashboard;
import com.tsrts.repair.web.dto.Responses.OpenRequestRow;
import com.tsrts.repair.web.dto.Responses.PendingQuotationRow;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

import static com.tsrts.repair.service.UserRole.SERVICE_EMPLOYEE;
import static com.tsrts.repair.service.UserRole.TECHNICIAN;

/** FR-08 lists and the dashboard, for staff only. */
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
    @GetMapping("/dashboard")
    public Dashboard dashboard() {
        return reports.dashboard();
    }
}
