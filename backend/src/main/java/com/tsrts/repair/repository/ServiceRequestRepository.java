package com.tsrts.repair.repository;

import com.tsrts.repair.domain.DeviceType;
import com.tsrts.repair.domain.Quotation;
import com.tsrts.repair.domain.RequestStatus;
import com.tsrts.repair.domain.ServiceRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ServiceRequestRepository extends JpaRepository<ServiceRequest, Integer> {

    /** A request with its quotation, or null when it has not been quoted yet. */
    record WithQuotation(ServiceRequest request, Quotation quotation) {
    }

    interface CountByStatus {
        RequestStatus getStatus();

        long getTotal();
    }

    /** Null customerId or technicianId means "any". */
    @Query("""
            select sr, q from ServiceRequest sr
            join fetch sr.device d
            join fetch d.customer c
            left join fetch sr.technician t
            left join Quotation q on q.request = sr
            where sr.status in :statuses
              and (:customerId is null or c.id = :customerId)
              and (:technicianId is null or t.id = :technicianId)
            """)
    List<Object[]> findRows(Collection<RequestStatus> statuses, Integer customerId, Integer technicianId, Sort sort);

    default List<WithQuotation> search(Collection<RequestStatus> statuses, Integer customerId, Integer technicianId,
                                       Sort sort) {
        return withQuotations(findRows(statuses, customerId, technicianId, sort));
    }

    private static List<WithQuotation> withQuotations(List<Object[]> rows) {
        return rows.stream()
                .map(row -> new WithQuotation((ServiceRequest) row[0], (Quotation) row[1]))
                .toList();
    }

    /** FR-09: every condition must hold; both ends of the date range are included. */
    @Query("""
            select sr, q from ServiceRequest sr
            join fetch sr.device d
            join fetch d.customer c
            left join fetch sr.technician t
            left join Quotation q on q.request = sr
            where sr.createdAt between :from and :to
              and sr.status in :statuses
              and d.deviceType in :deviceTypes
            order by sr.createdAt desc, sr.id desc
            """)
    List<Object[]> findReportRows(LocalDateTime from, LocalDateTime to, Collection<RequestStatus> statuses,
                                  Collection<DeviceType> deviceTypes);

    default List<WithQuotation> report(LocalDateTime from, LocalDateTime to, Collection<RequestStatus> statuses,
                                       Collection<DeviceType> deviceTypes) {
        return withQuotations(findReportRows(from, to, statuses, deviceTypes));
    }

    @Query("""
            select sr from ServiceRequest sr
            join fetch sr.device d
            join fetch d.customer
            left join fetch sr.technician
            left join fetch sr.assignedBy
            where sr.id = :id
            """)
    Optional<ServiceRequest> findDetailById(int id);

    @Query("""
            select sr from ServiceRequest sr
            join fetch sr.device d
            join fetch d.customer
            where sr.requestNo = :requestNo
            """)
    Optional<ServiceRequest> findByRequestNo(String requestNo);

    @Query("select sr.status as status, count(sr) as total from ServiceRequest sr group by sr.status")
    List<CountByStatus> countByStatus();

    @Query("select sr.createdAt from ServiceRequest sr where sr.createdAt >= :from")
    List<LocalDateTime> findCreationTimesSince(LocalDateTime from);
}
