package com.tsrts.repair.repository;

import com.tsrts.repair.domain.Quotation;
import com.tsrts.repair.domain.QuotationDecision;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface QuotationRepository extends JpaRepository<Quotation, Integer> {

    Optional<Quotation> findByRequestId(int requestId);

    long countByDecision(QuotationDecision decision);

    @Query("""
            select q from Quotation q
            join fetch q.technician
            join fetch q.request sr
            join fetch sr.device d
            join fetch d.customer
            where q.decision = com.tsrts.repair.domain.QuotationDecision.PENDING
            order by q.createdAt, q.id
            """)
    List<Quotation> findPending();
}
