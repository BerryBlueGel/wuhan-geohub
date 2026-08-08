package com.wuhan.geohub;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class StatisticsControllerTest {

    @Autowired
    private TestRestTemplate restTemplate;

    @Test
    void categoryStatsReturnsFiveCategories() {
        ResponseEntity<Map> response = restTemplate.getForEntity(
            "/api/statistics/categories", Map.class);
        assertEquals(HttpStatus.OK, response.getStatusCode());

        @SuppressWarnings("unchecked")
        Map<String, Object> body = response.getBody();
        assertNotNull(body);

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> data = (List<Map<String, Object>>) body.get("data");
        assertEquals(5, data.size(), "Should have exactly 5 categories");

        long total = data.stream()
            .mapToLong(c -> ((Number) c.get("count")).longValue())
            .sum();
        assertTrue(total >= 25, "Should include at least the 25 public seed POIs");
    }

    @Test
    void districtStatsReturns13Districts() {
        ResponseEntity<Map> response = restTemplate.getForEntity(
            "/api/statistics/districts", Map.class);
        assertEquals(HttpStatus.OK, response.getStatusCode());

        @SuppressWarnings("unchecked")
        Map<String, Object> body = response.getBody();
        assertNotNull(body);

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> data = (List<Map<String, Object>>) body.get("data");
        assertEquals(13, data.size(), "Should have exactly 13 districts");

        // Verify all districts have a count
        for (Map<String, Object> district : data) {
            assertNotNull(district.get("districtName"), "Each district should have a name");
            assertNotNull(district.get("count"), "Each district should have a count");
        }
    }

    @Test
    void densityStatsReturns65Records() {
        ResponseEntity<Map> response = restTemplate.getForEntity(
            "/api/statistics/density", Map.class);
        assertEquals(HttpStatus.OK, response.getStatusCode());

        @SuppressWarnings("unchecked")
        Map<String, Object> body = response.getBody();
        assertNotNull(body);

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> data = (List<Map<String, Object>>) body.get("data");
        assertEquals(65, data.size(), "Should have 13 districts × 5 categories = 65");
    }
}
