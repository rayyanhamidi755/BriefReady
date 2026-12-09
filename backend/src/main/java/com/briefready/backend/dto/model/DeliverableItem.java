package com.briefready.backend.dto.model;

public record DeliverableItem(
        String id,
        String title,
        String description,
        DeliverableOrigin origin,
        Priority priority,
        String relatedRequirementId
) {
}
