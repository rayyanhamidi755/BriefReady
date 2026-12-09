package com.briefready.backend.dto.model;

import java.util.List;

public record ProjectBrief(
        String projectTitle,
        String overview,
        List<String> objectives,
        List<String> confirmedScope,
        List<String> toBeConfirmed,
        List<String> constraints,
        String timeline,
        String budget,
        List<String> responsibilities,
        List<String> acceptanceCriteria
) {
    public static ProjectBrief empty() {
        return new ProjectBrief(
                "Project brief",
                "A structured draft based only on the provided request.",
                List.of(), List.of(), List.of(), List.of(),
                "To be confirmed", "To be confirmed", List.of(), List.of()
        );
    }
}
