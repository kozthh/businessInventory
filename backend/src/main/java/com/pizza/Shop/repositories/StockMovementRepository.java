package com.pizza.Shop.repositories;

import com.pizza.Shop.entity.StockMovement;
import java.util.List;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface StockMovementRepository extends MongoRepository<StockMovement, String> {

    List<StockMovement> findAllByOwnerIdAndItemIdOrderByCreatedAtDesc(
            String ownerId, String itemId);
}
