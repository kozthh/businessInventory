package com.pizza.Shop.repositories;

import com.pizza.Shop.entity.Product;
import java.util.List;
import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface ProductRepository extends MongoRepository<Product, String> {

    Optional<Product> findByIdAndOwnerId(String id, String ownerId);

    List<Product> findAllByOwnerIdAndActiveTrue(String ownerId);

    List<Product> findAllByOwnerId(String ownerId);
}
