package com.tsrts.repair.web.dto;

import java.util.Map;

/** Error body shared by all endpoints (docs/api_contract.md, section 1.5). */
public record ApiError(String code, String message, Map<String, String> fields) {
}
