package com.tsrts.repair.web;

import com.tsrts.repair.domain.RequestStatus;
import com.tsrts.repair.service.ApiException;
import com.tsrts.repair.service.CurrentUser;
import com.tsrts.repair.service.RequestService;
import com.tsrts.repair.service.UserService;
import com.tsrts.repair.service.WorkflowService;
import com.tsrts.repair.web.dto.Requests;
import com.tsrts.repair.web.dto.Responses.DeviceInfo;
import com.tsrts.repair.web.dto.Responses.RequestDetail;
import com.tsrts.repair.web.dto.Responses.RequestSummary;
import com.tsrts.repair.web.dto.Responses.TechnicianInfo;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

import static com.tsrts.repair.service.UserRole.CUSTOMER;
import static com.tsrts.repair.service.UserRole.SERVICE_EMPLOYEE;
import static com.tsrts.repair.service.UserRole.TECHNICIAN;

/** Service requests and their workflow steps (FR-01..FR-07). */
@RestController
@RequestMapping("/api")
public class ServiceRequestController {

    private final RequestService requests;
    private final WorkflowService workflow;
    private final UserService users;

    public ServiceRequestController(RequestService requests, WorkflowService workflow, UserService users) {
        this.requests = requests;
        this.workflow = workflow;
        this.users = users;
    }

    @AllowedRoles(CUSTOMER)
    @GetMapping("/devices")
    public List<DeviceInfo> devices(CurrentUser user) {
        return requests.devicesOf(user.id());
    }

    @AllowedRoles({SERVICE_EMPLOYEE, TECHNICIAN})
    @GetMapping("/technicians")
    public List<TechnicianInfo> technicians() {
        return users.technicians();
    }

    @AllowedRoles({CUSTOMER, SERVICE_EMPLOYEE, TECHNICIAN})
    @GetMapping("/requests")
    public List<RequestSummary> list(CurrentUser user, @RequestParam(required = false) List<RequestStatus> status,
                                     @RequestParam(defaultValue = "newest") String sort) {
        if (!sort.equals("newest") && !sort.equals("oldest")) {
            throw ApiException.validation("sort", "Sıralama newest veya oldest olmalıdır.");
        }
        return requests.list(user, status, sort.equals("oldest"));
    }

    @AllowedRoles({CUSTOMER, SERVICE_EMPLOYEE, TECHNICIAN})
    @GetMapping("/requests/{id}")
    public RequestDetail detail(CurrentUser user, @PathVariable int id) {
        return requests.detail(user, id);
    }

    @AllowedRoles(CUSTOMER)
    @PostMapping("/requests")
    @ResponseStatus(HttpStatus.CREATED)
    public RequestDetail submit(CurrentUser user, @Valid @RequestBody Requests.Submit body) {
        return workflow.submit(user, body);
    }

    @AllowedRoles(SERVICE_EMPLOYEE)
    @PostMapping("/requests/{id}/assignment")
    public RequestDetail assign(CurrentUser user, @PathVariable int id, @Valid @RequestBody Requests.Assign body) {
        return workflow.assign(user, id, body.technicianId());
    }

    @AllowedRoles(TECHNICIAN)
    @PostMapping("/requests/{id}/examination")
    public RequestDetail examine(CurrentUser user, @PathVariable int id, @Valid @RequestBody Requests.Examine body) {
        return workflow.examine(user, id, body.diagnosis());
    }

    @AllowedRoles(TECHNICIAN)
    @PostMapping("/requests/{id}/quotation")
    public RequestDetail quote(CurrentUser user, @PathVariable int id, @Valid @RequestBody Requests.Quote body) {
        return workflow.quote(user, id, body);
    }

    @AllowedRoles(CUSTOMER)
    @PostMapping("/requests/{id}/quotation/decision")
    public RequestDetail decide(CurrentUser user, @PathVariable int id, @Valid @RequestBody Requests.Decide body) {
        return workflow.decide(user, id, body);
    }

    @AllowedRoles(TECHNICIAN)
    @PostMapping("/requests/{id}/repair")
    public RequestDetail startRepair(CurrentUser user, @PathVariable int id) {
        return workflow.startRepair(user, id);
    }

    @AllowedRoles(TECHNICIAN)
    @PostMapping("/requests/{id}/repair/completion")
    public RequestDetail completeRepair(CurrentUser user, @PathVariable int id,
                                        @Valid @RequestBody Requests.CompleteRepair body) {
        return workflow.completeRepair(user, id, body.workPerformed());
    }

    @AllowedRoles(SERVICE_EMPLOYEE)
    @PostMapping("/requests/{id}/delivery")
    public RequestDetail deliver(CurrentUser user, @PathVariable int id, @Valid @RequestBody Requests.Deliver body) {
        return workflow.deliver(user, id, body.receivedByName());
    }
}
