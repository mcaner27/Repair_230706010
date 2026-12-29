package com.tsrts.repair.service;

import com.tsrts.repair.domain.Quotation;
import com.tsrts.repair.domain.RequestStatus;
import com.tsrts.repair.domain.ServiceRequest;
import com.tsrts.repair.web.dto.Responses.StepState;
import com.tsrts.repair.web.dto.Responses.TimelineStep;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

@DisplayName("Status timeline")
class TimelineTest {

    private static final LocalDateTime START = LocalDateTime.of(2026, 12, 1, 9, 0);

    @Test
    @DisplayName("BR-07: a new request has one current and seven upcoming steps")
    void BR07_newRequestShowsUpcomingSteps() {
        List<TimelineStep> steps = Timeline.of(request(RequestStatus.NEW), null, null, null);

        assertThat(steps).hasSize(8);
        assertThat(steps.get(0).state()).isEqualTo(StepState.CURRENT);
        assertThat(steps.subList(1, 8)).allSatisfy(step -> {
            assertThat(step.state()).isEqualTo(StepState.UPCOMING);
            assertThat(step.at()).isNull();
        });
    }

    @Test
    @DisplayName("BR-02: a rejected request ends with CLOSED and has no repair steps")
    void BR02_rejectedRequestEndsWithClosed() {
        Quotation quotation = mock(Quotation.class);
        when(quotation.getCreatedAt()).thenReturn(START.plusDays(1));
        when(quotation.getDecidedAt()).thenReturn(START.plusDays(2));

        List<TimelineStep> steps = Timeline.of(request(RequestStatus.CLOSED), quotation, null, null);

        assertThat(steps).extracting(TimelineStep::status).containsExactly(RequestStatus.NEW, RequestStatus.ASSIGNED,
                RequestStatus.UNDER_INSPECTION, RequestStatus.QUOTED, RequestStatus.CLOSED);
        assertThat(steps.get(4).state()).isEqualTo(StepState.CURRENT);
        assertThat(steps.get(4).at()).isEqualTo(START.plusDays(2));
    }

    private static ServiceRequest request(RequestStatus status) {
        ServiceRequest request = mock(ServiceRequest.class);
        when(request.getStatus()).thenReturn(status);
        when(request.getCreatedAt()).thenReturn(START);
        return request;
    }
}
