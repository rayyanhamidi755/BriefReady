package com.briefready.backend.controller;

import com.briefready.backend.dto.request.AnalyzeRequest;
import com.briefready.backend.dto.request.RegenerateSectionRequest;
import com.briefready.backend.dto.response.AnalysisResponse;
import com.briefready.backend.dto.response.RegeneratedSectionResponse;
import com.briefready.backend.service.AnalysisService;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping(path = "/api/v1/analyze", produces = MediaType.APPLICATION_JSON_VALUE)
public class AnalysisController {

    private final AnalysisService analysisService;

    public AnalysisController(AnalysisService analysisService) {
        this.analysisService = analysisService;
    }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public AnalysisResponse analyze(@Valid @RequestBody AnalyzeRequest request) {
        return analysisService.analyze(request);
    }

    @PostMapping(path = "/regenerate", consumes = MediaType.APPLICATION_JSON_VALUE)
    public RegeneratedSectionResponse regenerate(@Valid @RequestBody RegenerateSectionRequest request) {
        return analysisService.regenerate(request);
    }
}
