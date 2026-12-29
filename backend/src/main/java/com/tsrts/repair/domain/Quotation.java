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
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/** Read-only mapping; rows are written by the stored procedures because the table has triggers. */
@Entity
@Table(name = "quotation")
public class Quotation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "quotation_id")
    private Integer id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "request_id")
    private ServiceRequest request;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "technician_id")
    private Employee technician;

    @Column(name = "labour_cost")
    private BigDecimal labourCost;

    @Column(name = "parts_cost")
    private BigDecimal partsCost;

    @Column(name = "total_amount", insertable = false, updatable = false)
    private BigDecimal totalAmount;

    @Column(name = "estimated_days")
    private Integer estimatedDays;

    @Column(name = "valid_until")
    private LocalDate validUntil;

    @Enumerated(EnumType.STRING)
    @Column(name = "decision")
    private QuotationDecision decision;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "decided_at")
    private LocalDateTime decidedAt;

    protected Quotation() {
    }

    public Integer getId() {
        return id;
    }

    public ServiceRequest getRequest() {
        return request;
    }

    public Employee getTechnician() {
        return technician;
    }

    public BigDecimal getLabourCost() {
        return labourCost;
    }

    public BigDecimal getPartsCost() {
        return partsCost;
    }

    public BigDecimal getTotalAmount() {
        return totalAmount;
    }

    public Integer getEstimatedDays() {
        return estimatedDays;
    }

    public LocalDate getValidUntil() {
        return validUntil;
    }

    public QuotationDecision getDecision() {
        return decision;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getDecidedAt() {
        return decidedAt;
    }
}
