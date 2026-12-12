package com.dealflow.controller;

import com.dealflow.dto.MeetingDtos.*;
import com.dealflow.service.MeetingService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/meetings")
public class MeetingController {
    private final MeetingService service;

    public MeetingController(MeetingService service) {
        this.service = service;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public MeetingResponse create(Authentication auth, @Valid @RequestBody MeetingRequest req) {
        return service.create((Long) auth.getPrincipal(), req);
    }

    @GetMapping
    public List<MeetingResponse> mine(Authentication auth) {
        return service.mine((Long) auth.getPrincipal());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(Authentication auth, @PathVariable Long id) {
        service.delete((Long) auth.getPrincipal(), id);
    }
}
