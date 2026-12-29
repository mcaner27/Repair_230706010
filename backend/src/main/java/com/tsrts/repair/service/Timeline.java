package com.tsrts.repair.service;

import com.tsrts.repair.domain.Delivery;
import com.tsrts.repair.domain.Quotation;
import com.tsrts.repair.domain.Repair;
import com.tsrts.repair.domain.RequestStatus;
import com.tsrts.repair.domain.ServiceRequest;
import com.tsrts.repair.web.dto.Responses.StepState;
import com.tsrts.repair.web.dto.Responses.TimelineStep;

import java.time.LocalDateTime;
import java.util.List;

import static com.tsrts.repair.domain.RequestStatus.APPROVED;
import static com.tsrts.repair.domain.RequestStatus.ASSIGNED;
import static com.tsrts.repair.domain.RequestStatus.CLOSED;
import static com.tsrts.repair.domain.RequestStatus.DELIVERED;
import static com.tsrts.repair.domain.RequestStatus.IN_REPAIR;
import static com.tsrts.repair.domain.RequestStatus.NEW;
import static com.tsrts.repair.domain.RequestStatus.QUOTED;
import static com.tsrts.repair.domain.RequestStatus.REPAIRED;
import static com.tsrts.repair.domain.RequestStatus.UNDER_INSPECTION;

/** Builds the status timeline from the timestamps already stored with each step. */
final class Timeline {

    private static final List<RequestStatus> NORMAL_PATH =
            List.of(NEW, ASSIGNED, UNDER_INSPECTION, QUOTED, APPROVED, IN_REPAIR, REPAIRED, DELIVERED);
    private static final List<RequestStatus> REJECTED_PATH =
            List.of(NEW, ASSIGNED, UNDER_INSPECTION, QUOTED, CLOSED);

    private Timeline() {
    }

    /** quotation, repair and delivery may be null when the request has not reached that step. */
    static List<TimelineStep> of(ServiceRequest request, Quotation quotation, Repair repair, Delivery delivery) {
        List<RequestStatus> path = request.getStatus() == CLOSED ? REJECTED_PATH : NORMAL_PATH;
        int current = path.indexOf(request.getStatus());
        return path.stream().map(status -> {
            int position = path.indexOf(status);
            StepState state = position < current ? StepState.DONE
                    : position == current ? StepState.CURRENT : StepState.UPCOMING;
            LocalDateTime at = state == StepState.UPCOMING ? null
                    : timeOf(status, request, quotation, repair, delivery);
            return new TimelineStep(status, status.label(), state, at);
        }).toList();
    }

    private static LocalDateTime timeOf(RequestStatus status, ServiceRequest request, Quotation quotation,
                                        Repair repair, Delivery delivery) {
        return switch (status) {
            case NEW -> request.getCreatedAt();
            case ASSIGNED -> request.getAssignedAt();
            case UNDER_INSPECTION -> request.getExaminedAt();
            case QUOTED -> quotation.getCreatedAt();
            case APPROVED, CLOSED -> quotation.getDecidedAt();
            case IN_REPAIR -> repair.getStartedAt();
            case REPAIRED -> repair.getCompletedAt();
            case DELIVERED -> delivery.getDeliveredAt();
        };
    }
}
