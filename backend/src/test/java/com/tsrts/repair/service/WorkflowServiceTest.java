package com.tsrts.repair.service;

import com.tsrts.repair.domain.Customer;
import com.tsrts.repair.domain.Device;
import com.tsrts.repair.domain.Employee;
import com.tsrts.repair.domain.Quotation;
import com.tsrts.repair.domain.QuotationDecision;
import com.tsrts.repair.domain.ServiceRequest;
import com.tsrts.repair.repository.CustomerRepository;
import com.tsrts.repair.repository.DeviceRepository;
import com.tsrts.repair.repository.EmployeeRepository;
import com.tsrts.repair.repository.QuotationRepository;
import com.tsrts.repair.repository.RepairRepository;
import com.tsrts.repair.repository.ServiceRequestRepository;
import com.tsrts.repair.repository.WorkflowProcedures;
import com.tsrts.repair.web.dto.Requests;
import jakarta.persistence.EntityManager;
import org.assertj.core.api.ThrowableAssert.ThrowingCallable;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowableOfType;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
@DisplayName("WorkflowService with mocked repositories")
class WorkflowServiceTest {

    private static final int REQUEST = 40;
    private static final CurrentUser OWNER = new CurrentUser(1, UserRole.CUSTOMER);
    private static final CurrentUser STRANGER = new CurrentUser(2, UserRole.CUSTOMER);
    private static final CurrentUser DESK = new CurrentUser(10, UserRole.SERVICE_EMPLOYEE);
    private static final CurrentUser TECHNICIAN = new CurrentUser(20, UserRole.TECHNICIAN);
    private static final CurrentUser OTHER_TECHNICIAN = new CurrentUser(21, UserRole.TECHNICIAN);

    @Mock
    private WorkflowProcedures procedures;
    @Mock
    private RequestService requestService;
    @Mock
    private ServiceRequestRepository requests;
    @Mock
    private QuotationRepository quotations;
    @Mock
    private RepairRepository repairs;
    @Mock
    private DeviceRepository devices;
    @Mock
    private CustomerRepository customers;
    @Mock
    private EmployeeRepository employees;
    @Mock
    private EntityManager entityManager;
    @InjectMocks
    private WorkflowService service;

    @BeforeEach
    void requestOfOwnerAssignedToTechnician() {
        Customer customer = mock(Customer.class);
        when(customer.getId()).thenReturn(OWNER.id());
        Device device = mock(Device.class);
        when(device.getId()).thenReturn(5);
        when(device.getCustomer()).thenReturn(customer);
        Employee technician = mock(Employee.class);
        when(technician.getId()).thenReturn(TECHNICIAN.id());
        ServiceRequest request = mock(ServiceRequest.class);
        when(request.getDevice()).thenReturn(device);
        when(request.getTechnician()).thenReturn(technician);
        when(requests.findDetailById(REQUEST)).thenReturn(Optional.of(request));
        when(devices.findById(5)).thenReturn(Optional.of(device));
    }

    @Test
    @DisplayName("FR-01: exactly one of deviceId and device is required")
    void FR01_deviceIsRequiredExactlyOnce() {
        Requests.NewDevice device = new Requests.NewDevice(null, "A", "B", "C");

        assertThat(codeOf(() -> service.submit(OWNER, new Requests.Submit(null, null, "x")))).isEqualTo("VALIDATION");
        assertThat(codeOf(() -> service.submit(OWNER, new Requests.Submit(5, device, "x")))).isEqualTo("VALIDATION");
        verifyNoInteractions(procedures);
    }

    @Test
    @DisplayName("FR-01: another customer's device cannot be used")
    void FR01_foreignDeviceIsForbidden() {
        assertThat(codeOf(() -> service.submit(STRANGER, new Requests.Submit(5, null, "x")))).isEqualTo("FORBIDDEN");
        verifyNoInteractions(procedures);
    }

    @Test
    @DisplayName("FR-02: the procedure is called and the request is read again afterwards")
    void FR02_assignmentCallsProcedureThenReloads() {
        when(employees.existsById(20)).thenReturn(true);

        service.assign(DESK, REQUEST, 20);

        InOrder order = inOrder(procedures, entityManager, requestService);
        order.verify(procedures).assignTechnician(REQUEST, 20, DESK.id());
        order.verify(entityManager).clear();
        order.verify(requestService).detail(DESK, REQUEST);
    }

    @Test
    @DisplayName("FR-02: unknown request or technician")
    void FR02_unknownRequestOrTechnicianIsNotFound() {
        assertThat(codeOf(() -> service.assign(DESK, 999, 20))).isEqualTo("NOT_FOUND");
        assertThat(codeOf(() -> service.assign(DESK, REQUEST, 999))).isEqualTo("NOT_FOUND");
        verifyNoInteractions(procedures);
    }

    @Test
    @DisplayName("FR-05: only the owner can decide")
    void FR05_onlyOwnerCanDecide() {
        Quotation quotation = mock(Quotation.class);
        when(quotation.getId()).thenReturn(7);
        when(quotations.findByRequestId(REQUEST)).thenReturn(Optional.of(quotation));
        Requests.Decide accept = new Requests.Decide(QuotationDecision.ACCEPTED);

        assertThat(codeOf(() -> service.decide(STRANGER, REQUEST, accept))).isEqualTo("FORBIDDEN");
        verifyNoInteractions(procedures);

        service.decide(OWNER, REQUEST, accept);
        verify(procedures).decideQuotation(7, "ACCEPTED");
    }

    @Test
    @DisplayName("BR-01: a request without a quotation cannot be repaired")
    void BR01_repairWithoutQuotationIsRejected() {
        assertThat(codeOf(() -> service.startRepair(TECHNICIAN, REQUEST))).isEqualTo("BR-01");
        verifyNoInteractions(procedures);
    }

    @Test
    @DisplayName("BR-04, FR-06: another technician cannot complete the repair")
    void BR04_FR06_otherTechnicianCannotComplete() {
        assertThat(codeOf(() -> service.completeRepair(OTHER_TECHNICIAN, REQUEST, "x"))).isEqualTo("FORBIDDEN");
        verifyNoInteractions(procedures);
    }

    @Test
    @DisplayName("FR-06: a repair that has not started cannot be completed")
    void FR06_repairMustBeStartedBeforeCompletion() {
        assertThat(codeOf(() -> service.completeRepair(TECHNICIAN, REQUEST, "x"))).isEqualTo("FR-06");
        verifyNoInteractions(procedures);
    }

    private static String codeOf(ThrowingCallable call) {
        ApiException error = catchThrowableOfType(ApiException.class, call);
        assertThat(error).as("an ApiException is expected").isNotNull();
        return error.getCode();
    }
}
