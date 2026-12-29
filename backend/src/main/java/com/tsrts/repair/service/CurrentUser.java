package com.tsrts.repair.service;

/** The user selected on the login screen; id is a customer_id or an employee_id depending on the role. */
public record CurrentUser(int id, UserRole role) {
}
