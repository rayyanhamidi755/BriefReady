package com.briefready.backend.exception;

import org.springframework.http.HttpStatus;

public class AiServiceException extends RuntimeException {

    private final HttpStatus status;

    public AiServiceException(String message) {
        super(message);
        this.status = HttpStatus.BAD_GATEWAY;
    }

    public AiServiceException(String message, Throwable cause) {
        super(message, cause);
        this.status = HttpStatus.BAD_GATEWAY;
    }

    private AiServiceException(HttpStatus status, String message, Throwable cause) {
        super(message, cause);
        this.status = status;
    }

    public static AiServiceException unavailable(String message, Throwable cause) {
        return new AiServiceException(HttpStatus.SERVICE_UNAVAILABLE, message, cause);
    }

    public static AiServiceException fromUpstream(
            int upstreamStatus,
            String message,
            Throwable cause
    ) {
        // Preserve temporary-unavailability and timeout semantics for the API caller.
        if (upstreamStatus == 503) {
            return new AiServiceException(HttpStatus.SERVICE_UNAVAILABLE, message, cause);
        }
        if (upstreamStatus == 504) {
            return new AiServiceException(HttpStatus.GATEWAY_TIMEOUT, message, cause);
        }
        // A validation or internal error from our private AI service is a bad-gateway
        // condition from the perspective of the public backend API.
        return new AiServiceException(HttpStatus.BAD_GATEWAY, message, cause);
    }

    public HttpStatus getStatus() {
        return status;
    }
}
