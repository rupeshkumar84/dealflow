package com.dealflow.model;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.HashSet;
import java.util.Set;

/** One table for both Needs and Offers, separated by the "type" column. */
@Entity
@Table(name = "listings", indexes = {
        @Index(name = "idx_listing_type_active", columnList = "type, active")
})
public class Listing {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "business_id", nullable = false)
    private BusinessProfile business;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private ListingType type;

    @Column(nullable = false, length = 150)
    private String title;

    @Column(length = 1000)
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private Category category;

    @Column(nullable = false, length = 80)
    private String city;

    /** Lowercase keywords, e.g. "react", "web", "logo". Used for tag overlap scoring. */
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "listing_tags", joinColumns = @JoinColumn(name = "listing_id"))
    @Column(name = "tag", length = 40)
    private Set<String> tags = new HashSet<>();

    @Column(nullable = false)
    private boolean active = true;

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public BusinessProfile getBusiness() { return business; }
    public void setBusiness(BusinessProfile business) { this.business = business; }
    public ListingType getType() { return type; }
    public void setType(ListingType type) { this.type = type; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public Category getCategory() { return category; }
    public void setCategory(Category category) { this.category = category; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public Set<String> getTags() { return tags; }
    public void setTags(Set<String> tags) { this.tags = tags; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public Instant getCreatedAt() { return createdAt; }
}
