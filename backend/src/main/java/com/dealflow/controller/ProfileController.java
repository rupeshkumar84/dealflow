package com.dealflow.controller;

import com.dealflow.dto.ProfileDtos.*;
import com.dealflow.model.BusinessProfile;
import com.dealflow.repository.BusinessProfileRepository;
import com.dealflow.repository.UserRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {
    private final BusinessProfileRepository profiles;
    private final UserRepository users;

    public ProfileController(BusinessProfileRepository profiles, UserRepository users) {
        this.profiles = profiles;
        this.users = users;
    }

    @GetMapping("/me")
    public ProfileResponse me(Authentication auth) {
        Long userId = (Long) auth.getPrincipal();
        return profiles.findByUserId(userId)
                .map(ProfileResponse::from)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profile not created yet"));
    }

    /** Create or update the logged-in user's own profile. Users can only touch their own. */
    @PutMapping("/me")
    public ProfileResponse save(Authentication auth, @Valid @RequestBody ProfileRequest req) {
        Long userId = (Long) auth.getPrincipal();
        BusinessProfile p = profiles.findByUserId(userId).orElseGet(() -> {
            BusinessProfile np = new BusinessProfile();
            np.setUser(users.getReferenceById(userId));
            return np;
        });
        p.setBusinessName(req.businessName().trim());
        p.setDescription(req.description());
        p.setCategory(req.category());
        p.setCity(req.city().trim());
        p.setWebsite(req.website());
        p.setContactEmail(req.contactEmail() == null || req.contactEmail().isBlank() ? null : req.contactEmail().trim());
        return ProfileResponse.from(profiles.save(p));
    }
}
