package com.dealflow.service;

import com.dealflow.model.Category;

import java.util.ArrayList;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * Pure, explainable scoring (no database, no Spring) so it is easy to test.
 *
 * Total = 100 points:
 *   Category : 40 (exact)  or 15 (related category)
 *   Tags     : up to 40  = 40 * shared / min(tagsA, tagsB)
 *   Location : 20 (same city, case-insensitive)
 *
 * Every point is returned with a human-readable reason, so a user always sees WHY.
 */
public final class MatchingEngine {
    public static final int CATEGORY_EXACT = 40;
    public static final int CATEGORY_RELATED = 15;
    public static final int TAGS_MAX = 40;
    public static final int LOCATION_MAX = 20;
    /** Matches below this score are not shown by default. */
    public static final int MIN_SCORE = 30;

    /** The only data the engine looks at. */
    public record Candidate(Category category, String city, Set<String> tags) {}

    public record Reason(String factor, int points, int maxPoints, String text) {}

    public record Score(int total, List<Reason> reasons) {
        public String label() {
            if (total >= 80) return "Excellent match";
            if (total >= 60) return "Good match";
            return "Possible match";
        }
    }

    /** Categories that often do business together (symmetric). */
    private static final Map<Category, Set<Category>> RELATED = new EnumMap<>(Category.class);
    static {
        link(Category.IT_SERVICES, Category.MARKETING);
        link(Category.IT_SERVICES, Category.EDUCATION);
        link(Category.MARKETING, Category.RETAIL);
        link(Category.RETAIL, Category.LOGISTICS);
        link(Category.MANUFACTURING, Category.LOGISTICS);
        link(Category.FOOD, Category.RETAIL);
        link(Category.FINANCE, Category.LEGAL);
    }

    private static void link(Category a, Category b) {
        RELATED.computeIfAbsent(a, k -> EnumSet.noneOf(Category.class)).add(b);
        RELATED.computeIfAbsent(b, k -> EnumSet.noneOf(Category.class)).add(a);
    }

    private MatchingEngine() {}

    public static Score score(Candidate a, Candidate b) {
        List<Reason> reasons = new ArrayList<>();
        int total = 0;

        // 1) Category
        if (a.category() != null && a.category() == b.category()) {
            reasons.add(new Reason("CATEGORY", CATEGORY_EXACT, CATEGORY_EXACT,
                    "Same category: " + pretty(a.category())));
            total += CATEGORY_EXACT;
        } else if (a.category() != null && b.category() != null
                && RELATED.getOrDefault(a.category(), Set.of()).contains(b.category())) {
            reasons.add(new Reason("CATEGORY", CATEGORY_RELATED, CATEGORY_EXACT,
                    "Related categories: " + pretty(a.category()) + " and " + pretty(b.category())));
            total += CATEGORY_RELATED;
        }

        // 2) Tags
        Set<String> ta = a.tags() == null ? Set.of() : a.tags();
        Set<String> tb = b.tags() == null ? Set.of() : b.tags();
        if (!ta.isEmpty() && !tb.isEmpty()) {
            Set<String> shared = new HashSet<>(ta);
            shared.retainAll(tb);
            if (!shared.isEmpty()) {
                int pts = (int) Math.round(TAGS_MAX * (double) shared.size() / Math.min(ta.size(), tb.size()));
                List<String> sorted = shared.stream().sorted().toList();
                reasons.add(new Reason("TAGS", pts, TAGS_MAX,
                        "Shared tags (" + shared.size() + " of " + Math.min(ta.size(), tb.size()) + "): "
                                + String.join(", ", sorted)));
                total += pts;
            }
        }

        // 3) Location
        if (sameCity(a.city(), b.city())) {
            reasons.add(new Reason("LOCATION", LOCATION_MAX, LOCATION_MAX,
                    "Same city: " + a.city().trim()));
            total += LOCATION_MAX;
        }

        return new Score(Math.min(total, 100), reasons);
    }

    private static boolean sameCity(String x, String y) {
        return x != null && y != null && !x.isBlank() && x.trim().equalsIgnoreCase(y.trim());
    }

    /** IT_SERVICES -> "IT Services" */
    static String pretty(Category c) {
        StringBuilder sb = new StringBuilder();
        for (String w : c.name().split("_")) {
            if (sb.length() > 0) sb.append(' ');
            sb.append(w.length() <= 2 ? w : w.charAt(0) + w.substring(1).toLowerCase(Locale.ROOT));
        }
        return sb.toString();
    }
}
