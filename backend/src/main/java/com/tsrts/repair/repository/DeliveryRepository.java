package com.tsrts.repair.repository;

import com.tsrts.repair.domain.Delivery;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface DeliveryRepository extends JpaRepository<Delivery, Integer> {

    Optional<Delivery> findByRequestId(int requestId);
}
