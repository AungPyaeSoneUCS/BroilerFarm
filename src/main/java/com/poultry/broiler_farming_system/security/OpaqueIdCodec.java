package com.poultry.broiler_farming_system.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;

/**
 * Turns a numeric entity id into an opaque, URL-safe token and back, so an
 * admin route like {@code /admin/users/{id}} never shows a plain sequential
 * database id in the browser's address bar.
 *
 * <p><b>This is not an access-control mechanism.</b> Every route this feeds
 * is already gated by ROLE_ADMIN ("/admin/**" and "/api/v1/admin/**" in
 * SecurityConfig), so an admin could already look up any id directly -- the
 * token only stops a plain, incrementable integer from being visible in the
 * URL. The actual authorization boundary is unchanged.
 *
 * <p>AES/GCM with a random 12-byte nonce per call, so encoding the same id
 * twice yields two different-looking tokens (harmless -- both decode back to
 * the same id). The 32-byte key is SHA-256 of app.opaque-id.secret, so that
 * property can be any length rather than needing to be an exact AES key size.
 */
@Component
public class OpaqueIdCodec {

    private static final String CIPHER_ALGO = "AES/GCM/NoPadding";
    private static final int GCM_TAG_BITS = 128;
    private static final int NONCE_BYTES = 12;

    private final SecretKeySpec key;
    private final SecureRandom random = new SecureRandom();

    public OpaqueIdCodec(@Value("${app.opaque-id.secret}") String secret) {
        try {
            byte[] hashed = MessageDigest.getInstance("SHA-256").digest(secret.getBytes(StandardCharsets.UTF_8));
            this.key = new SecretKeySpec(hashed, "AES");
        } catch (java.security.NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is unavailable in this JVM.", e);
        }
    }

    public String encode(Long id) {
        try {
            byte[] nonce = new byte[NONCE_BYTES];
            random.nextBytes(nonce);

            Cipher cipher = Cipher.getInstance(CIPHER_ALGO);
            cipher.init(Cipher.ENCRYPT_MODE, key, new GCMParameterSpec(GCM_TAG_BITS, nonce));
            byte[] cipherText = cipher.doFinal(ByteBuffer.allocate(Long.BYTES).putLong(id).array());

            ByteBuffer combined = ByteBuffer.allocate(NONCE_BYTES + cipherText.length);
            combined.put(nonce).put(cipherText);
            return Base64.getUrlEncoder().withoutPadding().encodeToString(combined.array());
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("Failed to encode id " + id + " into an opaque token.", e);
        }
    }

    /**
     * @throws IllegalArgumentException if the token is malformed, tampered
     *                                   with, or was never issued by this codec.
     *                                   Maps to a plain 400 via GlobalExceptionHandler.
     */
    public Long decode(String token) {
        byte[] combined;
        try {
            combined = Base64.getUrlDecoder().decode(token);
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Invalid token.", e);
        }
        if (combined.length <= NONCE_BYTES) {
            throw new IllegalArgumentException("Invalid token.");
        }

        byte[] nonce = new byte[NONCE_BYTES];
        System.arraycopy(combined, 0, nonce, 0, NONCE_BYTES);
        byte[] cipherText = new byte[combined.length - NONCE_BYTES];
        System.arraycopy(combined, NONCE_BYTES, cipherText, 0, cipherText.length);

        try {
            Cipher cipher = Cipher.getInstance(CIPHER_ALGO);
            cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(GCM_TAG_BITS, nonce));
            byte[] idBytes = cipher.doFinal(cipherText);
            return ByteBuffer.wrap(idBytes).getLong();
        } catch (GeneralSecurityException e) {
            // GCM's auth tag failed -- the token was truncated, edited, or
            // signed with a different secret. Never a legitimate token.
            throw new IllegalArgumentException("Invalid or tampered token.", e);
        }
    }
}
