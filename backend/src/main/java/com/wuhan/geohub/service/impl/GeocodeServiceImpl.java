package com.wuhan.geohub.service.impl;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.wuhan.geohub.service.GeocodeService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Service
@RequiredArgsConstructor
public class GeocodeServiceImpl implements GeocodeService {

    @Value("${tianditu.key:}")
    private String tiandituKey;

    private final RestTemplate restTemplate = new RestTemplate();
    private final ObjectMapper objectMapper;

    /** Simple in-memory cache with record of insertion time */
    private final Map<String, CacheEntry> cache = new ConcurrentHashMap<>();
    private static final long CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

    private long lastRequestTime = 0;
    private static final long MIN_REQUEST_INTERVAL_MS = 200; // rate limit throttle

    @Override
    @SuppressWarnings("unchecked")
    public Map<String, Object> search(String keyword) {
        String cacheKey = "search:" + keyword;

        // Check cache
        CacheEntry cached = cache.get(cacheKey);
        if (cached != null && System.currentTimeMillis() - cached.timestamp < CACHE_TTL_MS) {
            return cached.data;
        }

        if (tiandituKey == null || tiandituKey.isBlank() || "your_tianditu_key_here".equals(tiandituKey)) {
            log.warn("Tianditu key not configured, returning empty search result");
            return Map.of("results", List.of());
        }

        // Rate limit
        throttleRequest();

        try {
            String url = String.format(
                    "https://api.tianditu.gov.cn/search?postStr={\"keyWord\":\"%s\",\"queryType\":\"1\",\"start\":0,\"count\":10}&type=query&tk=%s",
                    keyword, tiandituKey);

            String response = restTemplate.getForObject(url, String.class);

            if (response != null) {
                Map<String, Object> result = objectMapper.readValue(response, Map.class);
                cache.put(cacheKey, new CacheEntry(result));
                return result;
            }
        } catch (Exception e) {
            log.error("Tianditu search API error for keyword: {}", keyword, e);
        }

        return Map.of("results", List.of());
    }

    @Override
    @SuppressWarnings("unchecked")
    public Map<String, Object> reverse(Double lon, Double lat) {
        String cacheKey = String.format("reverse:%.5f,%.5f", lon, lat);

        CacheEntry cached = cache.get(cacheKey);
        if (cached != null && System.currentTimeMillis() - cached.timestamp < CACHE_TTL_MS) {
            return cached.data;
        }

        if (tiandituKey == null || tiandituKey.isBlank() || "your_tianditu_key_here".equals(tiandituKey)) {
            log.warn("Tianditu key not configured, returning empty reverse geocode");
            return Map.of("address", "天地图 Key 未配置", "district", "未知", "city", "武汉市");
        }

        throttleRequest();

        try {
            String url = String.format(
                    "https://api.tianditu.gov.cn/geocoder?postStr={\"lon\":%.6f,\"lat\":%.6f,\"ver\":1}&type=geocode&tk=%s",
                    lon, lat, tiandituKey);

            String response = restTemplate.getForObject(url, String.class);

            if (response != null) {
                Map<String, Object> result = objectMapper.readValue(response, Map.class);
                cache.put(cacheKey, new CacheEntry(result));
                return result;
            }
        } catch (Exception e) {
            log.error("Tianditu reverse geocode API error for: {}, {}", lon, lat, e);
        }

        return Map.of("address", "解析失败", "district", "未知", "city", "武汉市");
    }

    private synchronized void throttleRequest() {
        long now = System.currentTimeMillis();
        long elapsed = now - lastRequestTime;

        if (elapsed < MIN_REQUEST_INTERVAL_MS) {
            try {
                Thread.sleep(MIN_REQUEST_INTERVAL_MS - elapsed);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        }

        lastRequestTime = System.currentTimeMillis();
    }

    private static class CacheEntry {
        final Map<String, Object> data;
        final long timestamp;

        CacheEntry(Map<String, Object> data) {
            this.data = data;
            this.timestamp = System.currentTimeMillis();
        }
    }
}
