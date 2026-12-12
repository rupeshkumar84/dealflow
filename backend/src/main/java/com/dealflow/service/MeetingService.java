package com.dealflow.service;

import com.dealflow.dto.MeetingDtos.*;
import com.dealflow.model.BusinessProfile;
import com.dealflow.model.Meeting;
import com.dealflow.repository.BusinessProfileRepository;
import com.dealflow.repository.MeetingRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.util.List;

@Service
public class MeetingService {
    private static final String ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final MeetingRepository meetings;
    private final BusinessProfileRepository profiles;

    public MeetingService(MeetingRepository meetings, BusinessProfileRepository profiles) {
        this.meetings = meetings;
        this.profiles = profiles;
    }

    @Transactional
    public MeetingResponse create(Long userId, MeetingRequest req) {
        BusinessProfile host = profiles.findByUserId(userId).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.CONFLICT, "Create your business profile first"));
        Meeting m = new Meeting();
        m.setHost(host);
        if (req.guestBusinessId() != null) {
            if (req.guestBusinessId().equals(host.getId())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot invite yourself");
            }
            m.setGuest(profiles.findById(req.guestBusinessId()).orElseThrow(() ->
                    new ResponseStatusException(HttpStatus.NOT_FOUND, "Business not found")));
        }
        m.setTitle(req.title().trim());
        m.setScheduledAt(req.scheduledAt());
        m.setRoomId(newRoomId());
        return MeetingResponse.from(meetings.save(m), host.getId());
    }

    @Transactional(readOnly = true)
    public List<MeetingResponse> mine(Long userId) {
        return profiles.findByUserId(userId)
                .map(p -> meetings.findMine(p.getId()).stream().map(m -> MeetingResponse.from(m, p.getId())).toList())
                .orElse(List.of());
    }

    /** Only the host can delete. Anyone else gets "not found". */
    @Transactional
    public void delete(Long userId, Long id) {
        BusinessProfile me = profiles.findByUserId(userId).orElseThrow(this::notFound);
        Meeting m = meetings.findById(id).filter(x -> x.getHost().getId().equals(me.getId())).orElseThrow(this::notFound);
        meetings.delete(m);
    }

    private ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Meeting not found");
    }

    /** 12 random characters: unguessable, so the link itself works as the invite. */
    private static String newRoomId() {
        StringBuilder sb = new StringBuilder(12);
        for (int i = 0; i < 12; i++) sb.append(ALPHABET.charAt(RANDOM.nextInt(ALPHABET.length())));
        return sb.toString();
    }
}
