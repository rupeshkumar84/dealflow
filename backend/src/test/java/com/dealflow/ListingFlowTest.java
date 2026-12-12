package com.dealflow;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:listingtest;MODE=MySQL;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
@ActiveProfiles("h2")
class ListingFlowTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper om;

    private String signup(String email) throws Exception {
        String body = om.writeValueAsString(Map.of("email", email, "password", "secret123"));
        return om.readTree(mvc.perform(post("/api/auth/signup").contentType(MediaType.APPLICATION_JSON).content(body))
                .andReturn().getResponse().getContentAsString()).get("token").asText();
    }

    private void profile(String token, String name) throws Exception {
        mvc.perform(put("/api/profile/me").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(om.writeValueAsString(Map.of("businessName", name, "category", "IT_SERVICES", "city", "Pune"))))
                .andExpect(status().isOk());
    }

    private Map<String, Object> listing(String title) {
        return Map.of("type", "NEED", "title", title, "category", "MARKETING", "city", " Pune ",
                "tags", List.of(" SEO ", "seo", "Social Media", ""));
    }

    @Test
    void listingCrudAndOwnership() throws Exception {
        String a = signup("owner@test.com");
        String b = signup("other@test.com");

        // no profile yet -> 409
        mvc.perform(post("/api/listings").header("Authorization", "Bearer " + a)
                .contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsString(listing("Need SEO"))))
                .andExpect(status().isConflict());

        profile(a, "Owner Co");
        profile(b, "Other Co");

        // create: tags normalized (lowercase, trimmed, deduped), city trimmed
        String res = mvc.perform(post("/api/listings").header("Authorization", "Bearer " + a)
                .contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsString(listing("Need SEO"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.city").value("Pune"))
                .andExpect(jsonPath("$.tags.length()").value(2))
                .andExpect(jsonPath("$.tags[0]").value("seo"))
                .andReturn().getResponse().getContentAsString();
        long id = om.readTree(res).get("id").asLong();

        mvc.perform(get("/api/listings/mine").header("Authorization", "Bearer " + a))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1));
        mvc.perform(get("/api/listings/mine").header("Authorization", "Bearer " + b))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));

        // another user cannot edit or delete -> 404
        mvc.perform(put("/api/listings/" + id).header("Authorization", "Bearer " + b)
                .contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsString(listing("Hacked"))))
                .andExpect(status().isNotFound());
        mvc.perform(delete("/api/listings/" + id).header("Authorization", "Bearer " + b))
                .andExpect(status().isNotFound());

        // owner can update (and deactivate)
        mvc.perform(put("/api/listings/" + id).header("Authorization", "Bearer " + a)
                .contentType(MediaType.APPLICATION_JSON)
                .content(om.writeValueAsString(Map.of("type", "OFFER", "title", "Updated", "category", "MARKETING",
                        "city", "Mumbai", "tags", List.of("ads"), "active", false))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.type").value("OFFER"))
                .andExpect(jsonPath("$.active").value(false));

        mvc.perform(delete("/api/listings/" + id).header("Authorization", "Bearer " + a))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/listings/mine").header("Authorization", "Bearer " + a))
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void validationAndAuth() throws Exception {
        mvc.perform(get("/api/listings/mine")).andExpect(status().isUnauthorized());
        String t = signup("v@test.com");
        profile(t, "V Co");
        mvc.perform(post("/api/listings").header("Authorization", "Bearer " + t)
                .contentType(MediaType.APPLICATION_JSON).content("{\"type\":\"NEED\",\"title\":\"\"}"))
                .andExpect(status().isBadRequest());
    }
}
