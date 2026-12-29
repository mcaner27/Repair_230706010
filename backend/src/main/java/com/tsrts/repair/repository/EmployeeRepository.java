package com.tsrts.repair.repository;

import com.tsrts.repair.domain.Employee;
import com.tsrts.repair.domain.EmployeeRole;
import com.tsrts.repair.domain.RequestStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.List;

public interface EmployeeRepository extends JpaRepository<Employee, Integer> {

    interface TechnicianLoad {
        int getId();

        String getFullName();

        String getEmail();

        long getOpenRequestCount();
    }

    List<Employee> findByRoleAndActiveTrueOrderByFullName(EmployeeRole role);

    boolean existsByIdAndRoleAndActiveTrue(int id, EmployeeRole role);

    boolean existsByIdAndRole(int id, EmployeeRole role);

    @Query("""
            select e.id as id, e.fullName as fullName, e.email as email, count(sr.id) as openRequestCount
            from Employee e
            left join ServiceRequest sr on sr.technician = e and sr.status in :openStatuses
            where e.role = com.tsrts.repair.domain.EmployeeRole.TECHNICIAN and e.active = true
            group by e.id, e.fullName, e.email
            order by e.fullName
            """)
    List<TechnicianLoad> findTechnicianLoads(Collection<RequestStatus> openStatuses);
}
