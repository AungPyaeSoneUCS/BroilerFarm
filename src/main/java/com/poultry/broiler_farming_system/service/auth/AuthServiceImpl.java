package com.poultry.broiler_farming_system.service.auth;

import com.poultry.broiler_farming_system.dto.auth.AuthResponse;
import com.poultry.broiler_farming_system.dto.auth.LoginRequest;
import com.poultry.broiler_farming_system.dto.auth.RegisterRequest;
import com.poultry.broiler_farming_system.entity.User;
import com.poultry.broiler_farming_system.entity.enums.AccountType;
import com.poultry.broiler_farming_system.exception.AccountBannedException;
import com.poultry.broiler_farming_system.exception.DuplicateResourceException;
import com.poultry.broiler_farming_system.exception.InvalidCredentialsException;
import com.poultry.broiler_farming_system.repository.UserRepository;
import com.poultry.broiler_farming_system.security.JwtService;
import com.poultry.broiler_farming_system.security.UserPrincipal;
import com.poultry.broiler_farming_system.util.PasswordPolicy;
import com.poultry.broiler_farming_system.util.PhoneNumbers;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.Locale;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
@Transactional
public class AuthServiceImpl implements AuthService {

    // Kept in step with the @Email constraint on RegisterRequest -- see
    // validateEmailFormat for why both exist.
    private static final Pattern EMAIL_PATTERN =
            Pattern.compile("^[^\\s@]+@[^\\s@.]+(\\.[^\\s@.]+)*\\.[A-Za-z]{2,}$");

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    @Override
    public AuthResponse register(RegisterRequest request) {
        validateRegisterRequest(request);

        // Store and compare one canonical form. Email local-parts are
        // case-sensitive per RFC 5321 but no real mail provider treats them
        // that way, and the users.email UNIQUE index is case-SENSITIVE -- so
        // without this, "A@x.com" and "a@x.com" both pass existsBy... and both
        // insert, leaving two accounts nobody can tell apart at login.
        String email = normalizeEmail(request.email());

        if (userRepository.existsByUsername(request.username().trim())) {
            throw new DuplicateResourceException("Username '" + request.username().trim() + "' is already taken.");
        }
        // IgnoreCase so pre-existing mixed-case rows are still matched; the
        // lowercase form above is what any NEW row gets.
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException("Email '" + email + "' is already registered.");
        }

        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setUsername(request.username().trim());
        // Store the canonical form (Myanmar digits folded to Latin, separators
        // stripped) for the same reason the email is normalized above: one
        // shape in the column means searches and comparisons behave.
        user.setPhoneNumber(PhoneNumbers.normalize(request.phoneNumber()));
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setLocation(request.location());
        if (StringUtils.hasText(request.preferredLanguage())) {
            user.setPreferredLanguage(request.preferredLanguage().trim());
        }
        user.setAccountType(parseAccountType(request.accountType()));
        // role=FREE, isBanned/isFlaggedForReview=false via entity field defaults.

        User saved = userRepository.save(user);
        return toAuthResponse(new UserPrincipal(saved));
    }

    @Override
    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        Authentication authentication;
        try {
            authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.usernameOrEmail(), request.password()));
        } catch (DisabledException ex) {
            throw new AccountBannedException("This account has been banned.");
        } catch (BadCredentialsException ex) {
            throw new InvalidCredentialsException("Invalid username/email or password.");
        }

        return toAuthResponse((UserPrincipal) authentication.getPrincipal());
    }

    private void validateRegisterRequest(RegisterRequest request) {
        requireText(request.fullName(), "fullName");
        requireText(request.username(), "username");
        // Covers "required" as well as the 09-prefix / length / no-sequential
        // rules -- see PhoneNumbers.
        PhoneNumbers.require(request.phoneNumber());
        requireText(request.email(), "email");
        validateEmailFormat(normalizeEmail(request.email()));
        // Covers "required" as well as the length / strength rules -- see
        // PasswordPolicy.
        PasswordPolicy.require(request.password());
    }

    private void requireText(String value, String fieldName) {
        if (!StringUtils.hasText(value)) {
            throw new IllegalArgumentException(fieldName + " is required.");
        }
    }

    /**
     * Trims and lowercases. The single place a stored address is canonicalised
     * -- anything that writes users.email must go through here or the UNIQUE
     * index stops meaning what it looks like it means.
     */
    private String normalizeEmail(String raw) {
        return raw.trim().toLowerCase(Locale.ROOT);
    }

    /**
     * Structural check only -- it does not try to prove the address is
     * deliverable, which no synchronous check can.
     *
     * <p>Duplicates the {@code @Email} constraint on RegisterRequest on
     * purpose. That annotation only fires for callers that arrive through
     * {@code @Valid} on the controller; this service is a public API in its
     * own right, and a rule that silently stops applying depending on the
     * entry point is not a rule. The regex is intentionally the conservative
     * subset both agree on: one @, no whitespace, a dot-separated domain with
     * a 2+ letter TLD.
     */
    private void validateEmailFormat(String email) {
        if (!EMAIL_PATTERN.matcher(email).matches()) {
            throw new IllegalArgumentException("Please enter a valid email address.");
        }
    }

    private AccountType parseAccountType(String value) {
        if (!StringUtils.hasText(value)) {
            throw new IllegalArgumentException("accountType is required.");
        }
        try {
            return AccountType.valueOf(value.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException("accountType must be GUEST or FARMER.");
        }
    }

    private AuthResponse toAuthResponse(UserPrincipal principal) {
        String token = jwtService.generateToken(principal);
        return new AuthResponse(
                token,
                "Bearer",
                jwtService.getExpirationSeconds(),
                principal.getId(),
                principal.getUsername(),
                principal.getUser().getRole(),
                principal.getUser().getAccountType()
        );
    }
}
