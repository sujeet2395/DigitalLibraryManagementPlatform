package com.digital.library.media;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Set;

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
import org.springframework.web.multipart.MultipartFile;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaTypeFactory;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/media")
public class MediaController {

    private static final long MAX_UPLOAD_SIZE = 50L * 1024 * 1024;
    private static final Set<String> ALLOWED_TYPES = Set.of("image/jpeg", "image/png", "image/webp", "application/pdf");
    private static final Path UPLOAD_DIRECTORY = Path.of(System.getProperty("java.io.tmpdir"), "digital-library-media");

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

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, String> upload(@RequestParam("file") MultipartFile file) throws java.io.IOException {
        if (file.isEmpty() || file.getSize() > MAX_UPLOAD_SIZE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Select a file up to 50 MB.");
        }
        if (!ALLOWED_TYPES.contains(file.getContentType())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only JPG, PNG, WebP, and PDF files are supported.");
        }

        Files.createDirectories(UPLOAD_DIRECTORY);
        String extension = switch (file.getContentType()) {
            case "image/jpeg" -> ".jpg";
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            default -> ".pdf";
        };
        String fileName = UUID.randomUUID() + extension;
        Files.copy(file.getInputStream(), UPLOAD_DIRECTORY.resolve(fileName));
        return Map.of("url", "/api/media/files/" + fileName, "fileName", fileName);
    }

    @GetMapping("/files/{fileName}")
    public ResponseEntity<Resource> getUploadedFile(@PathVariable String fileName) throws java.net.MalformedURLException {
        if (!fileName.matches("[a-f0-9-]+\\.(jpg|png|webp|pdf)")) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        Path path = UPLOAD_DIRECTORY.resolve(fileName).normalize();
        Resource resource = new UrlResource(path.toUri());
        if (!resource.exists() || !resource.isReadable()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + fileName + "\"")
                .contentType(MediaTypeFactory.getMediaType(resource).orElse(MediaType.APPLICATION_OCTET_STREAM))
                .body(resource);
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

