package com.tsrts.repair.service;

import com.tsrts.repair.domain.Device;
import com.tsrts.repair.domain.Quotation;
import com.tsrts.repair.domain.Repair;
import com.tsrts.repair.domain.ServiceRequest;
import com.tsrts.repair.repository.CustomerRepository;
import com.tsrts.repair.repository.DeviceRepository;
import com.tsrts.repair.repository.EmployeeRepository;
import com.tsrts.repair.repository.QuotationRepository;
import com.tsrts.repair.repository.RepairRepository;
import com.tsrts.repair.repository.ServiceRequestRepository;
import com.tsrts.repair.repository.WorkflowProcedures;
import com.tsrts.repair.web.dto.Requests;
import com.tsrts.repair.web.dto.Responses.RequestDetail;
import jakarta.persistence.EntityManager;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Write side (FR-01..FR-07). Checks that the records exist and belong to the user, then calls the
 * stored procedure; status and business rules are left to the database.
 */
@Service
@Transactional
public class WorkflowService {

    private final WorkflowProcedures procedures;
    private final RequestService requestService;
    private final ServiceRequestRepository requests;
    private final QuotationRepository quotations;
    private final RepairRepository repairs;
    private final DeviceRepository devices;
    private final CustomerRepository customers;
    private final EmployeeRepository employees;
    private final EntityManager entityManager;

    public WorkflowService(WorkflowProcedures procedures, RequestService requestService,
                           ServiceRequestRepository requests, QuotationRepository quotations,
                           RepairRepository repairs, DeviceRepository devices, CustomerRepository customers,
                           EmployeeRepository employees, EntityManager entityManager) {
        this.procedures = procedures;
        this.requestService = requestService;
        this.requests = requests;
        this.quotations = quotations;
        this.repairs = repairs;
        this.devices = devices;
        this.customers = customers;
        this.employees = employees;
        this.entityManager = entityManager;
    }

    /** FR-01 */
    public RequestDetail submit(CurrentUser customer, Requests.Submit body) {
        if ((body.deviceId() == null) == (body.device() == null)) {
            throw ApiException.validation("device", "Kayıtlı bir cihaz seçin veya yeni cihaz bilgisi girin.");
        }
        int deviceId = body.deviceId() != null
                ? ownDevice(customer, body.deviceId())
                : saveDevice(customer, body.device());
        int requestId = procedures.submitServiceRequest(deviceId, body.faultDescription().trim());
        return refreshed(customer, requestId);
    }

    /** FR-02 */
    public RequestDetail assign(CurrentUser employee, int requestId, int technicianId) {
        findRequest(requestId);
        if (!employees.existsById(technicianId)) {
            throw ApiException.notFound("Teknisyen bulunamadı.");
        }
        procedures.assignTechnician(requestId, technicianId, employee.id());
        return refreshed(employee, requestId);
    }

    /** FR-03 */
    public RequestDetail examine(CurrentUser technician, int requestId, String diagnosis) {
        findRequest(requestId);
        procedures.recordExamination(requestId, technician.id(), diagnosis.trim());
        return refreshed(technician, requestId);
    }

    /** FR-04 */
    public RequestDetail quote(CurrentUser technician, int requestId, Requests.Quote body) {
        findRequest(requestId);
        procedures.createQuotation(requestId, technician.id(), body.labourCost(), body.partsCost(),
                body.estimatedDays(), body.validUntil());
        return refreshed(technician, requestId);
    }

    /** FR-05 */
    public RequestDetail decide(CurrentUser customer, int requestId, Requests.Decide body) {
        RequestService.requireOwner(customer, findRequest(requestId));
        Quotation quotation = quotations.findByRequestId(requestId)
                .orElseThrow(() -> ApiException.conflict("FR-05", "Bu talep için henüz teklif hazırlanmadı."));
        procedures.decideQuotation(quotation.getId(), body.decision().name());
        return refreshed(customer, requestId);
    }

    /** FR-06, start */
    public RequestDetail startRepair(CurrentUser technician, int requestId) {
        findRequest(requestId);
        Quotation quotation = quotations.findByRequestId(requestId)
                .orElseThrow(() -> ApiException.conflict("BR-01",
                        "Müşteri teklifi kabul etmeden onarım başlatılamaz."));
        procedures.startRepair(quotation.getId(), technician.id());
        return refreshed(technician, requestId);
    }

    /** FR-06, completion. usp_complete_repair takes no technician, so ownership is checked here. */
    public RequestDetail completeRepair(CurrentUser technician, int requestId, String workPerformed) {
        ServiceRequest request = findRequest(requestId);
        if (request.getTechnician() == null || request.getTechnician().getId() != technician.id()) {
            throw ApiException.forbidden("Bu talep size atanmamış.");
        }
        Repair repair = quotations.findByRequestId(requestId)
                .flatMap(quotation -> repairs.findByQuotationId(quotation.getId()))
                .orElseThrow(() -> ApiException.conflict("FR-06", "Onarım henüz başlatılmadı."));
        procedures.completeRepair(repair.getId(), workPerformed.trim());
        return refreshed(technician, requestId);
    }

    /** FR-07 */
    public RequestDetail deliver(CurrentUser employee, int requestId, String receivedByName) {
        findRequest(requestId);
        procedures.deliverDevice(requestId, employee.id(), receivedByName.trim());
        return refreshed(employee, requestId);
    }

    private ServiceRequest findRequest(int requestId) {
        return requests.findDetailById(requestId)
                .orElseThrow(() -> ApiException.notFound("Servis talebi bulunamadı."));
    }

    private int ownDevice(CurrentUser customer, int deviceId) {
        Device device = devices.findById(deviceId)
                .orElseThrow(() -> ApiException.notFound("Cihaz bulunamadı."));
        if (device.getCustomer().getId() != customer.id()) {
            throw ApiException.forbidden("Bu cihaz size ait değil.");
        }
        return device.getId();
    }

    private int saveDevice(CurrentUser customer, Requests.NewDevice d) {
        return devices.saveAndFlush(new Device(customers.getReferenceById(customer.id()), d.deviceType(),
                d.brand().trim(), d.model().trim(), d.serialNumber().trim())).getId();
    }

    /** The procedure changed rows behind Hibernate's back, so cached entities are dropped before reading. */
    private RequestDetail refreshed(CurrentUser user, int requestId) {
        entityManager.clear();
        return requestService.detail(user, requestId);
    }
}
