package com.dealflow.controller;

import com.dealflow.dto.ListingDtos.*;
import com.dealflow.service.ListingService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/listings")
public class ListingController {
    private final ListingService service;

    public ListingController(ListingService service) {
        this.service = service;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ListingResponse create(Authentication auth, @Valid @RequestBody ListingRequest req) {
        return service.create((Long) auth.getPrincipal(), req);
    }

    @GetMapping("/mine")
    public List<ListingResponse> mine(Authentication auth) {
        return service.mine((Long) auth.getPrincipal());
    }

    @PutMapping("/{id}")
    public ListingResponse update(Authentication auth, @PathVariable Long id, @Valid @RequestBody ListingRequest req) {
        return service.update((Long) auth.getPrincipal(), id, req);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(Authentication auth, @PathVariable Long id) {
        service.delete((Long) auth.getPrincipal(), id);
    }
}
