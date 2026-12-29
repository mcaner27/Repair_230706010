package com.tsrts.repair.web;

import com.tsrts.repair.service.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.sql.SQLException;
import java.util.Map;
import java.util.Optional;

import static org.springframework.http.HttpStatus.CONFLICT;
import static org.springframework.http.HttpStatus.UNPROCESSABLE_ENTITY;

/**
 * Translates errors raised by the database into contract errors.
 * The business rules live in schema.sql; this class only names them for the user.
 */
@Component
public class SqlErrorTranslator {

    private static final int CONSTRAINT_VIOLATION = 547;
    private static final int UNIQUE_CONSTRAINT = 2627;
    private static final int UNIQUE_INDEX = 2601;

    private record Rule(HttpStatus status, String code, String message) {
    }

    private static final Rule REPAIR_NEEDS_ACCEPTANCE =
            new Rule(CONFLICT, "BR-01", "Müşteri teklifi kabul etmeden onarım başlatılamaz.");
    private static final Rule ONE_QUOTATION = new Rule(CONFLICT, "BR-03", "Bu talep için zaten bir teklif var.");
    private static final Rule ONE_REPAIR = new Rule(CONFLICT, "BR-03", "Bu talep için zaten bir onarım kaydı var.");

    /** THROW numbers used by the triggers and stored procedures. */
    private static final Map<Integer, Rule> BY_NUMBER = Map.ofEntries(
            Map.entry(50001, new Rule(CONFLICT, "FR-01", "Yeni talep yalnızca \"Yeni\" durumunda açılabilir.")),
            Map.entry(50010, new Rule(CONFLICT, "BR-07", "Talebin durumu bu işleme uygun değil.")),
            Map.entry(50011, new Rule(CONFLICT, "FR-02", "Atanmış talebin teknisyeni değiştirilemez.")),
            Map.entry(50012, new Rule(UNPROCESSABLE_ENTITY, "BR-04", "Talep yalnızca aktif bir teknisyene atanabilir.")),
            Map.entry(50013, new Rule(UNPROCESSABLE_ENTITY, "FR-02", "Atamayı yalnızca servis görevlisi yapabilir.")),
            Map.entry(50014, new Rule(CONFLICT, "FR-04", "Bu durum için bekleyen bir teklif gerekir.")),
            Map.entry(50015, new Rule(CONFLICT, "FR-05", "Bu durum için kabul edilmiş bir teklif gerekir.")),
            Map.entry(50016, new Rule(CONFLICT, "BR-02", "Talep yalnızca teklif reddedildiğinde kapatılır.")),
            Map.entry(50017, REPAIR_NEEDS_ACCEPTANCE),
            Map.entry(50018, new Rule(CONFLICT, "FR-06", "Onarım henüz tamamlanmadı.")),
            Map.entry(50019, new Rule(CONFLICT, "BR-06", "Teslim kaydı olmadan talep teslim edildi yapılamaz.")),
            Map.entry(50020, new Rule(CONFLICT, "FR-04", "Yeni teklif karar bekliyor durumunda olmalıdır.")),
            Map.entry(50021, new Rule(CONFLICT, "FR-04", "Teklif yalnızca incelemedeki talep için hazırlanabilir.")),
            Map.entry(50022, new Rule(UNPROCESSABLE_ENTITY, "BR-04", "Teklifi yalnızca talebe atanan teknisyen hazırlayabilir.")),
            Map.entry(50023, new Rule(CONFLICT, "BR-05", "Karar verilmiş teklif değiştirilemez.")),
            Map.entry(50024, new Rule(CONFLICT, "FR-05", "Bu talep için şu anda karar verilemez.")),
            Map.entry(50025, new Rule(CONFLICT, "FR-04", "Teklifin talebi ve teknisyeni değiştirilemez.")),
            Map.entry(50030, REPAIR_NEEDS_ACCEPTANCE),
            Map.entry(50031, new Rule(UNPROCESSABLE_ENTITY, "BR-04", "Onarımı yalnızca talebe atanan teknisyen yapabilir.")),
            Map.entry(50040, new Rule(CONFLICT, "BR-06", "Onarım tamamlanmadan cihaz teslim edilemez.")),
            Map.entry(50041, new Rule(UNPROCESSABLE_ENTITY, "FR-07", "Teslimi yalnızca servis görevlisi kaydedebilir.")),
            Map.entry(50100, new Rule(CONFLICT, "FR-02", "Yalnızca yeni talepler teknisyene atanabilir.")),
            Map.entry(50101, new Rule(CONFLICT, "FR-03", "Bu talep size atanmış ve inceleme bekliyor olmalıdır.")),
            Map.entry(50102, new Rule(UNPROCESSABLE_ENTITY, "FR-05", "Karar kabul veya ret olmalıdır.")),
            Map.entry(50103, new Rule(CONFLICT, "BR-05", "Bu teklif için daha önce karar verilmiş.")),
            Map.entry(50104, new Rule(CONFLICT, "FR-06", "Onarım başlamamış veya zaten tamamlanmış.")));

    /** Constraint names from schema.sql that can be violated through the API. */
    private static final Map<String, Rule> BY_CONSTRAINT = Map.of(
            "fk_repair_accepted_quotation", REPAIR_NEEDS_ACCEPTANCE,
            "uq_quotation_request", ONE_QUOTATION,
            "uq_repair_quotation", ONE_REPAIR,
            "uq_delivery_request", new Rule(CONFLICT, "BR-06", "Bu cihaz zaten teslim edilmiş."),
            "uq_device_serial", new Rule(CONFLICT, "FR-01", "Bu seri numarası sistemde zaten kayıtlı."),
            "ck_quotation_costs", new Rule(UNPROCESSABLE_ENTITY, "FR-04", "Ücretler negatif olamaz ve toplam sıfırdan büyük olmalıdır."),
            "ck_quotation_days", new Rule(UNPROCESSABLE_ENTITY, "FR-04", "Tahmini süre en az 1 gün olmalıdır."),
            "ck_quotation_valid", new Rule(UNPROCESSABLE_ENTITY, "FR-04", "Geçerlilik tarihi bugünden önce olamaz."));

    public Optional<ApiException> translate(Throwable error) {
        for (Throwable cause = error; cause != null; cause = cause.getCause()) {
            if (cause instanceof SQLException sql) {
                return Optional.ofNullable(findRule(sql))
                        .map(rule -> new ApiException(rule.status(), rule.code(), rule.message()));
            }
        }
        return Optional.empty();
    }

    private Rule findRule(SQLException error) {
        int number = error.getErrorCode();
        if (number == CONSTRAINT_VIOLATION || number == UNIQUE_CONSTRAINT || number == UNIQUE_INDEX) {
            String message = String.valueOf(error.getMessage());
            return BY_CONSTRAINT.entrySet().stream()
                    .filter(entry -> message.contains(entry.getKey()))
                    .map(Map.Entry::getValue)
                    .findFirst()
                    .orElse(null);
        }
        return BY_NUMBER.get(number);
    }
}
