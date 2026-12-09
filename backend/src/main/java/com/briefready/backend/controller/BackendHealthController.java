package com.briefready.backend.controller;

import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Lightweight health endpoint for the React frontend.
 * This endpoint does not call the Python AI service or Gemini.
 */
@RestController
@RequestMapping("/api/v1/health")
public class BackendHealthController {

    @GetMapping
    public Map<String, String> health() {
        return Map.of(
                "status", "UP",
                "service", "briefready-backend"
        );
    }
}
