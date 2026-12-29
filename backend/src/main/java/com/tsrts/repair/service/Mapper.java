package com.tsrts.repair.service;

import com.tsrts.repair.domain.Customer;
import com.tsrts.repair.domain.Delivery;
import com.tsrts.repair.domain.Device;
import com.tsrts.repair.domain.Employee;
import com.tsrts.repair.domain.Quotation;
import com.tsrts.repair.domain.Repair;
import com.tsrts.repair.domain.ServiceRequest;
import com.tsrts.repair.web.dto.Responses.CustomerContact;
import com.tsrts.repair.web.dto.Responses.DeliveryInfo;
import com.tsrts.repair.web.dto.Responses.DeviceInfo;
import com.tsrts.repair.web.dto.Responses.DeviceName;
import com.tsrts.repair.web.dto.Responses.Person;
import com.tsrts.repair.web.dto.Responses.QuotationInfo;
import com.tsrts.repair.web.dto.Responses.RepairInfo;
import com.tsrts.repair.web.dto.Responses.RequestDetail;
import com.tsrts.repair.web.dto.Responses.RequestSummary;

/** Entity to response conversions shared by the services. */
final class Mapper {

    private Mapper() {
    }

    static Person person(Employee employee) {
        return employee == null ? null : new Person(employee.getId(), employee.getFullName());
    }

    static DeviceInfo device(Device device) {
        return new DeviceInfo(device.getId(), device.getDeviceType(), device.getBrand(), device.getModel(),
                device.getSerialNumber());
    }

    static DeviceName deviceName(Device device) {
        return new DeviceName(device.getDeviceType(), device.getBrand(), device.getModel());
    }

    static RequestSummary summary(ServiceRequest request, Quotation quotation) {
        Customer customer = request.getDevice().getCustomer();
        return new RequestSummary(request.getId(), request.getRequestNo(), request.getStatus(),
                request.getStatus().label(), request.getCreatedAt(), request.getFaultDescription(),
                new Person(customer.getId(), customer.getFullName()), device(request.getDevice()),
                person(request.getTechnician()),
                quotation == null ? null : quotation.getTotalAmount(),
                quotation == null ? null : quotation.getDecision());
    }

    static RequestDetail detail(ServiceRequest request, Quotation quotation, Repair repair, Delivery delivery) {
        Customer customer = request.getDevice().getCustomer();
        return new RequestDetail(request.getId(), request.getRequestNo(), request.getStatus(),
                request.getStatus().label(), request.getCreatedAt(), request.getFaultDescription(),
                new CustomerContact(customer.getId(), customer.getFullName(), customer.getPhone(), customer.getEmail()),
                device(request.getDevice()), person(request.getTechnician()), person(request.getAssignedBy()),
                request.getAssignedAt(), request.getDiagnosis(), request.getExaminedAt(),
                quotation(quotation), repair(repair), delivery(delivery),
                Timeline.of(request, quotation, repair, delivery));
    }

    private static QuotationInfo quotation(Quotation q) {
        return q == null ? null : new QuotationInfo(q.getId(), q.getLabourCost(), q.getPartsCost(), q.getTotalAmount(),
                q.getEstimatedDays(), q.getValidUntil(), q.getDecision(), q.getCreatedAt(), q.getDecidedAt());
    }

    private static RepairInfo repair(Repair r) {
        return r == null ? null
                : new RepairInfo(r.getId(), r.getStartedAt(), r.getCompletedAt(), r.getWorkPerformed());
    }

    private static DeliveryInfo delivery(Delivery d) {
        return d == null ? null
                : new DeliveryInfo(d.getId(), d.getDeliveredAt(), d.getReceivedByName(), person(d.getDeliveredBy()));
    }
}
