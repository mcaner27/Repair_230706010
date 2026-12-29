package com.tsrts.repair.repository;

import com.tsrts.repair.domain.Device;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DeviceRepository extends JpaRepository<Device, Integer> {

    List<Device> findByCustomerIdOrderById(int customerId);
}
