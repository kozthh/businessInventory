package com.pizza.Shop.entity;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import java.math.BigDecimal;
import java.time.Instant;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "inventory_items")
@CompoundIndex(
        name = "idx_inventory_owner_name",
        def = "{ 'ownerId': 1, 'name': 1 }",
        unique = true)
public class InventoryItem {

    @Id
    private String id;

    @NotBlank
    private String name;

    @NotBlank
    private String ownerId;

    @NotBlank
    private String unit;

    @NotNull
    @PositiveOrZero
    private BigDecimal quantity = BigDecimal.ZERO;

    @PositiveOrZero
    private BigDecimal reorderLevel = BigDecimal.ZERO;

    @NotNull
    @PositiveOrZero
    private BigDecimal price;

    private Instant boughtDate;

    @LastModifiedDate
    private Instant updatedAt;

    public InventoryItem() {
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getOwnerId() {
        return ownerId;
    }

    public void setOwnerId(String ownerId) {
        this.ownerId = ownerId;
    }

    public String getUnit() {
        return unit;
    }

    public void setUnit(String unit) {
        this.unit = unit;
    }

    public BigDecimal getQuantity() {
        return quantity;
    }

    public void setQuantity(BigDecimal quantity) {
        this.quantity = quantity;
    }

    public BigDecimal getReorderLevel() {
        return reorderLevel;
    }

    public void setReorderLevel(BigDecimal reorderLevel) {
        this.reorderLevel = reorderLevel;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public void setPrice(BigDecimal price) {
        this.price = price;
    }

    public Instant getBoughtDate() {
        return boughtDate;
    }

    public void setBoughtDate(Instant boughtDate) {
        this.boughtDate = boughtDate;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }
}
