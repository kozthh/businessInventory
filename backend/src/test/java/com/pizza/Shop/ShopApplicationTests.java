package com.pizza.Shop;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.junit.jupiter.api.*;

@SpringBootTest(properties = {
		"spring.mongodb.uri=mongodb://localhost:27017/Shop",
		"spring.docker.compose.lifecycle-management=none",
		"spring.docker.compose.skip=true"
})
class ShopApplicationTests {

	@Test
	void contextLoads() {
	}

}
