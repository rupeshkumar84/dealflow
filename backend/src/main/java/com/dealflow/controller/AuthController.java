package com.dealflow.controller;

import com.dealflow.dto.AuthDtos.*;
import com.dealflow.model.User;
import com.dealflow.repository.BusinessProfileRepository;
import com.dealflow.repository.UserRepository;
import com.dealflow.security.JwtService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final UserRepository users;
    private final BusinessProfileRepository profiles;
    private final PasswordEncoder encoder;
    private final JwtService jwt;

    public AuthController(UserRepository users, BusinessProfileRepository profiles,
                          PasswordEncoder encoder, JwtService jwt) {
        this.users = users;
        this.profiles = profiles;
        this.encoder = encoder;
        this.jwt = jwt;
    }

    @PostMapping("/signup")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse signup(@Valid @RequestBody SignupRequest req) {
        String email = req.email().trim().toLowerCase();
        if (users.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already registered");
        }
        User u = new User();
        u.setEmail(email);
        u.setPasswordHash(encoder.encode(req.password()));
        users.save(u);
        return new AuthResponse(jwt.generate(u.getId()), u.getEmail(), false);
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest req) {
        // Same error for unknown email and wrong password, so attackers cannot probe for accounts.
        User u = users.findByEmail(req.email().trim().toLowerCase())
                .filter(x -> encoder.matches(req.password(), x.getPasswordHash()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password"));
        boolean hasProfile = profiles.findByUserId(u.getId()).isPresent();
        return new AuthResponse(jwt.generate(u.getId()), u.getEmail(), hasProfile);
    }
}
