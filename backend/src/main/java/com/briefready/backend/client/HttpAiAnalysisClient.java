package com.briefready.backend.client;

import java.util.Map;

import com.briefready.backend.dto.ai.AiRegenerateCommand;
import com.briefready.backend.dto.ai.AiRegeneratedSection;
import com.briefready.backend.dto.model.AnalysisContent;
import com.briefready.backend.dto.request.RegenerateSectionRequest;
import com.briefready.backend.exception.AiServiceException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

@Component
@ConditionalOnProperty(
        prefix = "briefready.ai",
        name = "mode",
        havingValue = "http",
        matchIfMissing = true
)
public class HttpAiAnalysisClient implements AiAnalysisClient {

    private static final Logger log = LoggerFactory.getLogger(HttpAiAnalysisClient.class);

    private final RestClient restClient;

    public HttpAiAnalysisClient(RestClient aiServiceRestClient) {
        this.restClient = aiServiceRestClient;
    }

    @Override
    public AnalysisContent analyze(String projectRequest) {
        try {
            AnalysisContent response = restClient.post()
                    .uri("/internal/v1/analyze")
                    .contentType(MediaType.APPLICATION_JSON)
                    .accept(MediaType.APPLICATION_JSON)
                    .body(Map.of("projectRequest", projectRequest))
                    .retrieve()
                    .body(AnalysisContent.class);

            if (response == null) {
                throw new AiServiceException("AI service returned an empty analysis response.");
            }
            return response;
        } catch (RestClientResponseException exception) {
            log.warn(
                    "AI service analysis request failed with HTTP {}. Response body: {}",
                    exception.getStatusCode().value(),
                    safeResponseBody(exception)
            );
            throw AiServiceException.fromUpstream(
                    exception.getStatusCode().value(),
                    "The AI service could not complete the analysis.",
                    exception
            );
        } catch (ResourceAccessException exception) {
            throw AiServiceException.unavailable(
                    "Could not connect to the Python AI service.", exception
            );
        } catch (RestClientException exception) {
            throw AiServiceException.unavailable(
                    "Communication with the Python AI service failed.", exception
            );
        }
    }

    @Override
    public AiRegeneratedSection regenerate(RegenerateSectionRequest request) {
        try {
            AiRegeneratedSection response = restClient.post()
                    .uri("/internal/v1/sections/regenerate")
                    .contentType(MediaType.APPLICATION_JSON)
                    .accept(MediaType.APPLICATION_JSON)
                    .body(new AiRegenerateCommand(
                            request.originalRequest(),
                            request.section(),
                            request.currentContent(),
                            request.additionalInstruction()
                    ))
                    .retrieve()
                    .body(AiRegeneratedSection.class);

            if (response == null || response.content() == null) {
                throw new AiServiceException("AI service returned an empty regenerated section.");
            }
            return response;
        } catch (RestClientResponseException exception) {
            log.warn(
                    "AI service section regeneration failed with HTTP {}. Response body: {}",
                    exception.getStatusCode().value(),
                    safeResponseBody(exception)
            );
            throw AiServiceException.fromUpstream(
                    exception.getStatusCode().value(),
                    "The AI service could not regenerate this section.",
                    exception
            );
        } catch (ResourceAccessException exception) {
            throw AiServiceException.unavailable(
                    "Could not connect to the Python AI service.", exception
            );
        } catch (RestClientException exception) {
            throw AiServiceException.unavailable(
                    "Communication with the Python AI service failed.", exception
            );
        }
    }

    @Override
    public String mode() {
        return "LIVE_AI";
    }

    private String safeResponseBody(RestClientResponseException exception) {
        String body = exception.getResponseBodyAsString();
        if (body == null || body.isBlank()) {
            return "<empty>";
        }
        // Keep logs bounded; never log credentials or request payloads.
        return body.length() <= 1_000 ? body : body.substring(0, 1_000) + "...";
    }
}
