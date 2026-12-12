package com.dealflow.dto;

import com.dealflow.model.Category;
import com.dealflow.model.Listing;
import com.dealflow.model.ListingType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

public class ListingDtos {
    public record ListingRequest(
            @NotNull ListingType type,
            @NotBlank @Size(max = 150) String title,
            @Size(max = 1000) String description,
            @NotNull Category category,
            @NotBlank @Size(max = 80) String city,
            @Size(max = 10, message = "Max 10 tags") List<@Size(max = 40) String> tags,
            Boolean active) {}

    public record ListingResponse(Long id, ListingType type, String title, String description,
                                  Category category, String city, List<String> tags,
                                  boolean active, Instant createdAt) {
        public static ListingResponse from(Listing l) {
            return new ListingResponse(l.getId(), l.getType(), l.getTitle(), l.getDescription(),
                    l.getCategory(), l.getCity(), l.getTags().stream().sorted().toList(),
                    l.isActive(), l.getCreatedAt());
        }
    }
}
