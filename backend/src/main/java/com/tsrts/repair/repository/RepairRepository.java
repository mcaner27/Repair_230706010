package com.tsrts.repair.repository;

import com.tsrts.repair.domain.Repair;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface RepairRepository extends JpaRepository<Repair, Integer> {

    Optional<Repair> findByQuotationId(int quotationId);
}
