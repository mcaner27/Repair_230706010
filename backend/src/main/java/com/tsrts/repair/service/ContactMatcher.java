package com.tsrts.repair.service;

import com.tsrts.repair.domain.Customer;

/** Compares the contact typed on the tracking page with the customer's phone or e-mail. */
final class ContactMatcher {

    private ContactMatcher() {
    }

    static boolean matches(String contact, Customer customer) {
        String value = contact.trim();
        if (value.contains("@")) {
            return value.equalsIgnoreCase(customer.getEmail());
        }
        String phone = normalizePhone(value);
        return !phone.isEmpty() && phone.equals(normalizePhone(customer.getPhone()));
    }

    /** 0532 111 00 04, +90 532 111 00 04 and 5321110004 all become 5321110004. */
    static String normalizePhone(String phone) {
        String digits = phone.replaceAll("[^0-9]", "").replaceFirst("^00", "");
        if (digits.length() == 12 && digits.startsWith("90")) {
            digits = digits.substring(2);
        }
        return digits.length() == 11 && digits.startsWith("0") ? digits.substring(1) : digits;
    }
}
