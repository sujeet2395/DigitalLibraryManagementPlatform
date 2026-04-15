package com.digital.library.media;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.digital.library.common.ApiResponse;
import com.digital.library.common.PlatformEventPublisher;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/media")
public class MediaController {

    private final MediaAssetRepository mediaAssetRepository;
    private final PlatformEventPublisher eventPublisher;

    public MediaController(MediaAssetRepository mediaAssetRepository, PlatformEventPublisher eventPublisher) {
        this.mediaAssetRepository = mediaAssetRepository;
        this.eventPublisher = eventPublisher;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse create(@Valid @RequestBody MediaAssetRequest request) {
        MediaAsset mediaAsset = new MediaAsset();
        mediaAsset.setOwnerType(request.ownerType());
        mediaAsset.setOwnerId(request.ownerId());
        mediaAsset.setMediaType(request.mediaType());
        mediaAsset.setCdnUrl(request.cdnUrl());
        MediaAsset saved = mediaAssetRepository.save(mediaAsset);

        eventPublisher.publish(
                "MEDIA_UPLOADED",
                "MEDIA",
                saved.getId().toString(),
                "system",
                "{\"ownerType\":\"" + saved.getOwnerType() + "\"}"
        );

        return ApiResponse.ok("Media metadata saved", Map.of("mediaId", saved.getId()));
    }

    @GetMapping
    public List<MediaAsset> list(
            @RequestParam String ownerType,
            @RequestParam UUID ownerId
    ) {
        return mediaAssetRepository.findByOwnerTypeAndOwnerId(ownerType, ownerId);
    }

    @GetMapping("/{id}")
    public MediaAsset getById(@PathVariable UUID id) {
        return mediaAssetRepository.findById(id).orElseThrow();
    }
}

