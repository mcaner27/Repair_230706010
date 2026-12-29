package com.tsrts.repair.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import org.hibernate.annotations.Nationalized;

import java.time.LocalDateTime;

/** Read-only mapping; rows are written by the stored procedures because the table has triggers. */
@Entity
@Table(name = "service_request")
public class ServiceRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "request_id")
    private Integer id;

    @Column(name = "request_no", insertable = false, updatable = false)
    private String requestNo;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "device_id")
    private Device device;

    @Nationalized
    @Column(name = "fault_description")
    private String faultDescription;

    @Enumerated(EnumType.STRING)
    @Column(name = "status")
    private RequestStatus status;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assigned_technician_id")
    private Employee technician;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assigned_by_id")
    private Employee assignedBy;

    @Column(name = "assigned_at")
    private LocalDateTime assignedAt;

    @Nationalized
    @Column(name = "diagnosis")
    private String diagnosis;

    @Column(name = "examined_at")
    private LocalDateTime examinedAt;

    protected ServiceRequest() {
    }

    public Integer getId() {
        return id;
    }

    public String getRequestNo() {
        return requestNo;
    }

    public Device getDevice() {
        return device;
    }

    public String getFaultDescription() {
        return faultDescription;
    }

    public RequestStatus getStatus() {
        return status;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public Employee getTechnician() {
        return technician;
    }

    public Employee getAssignedBy() {
        return assignedBy;
    }

    public LocalDateTime getAssignedAt() {
        return assignedAt;
    }

    public String getDiagnosis() {
        return diagnosis;
    }

    public LocalDateTime getExaminedAt() {
        return examinedAt;
    }
}
