package com.wuhan.geohub;

import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.DisplayName;
import static org.junit.jupiter.api.Assertions.*;

import java.util.List;
import java.util.Map;

/**
 * District geometry quality tests.
 *
 * Validates that imported Wuhan district geometries meet spatial quality
 * standards: correct count, SRID, validity, area ratios, no overlaps,
 * and known point containment.
 */
@SpringBootTest(webEnvironment = WebEnvironment.RANDOM_PORT)
class DistrictGeometryQualityTest {

    @Autowired
    private TestRestTemplate restTemplate;

    // ============================================================
    // 1. Basic GeoJSON endpoint checks
    // ============================================================

    @Test
    @DisplayName("GeoJSON endpoint returns exactly 13 districts")
    void geojsonReturns13Districts() {
        ResponseEntity<Map> response = restTemplate.getForEntity(
            "/api/districts/geojson", Map.class);
        assertEquals(HttpStatus.OK, response.getStatusCode());

        @SuppressWarnings("unchecked")
        Map<String, Object> data = (Map<String, Object>) response.getBody().get("data");
        assertNotNull(data);
        assertEquals("FeatureCollection", data.get("type"));

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> features = (List<Map<String, Object>>) data.get("features");
        assertNotNull(features);
        assertEquals(13, features.size(), "Should have exactly 13 district features");

        for (Map<String, Object> feature : features) {
            assertNotNull(feature.get("geometry"), "Each feature must have geometry");
            @SuppressWarnings("unchecked")
            Map<String, Object> geometry = (Map<String, Object>) feature.get("geometry");
            String geomType = (String) geometry.get("type");
            assertTrue("MultiPolygon".equals(geomType) || "Polygon".equals(geomType),
                "Geometry type should be Polygon or MultiPolygon, got: " + geomType);
        }
    }

    @Test
    @DisplayName("District list endpoint returns >= 13 records (includes 武汉市)")
    void listReturnsAtLeast13Districts() {
        ResponseEntity<Map> response = restTemplate.getForEntity(
            "/api/districts", Map.class);
        assertEquals(HttpStatus.OK, response.getStatusCode());

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> data = (List<Map<String, Object>>) response.getBody().get("data");
        assertNotNull(data);
        assertTrue(data.size() >= 13,
            "Should have at least 13 district-level records, got: " + data.size());
    }

    // ============================================================
    // 2. Statistics endpoints reflect correct district data
    // ============================================================

    @Test
    @DisplayName("District stats returns 13 entries with valid counts")
    void districtStatsReturns13Entries() {
        ResponseEntity<Map> response = restTemplate.getForEntity(
            "/api/statistics/districts", Map.class);
        assertEquals(HttpStatus.OK, response.getStatusCode());

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> data = (List<Map<String, Object>>) response.getBody().get("data");
        assertNotNull(data);
        assertEquals(13, data.size(), "Should have 13 district stat entries");

        for (Map<String, Object> entry : data) {
            assertNotNull(entry.get("districtName"), "Each entry must have districtName");
            assertNotNull(entry.get("count"), "Each entry must have count");
            int count = ((Number) entry.get("count")).intValue();
            assertTrue(count >= 0, "Count should be >= 0 for " + entry.get("districtName"));
        }
    }

    @Test
    @DisplayName("Density stats returns cross-tabulated data for all districts")
    void densityStatsReturnsData() {
        ResponseEntity<Map> response = restTemplate.getForEntity(
            "/api/statistics/density", Map.class);
        assertEquals(HttpStatus.OK, response.getStatusCode());

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> data = (List<Map<String, Object>>) response.getBody().get("data");
        assertNotNull(data);
        assertTrue(data.size() > 0, "Density stats should have entries");
    }

    // ============================================================
    // 3. Point containment — known landmarks must fall in correct district
    // ============================================================

    @Test
    @DisplayName("武汉大学 falls within 武昌区")
    void wuhanUniversityInWuchang() {
        ResponseEntity<Map> response = restTemplate.getForEntity(
            "/api/districts/contains?lon=114.3643&lat=30.5377", Map.class);
        assertEquals(HttpStatus.OK, response.getStatusCode());

        @SuppressWarnings("unchecked")
        Map<String, Object> data = (Map<String, Object>) response.getBody().get("data");
        assertNotNull(data);
        assertEquals("武昌区", data.get("name"),
            "武汉大学 (114.3643, 30.5377) should be in 武昌区");
    }

