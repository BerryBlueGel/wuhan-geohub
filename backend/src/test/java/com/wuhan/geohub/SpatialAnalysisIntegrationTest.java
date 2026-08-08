package com.wuhan.geohub;

import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

import java.util.List;
import java.util.Map;

/**
 * Integration tests for spatial analysis endpoints and analysis_log persistence.
 * Requires PostgreSQL/PostGIS running and the application with a real database.
 */
@SpringBootTest(webEnvironment = WebEnvironment.RANDOM_PORT)
class SpatialAnalysisIntegrationTest {

    @Autowired
    private TestRestTemplate restTemplate;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private int logCountBefore;

    @BeforeEach
    void captureLogCount() {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM analysis_log", Integer.class);
        logCountBefore = count != null ? count : 0;
    }

    // ---------- buffer ----------

    @Test
    void bufferAnalysisMustReturn200() {
        Map<String, Object> request = Map.of(
                "centerLon", 114.3643,
                "centerLat", 30.5377,
                "radiusMeters", 2000
        );
        ResponseEntity<Map> response = restTemplate.postForEntity(
                "/api/spatial/buffer?turfCount=5&turfTimeMs=12.3", request, Map.class);
        assertEquals(HttpStatus.OK, response.getStatusCode());

        @SuppressWarnings("unchecked")
        Map<String, Object> data = (Map<String, Object>) response.getBody().get("data");
        assertNotNull(data, "data must not be null");
        assertNotNull(data.get("totalCount"), "totalCount must exist");
        assertNotNull(data.get("features"), "features must exist");
        assertNotNull(data.get("categoryStats"), "categoryStats must exist");
        assertNotNull(data.get("timeMs"), "timeMs must exist");
        assertEquals("buffer", data.get("analysisType"));
    }

    @Test
    void bufferAnalysisMustPersistLogRow() {
        Map<String, Object> request = Map.of(
                "centerLon", 114.3643,
                "centerLat", 30.5377,
                "radiusMeters", 2000
        );
        restTemplate.postForEntity(
                "/api/spatial/buffer?turfCount=5&turfTimeMs=12.3", request, Map.class);

        int logCountAfter = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM analysis_log", Integer.class);
        assertTrue(logCountAfter > logCountBefore,
                "analysis_log row count must increase, was " + logCountBefore + " now " + logCountAfter);
    }

    @Test
    void bufferAnalysisMustWriteCorrectJsonb() {
        Map<String, Object> request = Map.of(
                "centerLon", 114.3643,
                "centerLat", 30.5377,
                "radiusMeters", 2000
        );
        restTemplate.postForEntity(
                "/api/spatial/buffer?turfCount=5&turfTimeMs=12.3", request, Map.class);

        // Fetch the most recent log
        Map<String, Object> logEntry = jdbcTemplate.queryForMap(
                "SELECT analysis_type, postgis_count, postgis_time_ms, request_params, "
                        + "jsonb_typeof(request_params) AS param_type "
                        + "FROM analysis_log ORDER BY id DESC LIMIT 1");

        assertEquals("buffer", logEntry.get("analysis_type"));
        assertNotNull(logEntry.get("postgis_count"));
        assertNotNull(logEntry.get("postgis_time_ms"));
        assertNotNull(logEntry.get("request_params"));
        assertEquals("object", logEntry.get("param_type"),
                "request_params must be a JSON object per jsonb_typeof");

        // Verify key fields in request_params
        String params = logEntry.get("request_params").toString();
        assertTrue(params.contains("analysisType"), "request_params must contain analysisType");
        assertTrue(params.contains("centerLon"), "request_params must contain centerLon");
        assertTrue(params.contains("centerLat"), "request_params must contain centerLat");
        assertTrue(params.contains("radiusMeters"), "request_params must contain radiusMeters");

        // Verify no secrets leak into the log
        assertFalse(params.contains("Bearer"), "log must not contain Bearer token");
        assertFalse(params.contains("Authorization"), "log must not contain Authorization");
        assertFalse(params.contains("password"), "log must not contain password");
        assertFalse(params.contains("key"), "log must not contain key");
    }

    // ---------- within-polygon ----------

    @Test
    void withinPolygonMustReturn200() {
        String geoJson = """
                {"type":"Polygon","coordinates":[[[114.35,30.53],[114.38,30.53],[114.38,30.55],[114.35,30.55],[114.35,30.53]]]}
                """;
        Map<String, Object> request = Map.of("geoJson", geoJson);

        ResponseEntity<Map> response = restTemplate.postForEntity(
                "/api/spatial/within-polygon?turfCount=3&turfTimeMs=8.0", request, Map.class);
        assertEquals(HttpStatus.OK, response.getStatusCode());

        @SuppressWarnings("unchecked")
        Map<String, Object> data = (Map<String, Object>) response.getBody().get("data");
        assertNotNull(data);
        assertEquals("within_polygon", data.get("analysisType"));
        assertNotNull(data.get("totalCount"));
    }

    @Test
    void withinPolygonMustPersistLogRow() {
        String geoJson = """
                {"type":"Polygon","coordinates":[[[114.35,30.53],[114.38,30.53],[114.38,30.55],[114.35,30.55],[114.35,30.53]]]}
                """;
        Map<String, Object> request = Map.of("geoJson", geoJson);

        restTemplate.postForEntity(
                "/api/spatial/within-polygon?turfCount=3&turfTimeMs=8.0", request, Map.class);

        int logCountAfter = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM analysis_log", Integer.class);
        assertTrue(logCountAfter > logCountBefore,
                "analysis_log row count must increase after within-polygon, was " + logCountBefore + " now " + logCountAfter);
    }

