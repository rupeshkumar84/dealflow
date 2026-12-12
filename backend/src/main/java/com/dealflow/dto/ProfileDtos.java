package com.dealflow.dto;

import com.dealflow.model.BusinessProfile;
import com.dealflow.model.Category;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class ProfileDtos {
    public record ProfileRequest(
            @NotBlank @Size(max = 150) String businessName,
            @Size(max = 1000) String description,
            @NotNull Category category,
            @NotBlank @Size(max = 80) String city,
            @Size(max = 200) String website,
            @jakarta.validation.constraints.Email @Size(max = 150) String contactEmail) {}

    /** Only business info is exposed. No user id, no password data. */
    public record ProfileResponse(Long id, String businessName, String description,
                                  Category category, String city, String website, String contactEmail) {
        public static ProfileResponse from(BusinessProfile p) {
            return new ProfileResponse(p.getId(), p.getBusinessName(), p.getDescription(),
                    p.getCategory(), p.getCity(), p.getWebsite(), p.getContactEmail());
        }
    }
}
