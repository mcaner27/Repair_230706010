package com.tsrts.repair.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import org.hibernate.annotations.Nationalized;

import java.time.LocalDateTime;

/** Read-only mapping; rows are written by the stored procedures because the table has triggers. */
@Entity
@Table(name = "delivery")
public class Delivery {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "delivery_id")
    private Integer id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "request_id")
    private ServiceRequest request;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "delivered_by_id")
    private Employee deliveredBy;

    @Column(name = "delivered_at")
    private LocalDateTime deliveredAt;

    @Nationalized
    @Column(name = "received_by_name")
    private String receivedByName;

    protected Delivery() {
    }

    public Integer getId() {
        return id;
    }

    public ServiceRequest getRequest() {
        return request;
    }

    public Employee getDeliveredBy() {
        return deliveredBy;
    }

    public LocalDateTime getDeliveredAt() {
        return deliveredAt;
    }

    public String getReceivedByName() {
        return receivedByName;
    }
}
