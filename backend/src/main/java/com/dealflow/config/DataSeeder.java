package com.dealflow.config;

import com.dealflow.model.*;
import com.dealflow.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.Arrays;
import java.util.HashSet;

/**
 * Fills an empty database with sample businesses so the demo is never empty.
 * Runs only if the users table is empty. All sample accounts use password "demo12345".
 * Turn off with app.seed=false.
 */
@Component
@ConditionalOnProperty(name = "app.seed", havingValue = "true", matchIfMissing = true)
public class DataSeeder implements CommandLineRunner {
    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);
    private static final String PASSWORD = "demo12345";

    private final UserRepository users;
    private final BusinessProfileRepository profiles;
    private final ListingRepository listings;
    private final PasswordEncoder encoder;

    public DataSeeder(UserRepository users, BusinessProfileRepository profiles,
                      ListingRepository listings, PasswordEncoder encoder) {
        this.users = users;
        this.profiles = profiles;
        this.listings = listings;
        this.encoder = encoder;
    }

    @Override
    public void run(String... args) {
        if (users.count() > 0) return;

        // The demo account you log in with
        BusinessProfile pixel = biz("demo@dealflow.com", "Pixel Studio",
                "Digital marketing agency helping local brands grow online.",
                Category.MARKETING, "Pune", "pixelstudio.example.com", "hello@pixelstudio.example.com");
        add(pixel, ListingType.NEED, "Need a web developer for client portal",
                "We need a React + Java developer to build a client reporting portal.",
                Category.IT_SERVICES, "Pune", "react", "web", "java");
        add(pixel, ListingType.OFFER, "SEO and social media campaigns",
                "Full-service SEO, ads and social media management.",
                Category.MARKETING, "Pune", "seo", "ads", "social media");

        BusinessProfile code = biz("codecraft@dealflow.com", "CodeCraft Labs",
                "Small software team building web and mobile apps.",
                Category.IT_SERVICES, "Pune", "codecraft.example.com", "team@codecraft.example.com");
        add(code, ListingType.OFFER, "Custom web app development",
                "React frontends, Java/Spring backends, REST APIs.",
                Category.IT_SERVICES, "Pune", "react", "web", "java", "api");
        add(code, ListingType.NEED, "Need SEO and ads for our product launch",
                "Looking for a marketing partner for our new SaaS launch.",
                Category.MARKETING, "Pune", "seo", "ads");

        BusinessProfile green = biz("greenbite@dealflow.com", "GreenBite Foods",
                "Fresh, healthy meal boxes for offices.",
                Category.FOOD, "Pune", null, "orders@greenbite.example.com");
        add(green, ListingType.NEED, "Cold-chain delivery partner",
                "Daily morning delivery of chilled meal boxes across Pune.",
                Category.LOGISTICS, "Pune", "delivery", "cold chain", "last mile");
        add(green, ListingType.NEED, "Eco-friendly food packaging",
                "Biodegradable boxes for 500 meals a day.",
                Category.MANUFACTURING, "Pune", "packaging", "eco", "boxes");

        BusinessProfile swift = biz("swiftmove@dealflow.com", "SwiftMove Logistics",
                "Last-mile delivery with refrigerated vans.",
                Category.LOGISTICS, "Pune", "swiftmove.example.com", "ops@swiftmove.example.com");
        add(swift, ListingType.OFFER, "Last-mile and cold-chain delivery",
                "Refrigerated vans, same-day delivery in Pune and Mumbai.",
                Category.LOGISTICS, "Pune", "delivery", "cold chain", "last mile");

        BusinessProfile pack = biz("shreepack@dealflow.com", "Shree Packaging",
                "Custom packaging manufacturer.",
                Category.MANUFACTURING, "Mumbai", null, "sales@shreepack.example.com");
        add(pack, ListingType.OFFER, "Custom eco packaging",
                "Recycled and biodegradable boxes, low minimum order.",
                Category.MANUFACTURING, "Mumbai", "packaging", "eco", "boxes", "custom");

        BusinessProfile legal = biz("legalease@dealflow.com", "LegalEase",
                "Contracts and compliance for small businesses.",
                Category.LEGAL, "Delhi", "legalease.example.com", "help@legalease.example.com");
        add(legal, ListingType.OFFER, "Contract drafting and compliance",
                "Vendor contracts, NDAs, GST compliance advice.",
                Category.LEGAL, "Delhi", "contract", "compliance", "gst");

        BusinessProfile tax = biz("taxwise@dealflow.com", "TaxWise",
                "Accounting and tax filing for startups.",
                Category.FINANCE, "Mumbai", null, "care@taxwise.example.com");
        add(tax, ListingType.OFFER, "GST filing and bookkeeping",
                "Monthly bookkeeping and GST returns.",
                Category.FINANCE, "Mumbai", "gst", "accounting", "bookkeeping");
        add(tax, ListingType.NEED, "Contract review for client agreements",
                "Need a lawyer to review our client contracts.",
                Category.LEGAL, "Mumbai", "contract", "review");

        BusinessProfile cart = biz("freshcart@dealflow.com", "FreshCart",
                "Neighbourhood store for local brands.",
                Category.RETAIL, "Pune", null, "hello@freshcart.example.com");
        add(cart, ListingType.NEED, "Delivery partner for online orders",
                "Same-day home delivery for grocery orders.",
                Category.LOGISTICS, "Pune", "delivery", "last mile");
        add(cart, ListingType.OFFER, "Shelf space for local food brands",
                "Feature your product in our Pune stores.",
                Category.RETAIL, "Pune", "shelf", "local brands", "food");

        BusinessProfile learn = biz("learnloop@dealflow.com", "LearnLoop",
                "Online coding courses.",
                Category.EDUCATION, "Bengaluru", "learnloop.example.com", "hi@learnloop.example.com");
        add(learn, ListingType.NEED, "Web platform for our courses",
                "We need an LMS built with React.",
                Category.IT_SERVICES, "Bengaluru", "react", "web", "lms");
        add(learn, ListingType.OFFER, "Coding bootcamp for your team",
                "Java and React training for company teams.",
                Category.EDUCATION, "Bengaluru", "java", "react", "training");

        log.info("Seeded demo data. Login: demo@dealflow.com / {}", PASSWORD);
    }

    private BusinessProfile biz(String email, String name, String desc, Category cat,
                                String city, String website, String contact) {
        User u = new User();
        u.setEmail(email);
        u.setPasswordHash(encoder.encode(PASSWORD));
        users.save(u);
        BusinessProfile p = new BusinessProfile();
        p.setUser(u);
        p.setBusinessName(name);
        p.setDescription(desc);
        p.setCategory(cat);
        p.setCity(city);
        p.setWebsite(website);
        p.setContactEmail(contact);
        return profiles.save(p);
    }

    private void add(BusinessProfile b, ListingType type, String title, String desc,
                     Category cat, String city, String... tags) {
        Listing l = new Listing();
        l.setBusiness(b);
        l.setType(type);
        l.setTitle(title);
        l.setDescription(desc);
        l.setCategory(cat);
        l.setCity(city);
        l.setTags(new HashSet<>(Arrays.asList(tags)));
        listings.save(l);
    }
}
