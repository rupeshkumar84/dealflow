package com.dealflow;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:authtest;MODE=MySQL;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
@ActiveProfiles("h2")
class AuthFlowTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper om;

    private String json(Object o) throws Exception { return om.writeValueAsString(o); }

    @Test
    void signupLoginProfileFlow() throws Exception {
        var creds = java.util.Map.of("email", "A@Test.com", "password", "secret123");

        String token = om.readTree(mvc.perform(post("/api/auth/signup").contentType(MediaType.APPLICATION_JSON).content(json(creds)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.hasProfile").value(false))
                .andReturn().getResponse().getContentAsString()).get("token").asText();

        // duplicate signup (email is case-insensitive)
        mvc.perform(post("/api/auth/signup").contentType(MediaType.APPLICATION_JSON).content(json(creds)))
                .andExpect(status().isConflict());

        // wrong password
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content(json(java.util.Map.of("email", "a@test.com", "password", "wrongpass"))))
                .andExpect(status().isUnauthorized());

        // no token -> 401
        mvc.perform(get("/api/profile/me")).andExpect(status().isUnauthorized());

        // no profile yet -> 404
        mvc.perform(get("/api/profile/me").header("Authorization", "Bearer " + token)).andExpect(status().isNotFound());

        // invalid profile -> 400
        mvc.perform(put("/api/profile/me").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content("{\"businessName\":\"\"}"))
                .andExpect(status().isBadRequest());

        var profile = java.util.Map.of("businessName", "Pixel Studio", "category", "MARKETING", "city", "Pune");
        mvc.perform(put("/api/profile/me").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content(json(profile)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.businessName").value("Pixel Studio"))
                .andExpect(jsonPath("$.passwordHash").doesNotExist());

        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(json(creds)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hasProfile").value(true))
                .andExpect(jsonPath("$.token", not(emptyString())));
    }

    @Test
    void shortPasswordRejected() throws Exception {
        mvc.perform(post("/api/auth/signup").contentType(MediaType.APPLICATION_JSON)
                .content(json(java.util.Map.of("email", "b@test.com", "password", "123"))))
                .andExpect(status().isBadRequest());
    }
}
