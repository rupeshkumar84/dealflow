package com.dealflow.service;

import com.dealflow.dto.ListingDtos.*;
import com.dealflow.model.BusinessProfile;
import com.dealflow.model.Listing;
import com.dealflow.repository.BusinessProfileRepository;
import com.dealflow.repository.ListingRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Service
public class ListingService {
    private final ListingRepository listings;
    private final BusinessProfileRepository profiles;

    public ListingService(ListingRepository listings, BusinessProfileRepository profiles) {
        this.listings = listings;
        this.profiles = profiles;
    }

    @Transactional
    public ListingResponse create(Long userId, ListingRequest req) {
        BusinessProfile business = profiles.findByUserId(userId).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.CONFLICT, "Create your business profile first"));
        Listing l = new Listing();
        l.setBusiness(business);
        apply(l, req);
        return ListingResponse.from(listings.save(l));
    }

    @Transactional(readOnly = true)
    public List<ListingResponse> mine(Long userId) {
        return profiles.findByUserId(userId)
                .map(p -> listings.findByBusinessIdOrderByCreatedAtDesc(p.getId()).stream()
                        .map(ListingResponse::from).toList())
                .orElse(List.of());
    }

    @Transactional
    public ListingResponse update(Long userId, Long id, ListingRequest req) {
        Listing l = ownedOrNotFound(userId, id);
        apply(l, req);
        return ListingResponse.from(l);
    }

    @Transactional
    public void delete(Long userId, Long id) {
        listings.delete(ownedOrNotFound(userId, id));
    }

    /** Someone else's listing looks the same as a missing one (404), so ids cannot be probed. */
    private Listing ownedOrNotFound(Long userId, Long id) {
        BusinessProfile business = profiles.findByUserId(userId).orElseThrow(this::notFound);
        return listings.findById(id)
                .filter(l -> l.getBusiness().getId().equals(business.getId()))
                .orElseThrow(this::notFound);
    }

    private ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Listing not found");
    }

    private void apply(Listing l, ListingRequest req) {
        l.setType(req.type());
        l.setTitle(req.title().trim());
        l.setDescription(req.description());
        l.setCategory(req.category());
        l.setCity(req.city().trim());
        l.setTags(normalizeTags(req.tags()));
        if (req.active() != null) l.setActive(req.active());
    }

    /** Lowercase, trimmed, no blanks, no duplicates. Keeps tag matching consistent. */
    static Set<String> normalizeTags(List<String> raw) {
        Set<String> out = new LinkedHashSet<>();
        if (raw != null) {
            for (String t : raw) {
                if (t == null) continue;
                String n = t.trim().toLowerCase();
                if (!n.isEmpty()) out.add(n);
            }
        }
        return out;
    }
}
