package com.pizza.Shop.repositories;

import com.pizza.Shop.entity.Sale;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface SaleRepository extends MongoRepository<Sale, String> {

    Optional<Sale> findByIdAndOwnerId(String id, String ownerId);

    List<Sale> findAllByOwnerIdAndCreatedAtBetween(String ownerId, Instant from, Instant to);
}
