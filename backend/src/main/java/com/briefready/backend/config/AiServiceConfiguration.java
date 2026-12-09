package com.briefready.backend.config;

import java.time.Duration;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

@Configuration
public class AiServiceConfiguration {

    @Bean
    RestClient aiServiceRestClient(
            RestClient.Builder builder,
            AiServiceProperties properties
    ) {
        // Use HttpURLConnection to avoid the JDK HTTP client's h2c upgrade
        // handshake issue previously observed with Uvicorn + chunked POST bodies.
        SimpleClientHttpRequestFactory requestFactory =
                new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofSeconds(10));
        requestFactory.setReadTimeout(Duration.ofSeconds(180));

        RestClient.Builder configured = builder
                .baseUrl(properties.getBaseUrl())
                .requestFactory(requestFactory)
                .defaultHeader("Accept", "application/json");

        // In production, the Python service validates this shared secret.
        // Keep it in Render environment variables, never in source control.
        if (properties.getInternalToken() != null
                && !properties.getInternalToken().isBlank()) {
            configured.defaultHeader("X-AI-Service-Token", properties.getInternalToken());
        }

        return configured.build();
    }
}
