package com.dealflow.model;

import jakarta.persistence.*;
import java.time.Instant;

/**
 * A video meeting. The roomId is a random, hard-to-guess code. Whoever has the link can join,
 * like a normal meeting link. The host can invite one matched business, who then sees it in the app.
 */
@Entity
@Table(name = "meetings")
public class Meeting {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "host_id", nullable = false)
    private BusinessProfile host;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "guest_id")
    private BusinessProfile guest;

    @Column(nullable = false, length = 150)
    private String title;

    @Column(nullable = false, unique = true, length = 40)
    private String roomId;

    /** Optional. Empty means "instant meeting". */
    private Instant scheduledAt;

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public BusinessProfile getHost() { return host; }
    public void setHost(BusinessProfile host) { this.host = host; }
    public BusinessProfile getGuest() { return guest; }
    public void setGuest(BusinessProfile guest) { this.guest = guest; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getRoomId() { return roomId; }
    public void setRoomId(String roomId) { this.roomId = roomId; }
    public Instant getScheduledAt() { return scheduledAt; }
    public void setScheduledAt(Instant scheduledAt) { this.scheduledAt = scheduledAt; }
    public Instant getCreatedAt() { return createdAt; }
}
