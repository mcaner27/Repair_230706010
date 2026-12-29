package com.tsrts.repair.service;

import com.tsrts.repair.domain.EmployeeRole;
import com.tsrts.repair.domain.RequestStatus;
import com.tsrts.repair.repository.CustomerRepository;
import com.tsrts.repair.repository.EmployeeRepository;
import com.tsrts.repair.web.dto.Responses.TechnicianInfo;
import com.tsrts.repair.web.dto.Responses.User;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** Users for the login screen and the assignment screen. */
@Service
@Transactional(readOnly = true)
public class UserService {

    private final CustomerRepository customers;
    private final EmployeeRepository employees;

    public UserService(CustomerRepository customers, EmployeeRepository employees) {
        this.customers = customers;
        this.employees = employees;
    }

    public List<User> list(UserRole role) {
        if (role == UserRole.CUSTOMER) {
            return customers.findAllByOrderByFullName().stream()
                    .map(c -> new User(c.getId(), c.getFullName(), role)).toList();
        }
        return employees.findByRoleAndActiveTrueOrderByFullName(EmployeeRole.valueOf(role.name())).stream()
                .map(e -> new User(e.getId(), e.getFullName(), role)).toList();
    }

    public boolean exists(CurrentUser user) {
        return user.role() == UserRole.CUSTOMER
                ? customers.existsById(user.id())
                : employees.existsByIdAndRoleAndActiveTrue(user.id(), EmployeeRole.valueOf(user.role().name()));
    }

    public List<TechnicianInfo> technicians() {
        return employees.findTechnicianLoads(RequestStatus.openStatuses()).stream()
                .map(t -> new TechnicianInfo(t.getId(), t.getFullName(), t.getEmail(), t.getOpenRequestCount()))
                .toList();
    }
}
