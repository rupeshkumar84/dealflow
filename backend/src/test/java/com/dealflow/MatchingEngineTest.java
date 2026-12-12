package com.dealflow;

import com.dealflow.model.Category;
import com.dealflow.service.MatchingEngine;
import com.dealflow.service.MatchingEngine.Candidate;
import com.dealflow.service.MatchingEngine.Score;
import org.junit.jupiter.api.Test;

import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;

class MatchingEngineTest {
    private static Candidate c(Category cat, String city, String... tags) {
        return new Candidate(cat, city, Set.of(tags));
    }

    @Test
    void perfectMatchIs100() {
        Score s = MatchingEngine.score(c(Category.MARKETING, "Pune", "seo", "ads"),
                                       c(Category.MARKETING, "pune", "ads", "seo"));
        assertEquals(100, s.total());
        assertEquals(3, s.reasons().size());
        assertEquals("Excellent match", s.label());
    }

    @Test
    void categoryOnlyIs40() {
        Score s = MatchingEngine.score(c(Category.FOOD, "Pune", "a"), c(Category.FOOD, "Delhi", "b"));
        assertEquals(40, s.total());
        assertEquals("CATEGORY", s.reasons().get(0).factor());
    }

    @Test
    void relatedCategoryGivesPartialPoints() {
        Score s = MatchingEngine.score(c(Category.FINANCE, "A"), c(Category.LEGAL, "B"));
        assertEquals(15, s.total());
        assertTrue(s.reasons().get(0).text().startsWith("Related categories"));
        // relation is symmetric
        assertEquals(15, MatchingEngine.score(c(Category.LEGAL, "A"), c(Category.FINANCE, "B")).total());
    }

    @Test
    void partialTagOverlapIsProportional() {
        // shared = 1, min size = 2 -> 40 * 1/2 = 20
        Score s = MatchingEngine.score(c(Category.IT_SERVICES, "X", "react", "web"),
                                       c(Category.FOOD, "Y", "web", "java", "sql"));
        assertEquals(20, s.total());
        assertEquals("TAGS", s.reasons().get(0).factor());
        assertTrue(s.reasons().get(0).text().contains("web"));
    }

    @Test
    void locationIsCaseAndSpaceInsensitive() {
        Score s = MatchingEngine.score(c(Category.OTHER, " Pune "), c(Category.FOOD, "pUNE"));
        assertEquals(20, s.total());
        assertEquals("LOCATION", s.reasons().get(0).factor());
    }

    @Test
    void nothingInCommonIsZero() {
        Score s = MatchingEngine.score(c(Category.FOOD, "Pune", "a"), c(Category.IT_SERVICES, "Delhi", "b"));
        assertEquals(0, s.total());
        assertTrue(s.reasons().isEmpty());
    }

    @Test
    void nullAndEmptyTagsDoNotCrash() {
        Score s = MatchingEngine.score(new Candidate(Category.FOOD, null, null),
                                       new Candidate(Category.FOOD, "Pune", Set.of()));
        assertEquals(40, s.total());
    }

    @Test
    void reasonPointsAddUpToTotal() {
        Score s = MatchingEngine.score(c(Category.MARKETING, "Pune", "seo", "ads", "blog"),
                                       c(Category.MARKETING, "Pune", "seo"));
        assertEquals(s.total(), s.reasons().stream().mapToInt(MatchingEngine.Reason::points).sum());
    }
}
