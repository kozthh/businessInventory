package com.pizza.Shop.config;

import com.pizza.Shop.entity.InventoryItem;
import com.pizza.Shop.entity.User;
import com.pizza.Shop.repositories.UserRepository;
import com.pizza.Shop.service.UserService;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.IndexInfo;
import org.springframework.data.mongodb.core.index.IndexOperations;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;

@Configuration
public class OwnerInitializer {

    @Bean
    public ApplicationRunner createOwnerRunner(
            UserService userService,
            UserRepository userRepository,
            MongoTemplate mongoTemplate,
            @Value("${app.owner.username}") String username,
            @Value("${app.owner.password}") String password) {
        return args -> {
            userService.createOwnerIfAbsent(username, password);
            User owner = userService.findByUsername(username);
            assignLegacyDataToOwner(mongoTemplate, userRepository.findAll(), owner);
            dropLegacyInventoryNameIndex(mongoTemplate);
        };
    }

    private void assignLegacyDataToOwner(
            MongoTemplate mongoTemplate, List<User> users, User defaultOwner) {
        List<String> collections = List.of(
                "inventory_items", "products", "sales", "stock_movements");
        for (User user : users) {
            Query ownedByUsername = Query.query(new Criteria().andOperator(
                    missingOwnerId(),
                    Criteria.where("ownerUsername").is(user.getUsername())));
            Update assignUserId = new Update()
                    .set("ownerId", user.getId())
                    .unset("ownerUsername");
            collections.forEach(collection ->
                    mongoTemplate.updateMulti(ownedByUsername, assignUserId, collection));
        }

        Query stillUnowned = Query.query(missingOwnerId());
        Update assignDefaultOwner = new Update()
                .set("ownerId", defaultOwner.getId())
                .unset("ownerUsername");
        collections.forEach(collection ->
                mongoTemplate.updateMulti(stillUnowned, assignDefaultOwner, collection));
    }

    private Criteria missingOwnerId() {
        return new Criteria().orOperator(
                Criteria.where("ownerId").exists(false),
                Criteria.where("ownerId").is(null));
    }

    private void dropLegacyInventoryNameIndex(MongoTemplate mongoTemplate) {
        IndexOperations indexes = mongoTemplate.indexOps(InventoryItem.class);
        indexes.getIndexInfo().stream()
                .filter(IndexInfo::isUnique)
                .filter(index -> index.getIndexFields().size() == 1)
                .filter(index -> "name".equals(index.getIndexFields().get(0).getKey()))
                .map(IndexInfo::getName)
                .forEach(indexes::dropIndex);
    }
}
