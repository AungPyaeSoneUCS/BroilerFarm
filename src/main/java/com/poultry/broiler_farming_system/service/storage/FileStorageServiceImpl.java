package com.poultry.broiler_farming_system.service.storage;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Set;
import java.util.UUID;

@Service
public class FileStorageServiceImpl implements FileStorageService {

    // Every image upload in the app (licence photo, sales/buy post photo,
    // payment slip, premium screenshot, profile/group-chat avatar) goes
    // through store() -- this is the one place that decides what "an image"
    // means, so every caller gets the same strict rule and the same message.
    // Deliberately narrower than "any image/*": no webp/gif/bmp/svg, per
    // spec. Checked against BOTH the declared content type and the filename
    // extension -- a mismatch (a .png renamed to .jpg, or a browser that
    // left contentType blank) is rejected rather than guessed at.
    private static final Set<String> ALLOWED_IMAGE_CONTENT_TYPES = Set.of("image/jpeg", "image/png");
    private static final Set<String> ALLOWED_IMAGE_EXTENSIONS = Set.of("jpg", "jpeg", "png");

    @Value("${app.upload.dir}")
    private String uploadDir;

    @Override
    public String store(MultipartFile file, String subDirectory, String filenamePrefix) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("file is required.");
        }
        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_IMAGE_CONTENT_TYPES.contains(contentType.toLowerCase())) {
            throw new IllegalArgumentException("Only .jpg, .jpeg, and .png image files are allowed.");
        }
        String extension = extensionOf(file.getOriginalFilename());
        if (!ALLOWED_IMAGE_EXTENSIONS.contains(extension)) {
            throw new IllegalArgumentException("Only .jpg, .jpeg, and .png image files are allowed.");
        }

        return write(file, subDirectory, filenamePrefix, extensionFor(contentType));
    }

    @Override
    public String storeDocument(MultipartFile file, String subDirectory, String filenamePrefix) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("file is required.");
        }
        String contentType = file.getContentType();
        if (!"application/pdf".equals(contentType)) {
            throw new IllegalArgumentException("Only PDF files are allowed.");
        }

        return write(file, subDirectory, filenamePrefix, ".pdf");
    }

    private String write(MultipartFile file, String subDirectory, String filenamePrefix, String extension) {
        String filename = filenamePrefix + "-" + UUID.randomUUID() + extension;

        try {
            Path targetDir = Path.of(uploadDir, subDirectory);
            Files.createDirectories(targetDir);
            Files.copy(file.getInputStream(), targetDir.resolve(filename));
        } catch (IOException ex) {
            throw new UncheckedIOException("Failed to store uploaded file.", ex);
        }

        return "/uploads/" + subDirectory + "/" + filename;
    }

    @Override
    public void delete(String publicUrl) {
        if (publicUrl == null || !publicUrl.startsWith("/uploads/")) {
            return;
        }
        try {
            Path path = Path.of(uploadDir, publicUrl.substring("/uploads/".length()));
            Files.deleteIfExists(path);
        } catch (IOException ignored) {
            // Best-effort cleanup; a leftover orphaned file is not worth failing the request over.
        }
    }

    // contentType is one of ALLOWED_IMAGE_CONTENT_TYPES by the time this runs
    // (store() checks first), so this is just the two-way mapping, not a
    // fallback guess.
    private String extensionFor(String contentType) {
        return "image/png".equals(contentType) ? ".png" : ".jpg";
    }

    // Lower-cased extension without the dot, or "" if the filename has none.
    // The browser-supplied original filename is untrusted content otherwise
    // (it is never itself written to disk -- write() always generates its
    // own filename), but reading its extension for this comparison is safe.
    private String extensionOf(String originalFilename) {
        if (!StringUtils.hasText(originalFilename)) {
            return "";
        }
        int dot = originalFilename.lastIndexOf('.');
        return dot == -1 ? "" : originalFilename.substring(dot + 1).toLowerCase();
    }
}
