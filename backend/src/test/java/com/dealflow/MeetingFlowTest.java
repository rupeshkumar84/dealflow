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

import java.util.HashMap;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:meettest;MODE=MySQL;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
@ActiveProfiles("h2")
class MeetingFlowTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper om;

    private String token(String email) throws Exception {
        return om.readTree(mvc.perform(post("/api/auth/signup").contentType(MediaType.APPLICATION_JSON)
                .content(om.writeValueAsString(Map.of("email", email, "password", "secret123"))))
                .andReturn().getResponse().getContentAsString()).get("token").asText();
    }

    private long profile(String token, String name) throws Exception {
        return om.readTree(mvc.perform(put("/api/profile/me").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(om.writeValueAsString(Map.of("businessName", name, "category", "MARKETING", "city", "Pune"))))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString()).get("id").asLong();
    }

    private JsonNode list(String token) throws Exception {
        return om.readTree(mvc.perform(get("/api/meetings").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
    }

    @Test
    void hostInvitesGuestAndOnlyHostCanDelete() throws Exception {
        String host = token("host@m.com"), guest = token("guest@m.com"), stranger = token("stranger@m.com");
        long hostId = profile(host, "Host Co");
        long guestId = profile(guest, "Guest Co");
        profile(stranger, "Stranger Co");

        Map<String, Object> body = new HashMap<>();
        body.put("title", "  Project kickoff ");
        body.put("scheduledAt", "2027-01-15T10:30:00Z");
        body.put("guestBusinessId", guestId);
        String res = mvc.perform(post("/api/meetings").header("Authorization", "Bearer " + host)
                .contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsString(body)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Project kickoff"))
                .andExpect(jsonPath("$.role").value("HOST"))
                .andExpect(jsonPath("$.guestName").value("Guest Co"))
                .andReturn().getResponse().getContentAsString();
        JsonNode created = om.readTree(res);
        String room = created.get("roomId").asText();
        assertTrue(room.matches("[a-z0-9]{12}"), "room id must be 12 random chars");
        assertFalse(res.contains("passwordHash"));

        // the invited business sees it, as GUEST
        JsonNode g = list(guest);
        assertEquals(1, g.size());
        assertEquals("GUEST", g.get(0).get("role").asText());
        assertEquals("Host Co", g.get(0).get("hostName").asText());
        assertEquals(room, g.get(0).get("roomId").asText());
        // a stranger sees nothing
        assertEquals(0, list(stranger).size());

        long id = created.get("id").asLong();
        // guest and stranger cannot delete
        mvc.perform(delete("/api/meetings/" + id).header("Authorization", "Bearer " + guest)).andExpect(status().isNotFound());
        mvc.perform(delete("/api/meetings/" + id).header("Authorization", "Bearer " + stranger)).andExpect(status().isNotFound());
        assertEquals(1, list(host).size());
        // host can
        mvc.perform(delete("/api/meetings/" + id).header("Authorization", "Bearer " + host)).andExpect(status().isNoContent());
        assertEquals(0, list(host).size());
        assertEquals(0, list(guest).size());
        assertNotEquals(0, hostId);
    }

    @Test
    void instantMeetingValidationAndRules() throws Exception {
        String t = token("solo@m.com");
        // needs a profile first
        mvc.perform(post("/api/meetings").header("Authorization", "Bearer " + t)
                .contentType(MediaType.APPLICATION_JSON).content("{\"title\":\"Quick call\"}"))
                .andExpect(status().isConflict());
        long me = profile(t, "Solo Co");

        // instant meeting: no guest, no date
        mvc.perform(post("/api/meetings").header("Authorization", "Bearer " + t)
                .contentType(MediaType.APPLICATION_JSON).content("{\"title\":\"Quick call\"}"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.guestName").doesNotExist());
        // blank title rejected
        mvc.perform(post("/api/meetings").header("Authorization", "Bearer " + t)
                .contentType(MediaType.APPLICATION_JSON).content("{\"title\":\"\"}"))
                .andExpect(status().isBadRequest());
        // cannot invite yourself, unknown business
        mvc.perform(post("/api/meetings").header("Authorization", "Bearer " + t)
                .contentType(MediaType.APPLICATION_JSON).content("{\"title\":\"x\",\"guestBusinessId\":" + me + "}"))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/meetings").header("Authorization", "Bearer " + t)
                .contentType(MediaType.APPLICATION_JSON).content("{\"title\":\"x\",\"guestBusinessId\":999999}"))
                .andExpect(status().isNotFound());
        // two meetings get different rooms; no token -> 401
        String r1 = om.readTree(mvc.perform(post("/api/meetings").header("Authorization", "Bearer " + t)
                .contentType(MediaType.APPLICATION_JSON).content("{\"title\":\"a\"}")).andReturn().getResponse().getContentAsString()).get("roomId").asText();
        String r2 = om.readTree(mvc.perform(post("/api/meetings").header("Authorization", "Bearer " + t)
                .contentType(MediaType.APPLICATION_JSON).content("{\"title\":\"b\"}")).andReturn().getResponse().getContentAsString()).get("roomId").asText();
        assertNotEquals(r1, r2);
        mvc.perform(get("/api/meetings")).andExpect(status().isUnauthorized());
    }
}
