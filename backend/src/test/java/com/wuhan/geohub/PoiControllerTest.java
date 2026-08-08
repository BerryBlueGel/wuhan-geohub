package com.wuhan.geohub;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.util.*;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class PoiControllerTest {

    @Autowired
    private TestRestTemplate restTemplate;

    @Test
    void poiBboxQueryReturnsPaginationWrapper() {
        ResponseEntity<Map> response = restTemplate.getForEntity(
            "/api/pois?bbox=114.2,30.4,114.5,30.7&page=1&size=5", Map.class);
        assertEquals(HttpStatus.OK, response.getStatusCode());

        @SuppressWarnings("unchecked")
        Map<String, Object> body = response.getBody();
        assertNotNull(body);

        @SuppressWarnings("unchecked")
        Map<String, Object> data = (Map<String, Object>) body.get("data");
        assertNotNull(data);

        // Pagination fields from PageResult
        assertNotNull(data.get("total"));
        assertNotNull(data.get("records"));
        assertNotNull(data.get("current"));
        assertNotNull(data.get("size"));

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> records = (List<Map<String, Object>>) data.get("records");
        assertTrue(records.size() <= 5, "Should return at most page size");

        // Each record should have basic POI fields
        if (!records.isEmpty()) {
            Map<String, Object> first = records.get(0);
            assertNotNull(first.get("name"));
            assertNotNull(first.get("lon"));
            assertNotNull(first.get("lat"));
            assertNotNull(first.get("categoryName"));
        }
    }

    @Test
    void poiKeywordSearchReturnsResults() {
        ResponseEntity<Map> response = restTemplate.getForEntity(
            "/api/pois?keyword=武汉大学&page=1&size=10", Map.class);
        assertEquals(HttpStatus.OK, response.getStatusCode());

        @SuppressWarnings("unchecked")
        Map<String, Object> body = response.getBody();
        assertNotNull(body);

        @SuppressWarnings("unchecked")
        Map<String, Object> data = (Map<String, Object>) body.get("data");
        assertNotNull(data);

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> records = (List<Map<String, Object>>) data.get("records");
        assertTrue(records.size() > 0, "Should find at least 1 POI matching 武汉大学");
    }

    @Test
    void poiCategoryFilterWorks() {
        // categoryId=1 is 教育
        ResponseEntity<Map> response = restTemplate.getForEntity(
            "/api/pois?bbox=114.2,30.4,114.5,30.7&page=1&size=50&categories=1", Map.class);
        assertEquals(HttpStatus.OK, response.getStatusCode());

        @SuppressWarnings("unchecked")
        Map<String, Object> body = response.getBody();
        @SuppressWarnings("unchecked")
        Map<String, Object> data = (Map<String, Object>) body.get("data");
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> records = (List<Map<String, Object>>) data.get("records");

        for (Map<String, Object> poi : records) {
            Object catId = poi.get("categoryId");
            assertNotNull(catId);
            // All should be education (categoryId=1)
            assertEquals(1, ((Number) catId).intValue(), "All results should be 教育 category");
        }
    }
}
