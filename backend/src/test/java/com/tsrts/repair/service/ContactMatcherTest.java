package com.tsrts.repair.service;

import com.tsrts.repair.domain.Customer;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.mock;

@DisplayName("Tracking contact comparison")
class ContactMatcherTest {

    @ParameterizedTest(name = "TRACK contact {0} -> {1}")
    @CsvSource({"05321110004,true", "5321110004,true", "+90 (532) 111-00-04,true", "00905321110004,true",
            "ALI@example.com,true", "05321110005,false", "111 00 04,false", "abc,false", "ali@example.org,false"})
    void TRACK_contactFormats(String contact, boolean expected) {
        assertThat(ContactMatcher.matches(contact, customer("ali@example.com"))).isEqualTo(expected);
    }

    @ParameterizedTest(name = "TRACK customer without e-mail, contact {0} -> {1}")
    @CsvSource({"05321110004,true", "ali@example.com,false", "@,false"})
    void TRACK_customerWithoutEmail(String contact, boolean expected) {
        assertThat(ContactMatcher.matches(contact, customer(null))).isEqualTo(expected);
    }

    private static Customer customer(String email) {
        Customer customer = mock(Customer.class);
        lenient().when(customer.getPhone()).thenReturn("05321110004");
        lenient().when(customer.getEmail()).thenReturn(email);
        return customer;
    }
}