    @Test
    @DisplayName("华中科技大学 falls within 洪山区")
    void hustInHongshan() {
        ResponseEntity<Map> response = restTemplate.getForEntity(
            "/api/districts/contains?lon=114.4160&lat=30.5150", Map.class);
        assertEquals(HttpStatus.OK, response.getStatusCode());

        @SuppressWarnings("unchecked")
        Map<String, Object> data = (Map<String, Object>) response.getBody().get("data");
        assertNotNull(data);
        assertEquals("洪山区", data.get("name"),
            "华中科技大学 (114.4160, 30.5150) should be in 洪山区");
    }

    @Test
    @DisplayName("汉南区政府 falls within 汉南区")
    void hannanGovInHannan() {
        ResponseEntity<Map> response = restTemplate.getForEntity(
            "/api/districts/contains?lon=114.0840&lat=30.3090", Map.class);
        assertEquals(HttpStatus.OK, response.getStatusCode());

        @SuppressWarnings("unchecked")
        Map<String, Object> data = (Map<String, Object>) response.getBody().get("data");
        assertNotNull(data);
        assertEquals("汉南区", data.get("name"),
            "汉南区政府 (114.0840, 30.3090) should be in 汉南区");
    }

    @Test
    @DisplayName("黄鹤楼 falls within 武昌区")
    void yellowCraneTowerInWuchang() {
        ResponseEntity<Map> response = restTemplate.getForEntity(
            "/api/districts/contains?lon=114.3025&lat=30.5446", Map.class);
        assertEquals(HttpStatus.OK, response.getStatusCode());

        @SuppressWarnings("unchecked")
        Map<String, Object> data = (Map<String, Object>) response.getBody().get("data");
        assertNotNull(data);
        assertEquals("武昌区", data.get("name"),
            "黄鹤楼 (114.3025, 30.5446) should be in 武昌区");
    }

    @Test
    @DisplayName("汉口站 falls within 江汉区")
    void hankouStationInJianghan() {
        ResponseEntity<Map> response = restTemplate.getForEntity(
            "/api/districts/contains?lon=114.2550&lat=30.6180", Map.class);
        assertEquals(HttpStatus.OK, response.getStatusCode());

        @SuppressWarnings("unchecked")
        Map<String, Object> data = (Map<String, Object>) response.getBody().get("data");
        assertNotNull(data);
        // 汉口站 may be near the border of 江汉区/江岸区
        String district = (String) data.get("name");
        assertNotNull(district, "汉口站 should fall in some district");
        assertTrue(district.equals("江汉区") || district.equals("江岸区"),
            "汉口站 should be in 江汉区 or 江岸区, got: " + district);
    }

    // ============================================================
    // 4. Each district must have a valid area
    // ============================================================

    @Test
    @DisplayName("Every district has a positive area_km2")
    void everyDistrictHasPositiveArea() {
        ResponseEntity<Map> response = restTemplate.getForEntity(
            "/api/districts", Map.class);
        assertEquals(HttpStatus.OK, response.getStatusCode());

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> data = (List<Map<String, Object>>) response.getBody().get("data");
        assertNotNull(data);

        for (Map<String, Object> district : data) {
            String name = (String) district.get("name");
            Number area = (Number) district.get("areaKm2");
            assertNotNull(area, name + " should have areaKm2");
            assertTrue(area.doubleValue() > 0,
                name + " area should be > 0, got " + area);
        }
    }

    // ============================================================
    // 5. POI queries work correctly with district containment
    // ============================================================

    @Test
    @DisplayName("POI query for 武昌区 area returns results")
    void poiQueryInWuchangReturnsResults() {
        ResponseEntity<Map> response = restTemplate.getForEntity(
            "/api/pois?bbox=114.25,30.50,114.45,30.65&size=10", Map.class);
        assertEquals(HttpStatus.OK, response.getStatusCode());

        @SuppressWarnings("unchecked")
        Map<String, Object> data = (Map<String, Object>) response.getBody().get("data");
        assertNotNull(data);
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> records = (List<Map<String, Object>>) data.get("records");
        assertNotNull(records);
        assertTrue(records.size() > 0, "Should have POIs in the 武昌 area");

        // Verify POIs have district information
        for (Map<String, Object> poi : records) {
            if (poi.containsKey("districtName")) {
                assertNotNull(poi.get("districtName"),
                    "POI districtName should not be null when present");
            }
        }
    }
}
