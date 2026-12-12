package com.dealflow.dto;

import com.dealflow.model.Meeting;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public class MeetingDtos {
    public record MeetingRequest(
            @NotBlank @Size(max = 150) String title,
            Instant scheduledAt,
            Long guestBusinessId) {}

    /** role is HOST or GUEST from the point of view of the caller. Only business names are shown. */
    public record MeetingResponse(Long id, String title, String roomId, Instant scheduledAt, Instant createdAt,
                                  String role, String hostName, String guestName) {
        public static MeetingResponse from(Meeting m, Long myBusinessId) {
            return new MeetingResponse(m.getId(), m.getTitle(), m.getRoomId(), m.getScheduledAt(), m.getCreatedAt(),
                    m.getHost().getId().equals(myBusinessId) ? "HOST" : "GUEST",
                    m.getHost().getBusinessName(),
                    m.getGuest() == null ? null : m.getGuest().getBusinessName());
        }
    }
}
