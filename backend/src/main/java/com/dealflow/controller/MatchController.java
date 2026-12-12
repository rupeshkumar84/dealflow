package com.dealflow.controller;

import com.dealflow.dto.MatchDtos.MatchResponse;
import com.dealflow.service.MatchService;
import com.dealflow.service.MatchingEngine;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/matches")
public class MatchController {
    private final MatchService service;

    public MatchController(MatchService service) {
        this.service = service;
    }

    /** All matches for the logged-in business, best first. Optional ?minScore=0..100 */
    @GetMapping
    public List<MatchResponse> matches(Authentication auth,
                                       @RequestParam(defaultValue = "" + MatchingEngine.MIN_SCORE) int minScore) {
        int min = Math.max(0, Math.min(100, minScore));
        return service.matchesFor((Long) auth.getPrincipal(), min);
    }
}
