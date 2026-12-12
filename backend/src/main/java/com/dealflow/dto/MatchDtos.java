package com.dealflow.dto;

import com.dealflow.model.BusinessProfile;
import com.dealflow.model.Category;
import com.dealflow.model.Listing;
import com.dealflow.model.ListingType;
import com.dealflow.service.MatchingEngine.Reason;

import java.util.List;

public class MatchDtos {
    public record ListingBrief(Long id, ListingType type, String title, String description,
                               Category category, String city, List<String> tags) {
        public static ListingBrief from(Listing l) {
            return new ListingBrief(l.getId(), l.getType(), l.getTitle(), l.getDescription(),
                    l.getCategory(), l.getCity(), l.getTags().stream().sorted().toList());
        }
    }

    /** Only public business info. No user id, no email, no password data. */
    public record BusinessBrief(Long id, String businessName, String description, Category category,
                                String city, String website, String contactEmail) {
        public static BusinessBrief from(BusinessProfile b) {
            return new BusinessBrief(b.getId(), b.getBusinessName(), b.getDescription(), b.getCategory(),
                    b.getCity(), b.getWebsite(), b.getContactEmail());
        }
    }

    public record MatchResponse(int score, String label, ListingBrief mine, ListingBrief theirs,
                                BusinessBrief business, List<Reason> reasons) {}
}
