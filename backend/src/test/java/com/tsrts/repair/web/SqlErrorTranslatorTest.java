package com.tsrts.repair.web;

import com.tsrts.repair.service.ApiException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.sql.SQLException;

import static org.assertj.core.api.Assertions.assertThat;

@DisplayName("Database error translation")
class SqlErrorTranslatorTest {

    private final SqlErrorTranslator translator = new SqlErrorTranslator();

    @ParameterizedTest(name = "BR error {0} -> {1} {2}")
    @CsvSource({"50017,BR-01,409", "50030,BR-01,409", "50016,BR-02,409", "50012,BR-04,422", "50022,BR-04,422",
            "50031,BR-04,422", "50103,BR-05,409", "50040,BR-06,409", "50010,BR-07,409"})
    void BR_triggerErrorsKeepTheirRule(int number, String code, int status) {
        ApiException error = translator.translate(new RuntimeException(new SQLException("x", "S0001", number)))
                .orElseThrow();

        assertThat(error.getCode()).isEqualTo(code);
        assertThat(error.getStatus().value()).isEqualTo(status);
    }

    @ParameterizedTest(name = "BR constraint {1} -> {2}")
    @CsvSource({"547,fk_repair_accepted_quotation,BR-01", "2627,uq_quotation_request,BR-03",
            "2627,uq_repair_quotation,BR-03", "2627,uq_delivery_request,BR-06", "547,ck_quotation_costs,FR-04"})
    void BR_constraintErrorsAreRecognisedByName(int number, String constraint, String code) {
        SQLException error = new SQLException("Violation of constraint '" + constraint + "'.", "23000", number);

        assertThat(translator.translate(error).orElseThrow().getCode()).isEqualTo(code);
    }

    @Test
    @DisplayName("Unknown errors are not presented as business rules")
    void SQL_unknownErrorsAreNotTranslated() {
        assertThat(translator.translate(new SQLException("deadlock", "40001", 1205))).isEmpty();
        assertThat(translator.translate(new IllegalStateException("no SQL"))).isEmpty();
    }
}
