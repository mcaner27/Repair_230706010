package com.tsrts.repair.service;

import com.tsrts.repair.domain.Delivery;
import com.tsrts.repair.domain.Quotation;
import com.tsrts.repair.domain.Repair;
import com.tsrts.repair.domain.RequestStatus;
import com.tsrts.repair.domain.ServiceRequest;
import com.tsrts.repair.repository.DeliveryRepository;
import com.tsrts.repair.repository.DeviceRepository;
import com.tsrts.repair.repository.QuotationRepository;
import com.tsrts.repair.repository.RepairRepository;
import com.tsrts.repair.repository.ServiceRequestRepository;
import com.tsrts.repair.web.dto.Responses.DeviceInfo;
import com.tsrts.repair.web.dto.Responses.RequestDetail;
import com.tsrts.repair.web.dto.Responses.RequestSummary;
import com.tsrts.repair.web.dto.Responses.Tracking;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.EnumSet;
import java.util.List;
import java.util.Locale;

/** Read side: request lists, request detail and public tracking. */
@Service
@Transactional(readOnly = true)
public class RequestService {

    private final ServiceRequestRepository requests;
    private final QuotationRepository quotations;
    private final RepairRepository repairs;
    private final DeliveryRepository deliveries;
    private final DeviceRepository devices;

    public RequestService(ServiceRequestRepository requests, QuotationRepository quotations, RepairRepository repairs,
                          DeliveryRepository deliveries, DeviceRepository devices) {
        this.requests = requests;
        this.quotations = quotations;
        this.repairs = repairs;
        this.deliveries = deliveries;
        this.devices = devices;
    }

    public List<DeviceInfo> devicesOf(int customerId) {
        return devices.findByCustomerIdOrderById(customerId).stream().map(Mapper::device).toList();
    }

    /** Customers and technicians only see their own requests; an empty status filter means all statuses. */
    public List<RequestSummary> list(CurrentUser user, Collection<RequestStatus> statuses, boolean oldestFirst) {
        Collection<RequestStatus> filter = statuses == null || statuses.isEmpty()
                ? EnumSet.allOf(RequestStatus.class) : statuses;
        Sort sort = Sort.by(oldestFirst ? Sort.Direction.ASC : Sort.Direction.DESC, "createdAt", "id");
        return requests.search(filter,
                        user.role() == UserRole.CUSTOMER ? user.id() : null,
                        user.role() == UserRole.TECHNICIAN ? user.id() : null, sort).stream()
                .map(row -> Mapper.summary(row.request(), row.quotation()))
                .toList();
    }

    public RequestDetail detail(CurrentUser user, int requestId) {
        ServiceRequest request = requests.findDetailById(requestId)
                .orElseThrow(() -> ApiException.notFound("Servis talebi bulunamadı."));
        requireOwner(user, request);
        Steps steps = loadSteps(request);
        return Mapper.detail(request, steps.quotation(), steps.repair(), steps.delivery());
    }

    /** The same error is used for an unknown number and a wrong contact, so numbers cannot be probed. */
    public Tracking track(String requestNo, String contact) {
        ServiceRequest request = requests.findByRequestNo(requestNo.trim().toUpperCase(Locale.ROOT))
                .filter(r -> ContactMatcher.matches(contact, r.getDevice().getCustomer()))
                .orElseThrow(() -> ApiException.notFound("Talep numarası veya iletişim bilgisi hatalı."));
        Steps steps = loadSteps(request);
        return new Tracking(request.getRequestNo(), request.getStatus(), request.getStatus().label(),
                request.getCreatedAt(), Mapper.deviceName(request.getDevice()),
                Timeline.of(request, steps.quotation(), steps.repair(), steps.delivery()));
    }

    static void requireOwner(CurrentUser user, ServiceRequest request) {
        if (user.role() == UserRole.CUSTOMER && request.getDevice().getCustomer().getId() != user.id()) {
            throw ApiException.forbidden("Bu talep size ait değil.");
        }
    }

    private record Steps(Quotation quotation, Repair repair, Delivery delivery) {
    }

    private Steps loadSteps(ServiceRequest request) {
        Quotation quotation = quotations.findByRequestId(request.getId()).orElse(null);
        Repair repair = quotation == null ? null : repairs.findByQuotationId(quotation.getId()).orElse(null);
        return new Steps(quotation, repair, deliveries.findByRequestId(request.getId()).orElse(null));
    }
}
