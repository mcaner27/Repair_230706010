package com.tsrts.repair.domain;

import java.util.Arrays;
import java.util.List;

/** Service request statuses in workflow order, with the label shown to users. */
public enum RequestStatus {
    NEW("Yeni"),
    ASSIGNED("Teknisyene Atandı"),
    UNDER_INSPECTION("İnceleniyor"),
    QUOTED("Teklif Verildi"),
    APPROVED("Teklif Onaylandı"),
    IN_REPAIR("Onarımda"),
    REPAIRED("Onarım Tamamlandı"),
    DELIVERED("Teslim Edildi"),
    CLOSED("Kapatıldı (Teklif Reddedildi)");

    private final String label;

    RequestStatus(String label) {
        this.label = label;
    }

    public String label() {
        return label;
    }

    /** DELIVERED and CLOSED are the only final statuses. */
    public boolean isOpen() {
        return this != DELIVERED && this != CLOSED;
    }

    public static List<RequestStatus> openStatuses() {
        return Arrays.stream(values()).filter(RequestStatus::isOpen).toList();
    }
}
