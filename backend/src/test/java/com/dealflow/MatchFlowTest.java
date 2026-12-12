package com.dealflow;

import com.fasterxml.jackson.databind.JsonNode;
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

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:matchtest;MODE=MySQL;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
@ActiveProfiles("h2")
class MatchFlowTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper om;

    private String user(String email, String name, String category, String city) throws Exception {
        String t = om.readTree(mvc.perform(post("/api/auth/signup").contentType(MediaType.APPLICATION_JSON)
                .content(om.writeValueAsString(Map.of("email", email, "password", "secret123"))))
                .andReturn().getResponse().getContentAsString()).get("token").asText();
        mvc.perform(put("/api/profile/me").header("Authorization", "Bearer " + t).contentType(MediaType.APPLICATION_JSON)
                .content(om.writeValueAsString(Map.of("businessName", name, "category", category, "city", city))));
        return t;
    }

    private long addListing(String token, String type, String title, String category, String city, List<String> tags) throws Exception {
        return om.readTree(mvc.perform(post("/api/listings").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(om.writeValueAsString(Map.of("type", type, "title", title, "category", category,
                        "city", city, "tags", tags))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).get("id").asLong();
    }

    private JsonNode matches(String token) throws Exception {
        return om.readTree(mvc.perform(get("/api/matches").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
    }

    @Test
    void matchesAreExplainableSortedAndPrivate() throws Exception {
        String shop = user("shop@t.com", "Shop Co", "RETAIL", "Pune");
        String agency = user("agency@t.com", "Agency Co", "MARKETING", "Pune");
        String far = user("far@t.com", "Far Agency", "MARKETING", "Delhi");
        String food = user("food@t.com", "Food Co", "FOOD", "Chennai");

        addListing(shop, "NEED", "Need SEO help", "MARKETING", "Pune", List.of("seo", "ads"));
        addListing(agency, "OFFER", "SEO services", "MARKETING", "Pune", List.of("seo", "ads"));            // 100
        addListing(far, "OFFER", "Ads in Delhi", "MARKETING", "Delhi", List.of("ads"));                    // category 40 + tags 40 (1 of 1 shared) = 80, no city bonus
        long hidden = addListing(food, "OFFER", "Catering", "FOOD", "Chennai", List.of("cake"));           // 0 -> hidden
        long paused = addListing(agency, "OFFER", "Paused offer", "MARKETING", "Pune", List.of("seo"));
        mvc.perform(put("/api/listings/" + paused).header("Authorization", "Bearer " + agency)
                .contentType(MediaType.APPLICATION_JSON)
                .content(om.writeValueAsString(Map.of("type", "OFFER", "title", "Paused offer", "category", "MARKETING",
                        "city", "Pune", "tags", List.of("seo"), "active", false))));

        JsonNode m = matches(shop);
        assertEquals(2, m.size());                                   // sorted, hidden + paused excluded
        assertEquals(100, m.get(0).get("score").asInt());
        assertEquals(80, m.get(1).get("score").asInt());
        assertEquals("Agency Co", m.get(0).get("business").get("businessName").asText());
        assertEquals(3, m.get(0).get("reasons").size());              // category, tags, location explained
        assertFalse(m.get(0).toString().contains("passwordHash"));
        assertFalse(m.get(0).get("business").has("email"));

        // Reverse direction: the agency's OFFER matches the shop's NEED
        JsonNode r = matches(agency);
        assertTrue(r.size() >= 1);
        assertEquals("Need SEO help", r.get(0).get("theirs").get("title").asText());

        // Own listings never match with myself
        JsonNode self = matches(far);
        for (JsonNode x : self) assertNotEquals("Far Agency", x.get("business").get("businessName").asText());

        // minScore filter
        mvc.perform(get("/api/matches?minScore=90").header("Authorization", "Bearer " + shop))
                .andExpect(jsonPath("$.length()").value(1));
        mvc.perform(get("/api/matches")).andExpect(status().isUnauthorized());
    }

    @Test
    void userWithoutProfileGetsEmptyList() throws Exception {
        String t = om.readTree(mvc.perform(post("/api/auth/signup").contentType(MediaType.APPLICATION_JSON)
                .content(om.writeValueAsString(Map.of("email", "np@t.com", "password", "secret123"))))
                .andReturn().getResponse().getContentAsString()).get("token").asText();
        mvc.perform(get("/api/matches").header("Authorization", "Bearer " + t))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
    }
}
