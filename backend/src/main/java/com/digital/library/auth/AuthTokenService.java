package com.digital.library.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.Map;
import java.util.UUID;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class AuthTokenService {

    private static final Base64.Encoder URL_ENCODER = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder URL_DECODER = Base64.getUrlDecoder();
    private static final TypeReference<Map<String, Object>> MAP_TYPE = new TypeReference<>() {
    };

    private final ObjectMapper objectMapper;
    private final byte[] signingKey;
    private final long tokenExpirationHours;

    public AuthTokenService(
            ObjectMapper objectMapper,
            @Value("${app.security.token-secret}") String tokenSecret,
            @Value("${app.security.token-expiration-hours:24}") long tokenExpirationHours
    ) {
        this.objectMapper = objectMapper;
        this.signingKey = tokenSecret.getBytes(StandardCharsets.UTF_8);
        this.tokenExpirationHours = tokenExpirationHours;
    }

    public String generateToken(AppUser user) {
        String header = encodeJson(Map.of("alg", "HS256", "typ", "JWT"));
        String payload = encodeJson(Map.of(
                "sub", user.getId().toString(),
                "email", user.getEmail(),
                "role", user.getRole().name(),
                "exp", Instant.now().plus(tokenExpirationHours, ChronoUnit.HOURS).getEpochSecond()
        ));
        String signature = sign(header + "." + payload);
        return header + "." + payload + "." + signature;
    }

    public AuthenticatedUser parseToken(String token) {
        String[] parts = token.split("\\.");
        if (parts.length != 3) {
            throw new InvalidTokenException("Token format is invalid");
        }

        String signature = sign(parts[0] + "." + parts[1]);
        if (!MessageDigest.isEqual(signature.getBytes(StandardCharsets.UTF_8), parts[2].getBytes(StandardCharsets.UTF_8))) {
            throw new InvalidTokenException("Token signature is invalid");
        }

        Map<String, Object> payload = decodeJson(parts[1]);
        long expiresAt = toLong(payload.get("exp"));
        if (Instant.now().isAfter(Instant.ofEpochSecond(expiresAt))) {
            throw new InvalidTokenException("Token has expired");
        }

        return new AuthenticatedUser(
                UUID.fromString(String.valueOf(payload.get("sub"))),
                String.valueOf(payload.get("email")),
                UserRole.valueOf(String.valueOf(payload.get("role")))
        );
    }

    private String encodeJson(Map<String, Object> value) {
        try {
            return URL_ENCODER.encodeToString(objectMapper.writeValueAsBytes(value));
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to encode token payload", ex);
        }
    }

    private Map<String, Object> decodeJson(String value) {
        try {
            return objectMapper.readValue(URL_DECODER.decode(value), MAP_TYPE);
        } catch (Exception ex) {
            throw new InvalidTokenException("Token payload is invalid");
        }
    }

    private String sign(String value) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(signingKey, "HmacSHA256"));
            return URL_ENCODER.encodeToString(mac.doFinal(value.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to sign token", ex);
        }
    }

    private long toLong(Object value) {
        if (value instanceof Number number) {
            return number.longValue();
        }
        return Long.parseLong(String.valueOf(value));
    }
}
