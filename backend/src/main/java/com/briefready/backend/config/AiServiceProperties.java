package com.briefready.backend.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "briefready.ai")
public class AiServiceProperties {

    /** Base URL of the Python FastAPI service. */
    private String baseUrl = "http://localhost:8000";

    /** Selects the `http` live client or the `mock` local demo client. */
    private String mode = "http";

    /** Shared secret used to authenticate backend-to-AI-service requests. */
    private String internalToken = "";

    public String getBaseUrl() {
        return baseUrl;
    }

    public void setBaseUrl(String baseUrl) {
        this.baseUrl = baseUrl;
    }

    public String getMode() {
        return mode;
    }

    public void setMode(String mode) {
        this.mode = mode;
    }

    public String getInternalToken() {
        return internalToken;
    }

    public void setInternalToken(String internalToken) {
        this.internalToken = internalToken;
    }
}
