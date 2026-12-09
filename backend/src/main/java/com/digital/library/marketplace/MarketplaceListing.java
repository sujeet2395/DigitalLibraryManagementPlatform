package com.digital.library.marketplace;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "marketplace_listings")
public class MarketplaceListing {

    @Id
    @GeneratedValue
    private UUID id;

    @Column(nullable = false)
    private UUID sellerId;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false, length = 2000)
    private String description;

    @Column(nullable = false)
    private BigDecimal price;

    private String imageUrl;

    @Column
    private String resourceType = "E-book";

    @Column
    private Boolean institutionalAccessOnly = false;

    @Column
    private String status = "PUBLISHED";

    @Column
    private OffsetDateTime createdAt = OffsetDateTime.now();

    @Column(nullable = false)
    private Double averageRating = 0.0;

    public UUID getId() {
        return id;
    }

    public UUID getSellerId() {
        return sellerId;
    }

    public void setSellerId(UUID sellerId) {
        this.sellerId = sellerId;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public void setPrice(BigDecimal price) {
        this.price = price;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    public String getResourceType() { return resourceType == null ? "E-book" : resourceType; }
    public void setResourceType(String resourceType) { this.resourceType = resourceType; }
    public Boolean getInstitutionalAccessOnly() { return Boolean.TRUE.equals(institutionalAccessOnly); }
    public void setInstitutionalAccessOnly(Boolean institutionalAccessOnly) { this.institutionalAccessOnly = institutionalAccessOnly; }
    public String getStatus() { return status == null ? "PUBLISHED" : status; }
    public void setStatus(String status) { this.status = status; }
    public OffsetDateTime getCreatedAt() { return createdAt; }

    public Double getAverageRating() {
        return averageRating;
    }

    public void setAverageRating(Double averageRating) {
        this.averageRating = averageRating;
    }
}

