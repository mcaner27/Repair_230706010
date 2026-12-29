package com.tsrts.repair.web.dto;

import com.tsrts.repair.domain.DeviceType;
import com.tsrts.repair.domain.QuotationDecision;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Request bodies. Only presence, length and format are checked here;
 * the business rules are enforced by the database.
 */
public final class Requests {

    private Requests() {
    }

    public record Track(
            @NotBlank(message = "Talep numarası boş olamaz.") String requestNo,
            @NotBlank(message = "Telefon veya e-posta boş olamaz.") String contact) {
    }

    public record NewDevice(
            @NotNull(message = "Cihaz türü seçilmelidir.") DeviceType deviceType,
            @NotBlank(message = "Marka boş olamaz.")
            @Size(max = 50, message = "Marka en fazla 50 karakter olabilir.") String brand,
            @NotBlank(message = "Model boş olamaz.")
            @Size(max = 80, message = "Model en fazla 80 karakter olabilir.") String model,
            @NotBlank(message = "Seri numarası boş olamaz.")
            @Size(max = 50, message = "Seri numarası en fazla 50 karakter olabilir.")
            @Pattern(regexp = "[ -~]*", message = "Seri numarasında Türkçe karakter kullanılamaz.") String serialNumber) {
    }

    public record Submit(
            Integer deviceId,
            @Valid NewDevice device,
            @NotBlank(message = "Arıza açıklaması boş olamaz.")
            @Size(max = 1000, message = "Arıza açıklaması en fazla 1000 karakter olabilir.") String faultDescription) {
    }

    public record Assign(@NotNull(message = "Teknisyen seçilmelidir.") Integer technicianId) {
    }

    public record Examine(
            @NotBlank(message = "Teşhis boş olamaz.")
            @Size(max = 1000, message = "Teşhis en fazla 1000 karakter olabilir.") String diagnosis) {
    }

    public record Quote(
            @NotNull(message = "İşçilik ücreti zorunludur.")
            @Digits(integer = 8, fraction = 2, message = "Ücret en fazla 8 basamak ve 2 ondalık içerebilir.")
            BigDecimal labourCost,
            @NotNull(message = "Parça ücreti zorunludur.")
            @Digits(integer = 8, fraction = 2, message = "Ücret en fazla 8 basamak ve 2 ondalık içerebilir.")
            BigDecimal partsCost,
            @NotNull(message = "Tahmini süre zorunludur.") Integer estimatedDays,
            @NotNull(message = "Geçerlilik tarihi zorunludur.") LocalDate validUntil) {
    }

    public record Decide(@NotNull(message = "Karar zorunludur.") QuotationDecision decision) {
    }

    public record CompleteRepair(
            @NotBlank(message = "Yapılan iş boş olamaz.")
            @Size(max = 1000, message = "Yapılan iş en fazla 1000 karakter olabilir.") String workPerformed) {
    }

    public record Deliver(
            @NotBlank(message = "Teslim alan kişi boş olamaz.")
            @Size(max = 100, message = "Teslim alan kişi en fazla 100 karakter olabilir.") String receivedByName) {
    }
}
