package com.wuhan.geohub.controller;

import com.wuhan.geohub.common.Result;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Health-check REST controller.
 * Provides a liveness/readiness endpoint for monitoring and load balancers.
 */
@Slf4j
@RestController
@RequestMapping("/api")
public class HealthController {

    private static final String VERSION = "1.0.0";

    /**
     * Basic health-check endpoint.
     * Returns service status, current timestamp, and application version.
     *
     * @return health payload: {status, timestamp, version}
     */
    @GetMapping("/health")
    public Result<Map<String, Object>> health() {
        log.debug("GET /api/health");
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("status", "UP");
        data.put("timestamp", Instant.now().toEpochMilli());
        data.put("version", VERSION);
        return Result.success(data);
    }
}
