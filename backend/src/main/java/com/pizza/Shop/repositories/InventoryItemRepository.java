package com.pizza.Shop.repositories;

import com.pizza.Shop.entity.InventoryItem;
import java.util.List;
import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface InventoryItemRepository extends MongoRepository<InventoryItem, String> {

    Optional<InventoryItem> findByIdAndOwnerId(String id, String ownerId);

    Optional<InventoryItem> findByOwnerIdAndName(String ownerId, String name);

    boolean existsByOwnerIdAndName(String ownerId, String name);

    List<InventoryItem> findAllByOwnerId(String ownerId);
}