    @Test
    void withinPolygonMustWriteCorrectJsonb() {
        String geoJson = """
                {"type":"Polygon","coordinates":[[[114.35,30.53],[114.38,30.53],[114.38,30.55],[114.35,30.55],[114.35,30.53]]]}
                """;
        Map<String, Object> request = Map.of("geoJson", geoJson);

        restTemplate.postForEntity(
                "/api/spatial/within-polygon?turfCount=3&turfTimeMs=8.0", request, Map.class);

        Map<String, Object> logEntry = jdbcTemplate.queryForMap(
                "SELECT analysis_type, postgis_count, postgis_time_ms, request_params, "
                        + "jsonb_typeof(request_params) AS param_type "
                        + "FROM analysis_log ORDER BY id DESC LIMIT 1");

        assertEquals("within_polygon", logEntry.get("analysis_type"));
        assertNotNull(logEntry.get("postgis_count"));
        assertNotNull(logEntry.get("postgis_time_ms"));
        assertEquals("object", logEntry.get("param_type"),
                "request_params must be a JSON object per jsonb_typeof");

        String params = logEntry.get("request_params").toString();
        assertTrue(params.contains("analysisType"), "must contain analysisType");
        assertTrue(params.contains("polygonSummary"), "must contain polygonSummary");
        assertTrue(params.contains("geometryType"), "must contain geometryType from polygon summary");
    }

    // ---------- within-circle ----------

    @Test
    void withinCircleMustReturn200() {
        Map<String, Object> request = Map.of(
                "centerLon", 114.3643,
                "centerLat", 30.5377,
                "radiusMeters", 1000
        );
        ResponseEntity<Map> response = restTemplate.postForEntity(
                "/api/spatial/within-circle?turfCount=7&turfTimeMs=5.1", request, Map.class);
        assertEquals(HttpStatus.OK, response.getStatusCode());

        @SuppressWarnings("unchecked")
        Map<String, Object> data = (Map<String, Object>) response.getBody().get("data");
        assertNotNull(data);
        assertEquals("within_circle", data.get("analysisType"));
        assertNotNull(data.get("totalCount"));
    }

    @Test
    void withinCircleMustPersistLogRow() {
        Map<String, Object> request = Map.of(
                "centerLon", 114.3643,
                "centerLat", 30.5377,
                "radiusMeters", 1000
        );
        restTemplate.postForEntity(
                "/api/spatial/within-circle?turfCount=7&turfTimeMs=5.1", request, Map.class);

        int logCountAfter = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM analysis_log", Integer.class);
        assertTrue(logCountAfter > logCountBefore,
                "analysis_log row count must increase after within-circle, was " + logCountBefore + " now " + logCountAfter);
    }

    @Test
    void withinCircleMustWriteCorrectJsonb() {
        Map<String, Object> request = Map.of(
                "centerLon", 114.3643,
                "centerLat", 30.5377,
                "radiusMeters", 1000
        );
        restTemplate.postForEntity(
                "/api/spatial/within-circle?turfCount=7&turfTimeMs=5.1", request, Map.class);

        Map<String, Object> logEntry = jdbcTemplate.queryForMap(
                "SELECT analysis_type, postgis_count, postgis_time_ms, request_params, "
                        + "jsonb_typeof(request_params) AS param_type "
                        + "FROM analysis_log ORDER BY id DESC LIMIT 1");

        assertEquals("within_circle", logEntry.get("analysis_type"));
        assertNotNull(logEntry.get("postgis_count"));
        assertNotNull(logEntry.get("postgis_time_ms"));
        assertEquals("object", logEntry.get("param_type"),
                "request_params must be a JSON object per jsonb_typeof");

        String params = logEntry.get("request_params").toString();
        assertTrue(params.contains("analysisType"), "must contain analysisType");
        assertTrue(params.contains("centerLon"), "must contain centerLon");
        assertTrue(params.contains("centerLat"), "must contain centerLat");
        assertTrue(params.contains("radiusMeters"), "must contain radiusMeters");
    }

    // ---------- invalid input (must still return 400, not 500) ----------

    @Test
    void bufferAnalysisWithInvalidLonMustReturnClientError() {
        Map<String, Object> request = Map.of(
                "centerLon", 999.0,
                "centerLat", 30.5377,
                "radiusMeters", 1000
        );
        ResponseEntity<Map> response = restTemplate.postForEntity(
                "/api/spatial/buffer", request, Map.class);
        // Spring Boot 3.x returns 422 for validation failures; accept 400 too
        assertTrue(response.getStatusCode().is4xxClientError(),
                "invalid input must return 4xx, got " + response.getStatusCode());
    }

    @Test
    void bufferAnalysisWithoutCenterLonMustReturnClientError() {
        Map<String, Object> request = Map.of(
                "centerLat", 30.5377,
                "radiusMeters", 1000
        );
        ResponseEntity<Map> response = restTemplate.postForEntity(
                "/api/spatial/buffer", request, Map.class);
        assertTrue(response.getStatusCode().is4xxClientError(),
                "missing required field must return 4xx, got " + response.getStatusCode());
    }

    // ---------- health ----------

    @Test
    void healthCheckReturnsUp() {
        ResponseEntity<Map> response = restTemplate.getForEntity("/api/health", Map.class);
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
    }
}
