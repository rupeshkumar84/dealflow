package com.dealflow.service;

import com.dealflow.dto.MatchDtos.*;
import com.dealflow.model.BusinessProfile;
import com.dealflow.model.Listing;
import com.dealflow.model.ListingType;
import com.dealflow.repository.BusinessProfileRepository;
import com.dealflow.repository.ListingRepository;
import com.dealflow.service.MatchingEngine.Candidate;
import com.dealflow.service.MatchingEngine.Score;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Service
public class MatchService {
    private static final int MAX_RESULTS = 50;

    private final ListingRepository listings;
    private final BusinessProfileRepository profiles;

    public MatchService(ListingRepository listings, BusinessProfileRepository profiles) {
        this.listings = listings;
        this.profiles = profiles;
    }

    /** My active NEEDs are matched against others' OFFERs, and my OFFERs against others' NEEDs. */
    @Transactional(readOnly = true)
    public List<MatchResponse> matchesFor(Long userId, int minScore) {
        BusinessProfile me = profiles.findByUserId(userId).orElse(null);
        if (me == null) return List.of();

        List<Listing> mine = listings.findByBusinessIdOrderByCreatedAtDesc(me.getId()).stream()
                .filter(Listing::isActive).toList();
        if (mine.isEmpty()) return List.of();

        List<Listing> allOffers = listings.findActiveWithBusiness(ListingType.OFFER);
        List<Listing> allNeeds = listings.findActiveWithBusiness(ListingType.NEED);

        List<MatchResponse> out = new ArrayList<>();
        for (Listing m : mine) {
            List<Listing> pool = m.getType() == ListingType.NEED ? allOffers : allNeeds;
            for (Listing other : pool) {
                if (other.getBusiness().getId().equals(me.getId())) continue; // never match with myself
                Score s = MatchingEngine.score(candidate(m), candidate(other));
                if (s.total() >= minScore) {
                    out.add(new MatchResponse(s.total(), s.label(), ListingBrief.from(m),
                            ListingBrief.from(other), BusinessBrief.from(other.getBusiness()), s.reasons()));
                }
            }
        }
        out.sort(Comparator.comparingInt(MatchResponse::score).reversed()
                .thenComparing(r -> r.theirs().id()));
        return out.size() > MAX_RESULTS ? out.subList(0, MAX_RESULTS) : out;
    }

    private static Candidate candidate(Listing l) {
        return new Candidate(l.getCategory(), l.getCity(), l.getTags());
    }
}
