package com.poultry.broiler_farming_system.util;

import java.util.Optional;

/**
 * The one definition of "a strong enough password" for this project.
 *
 * <p>Rules, in the order they are checked:
 * <ol>
 *   <li><b>Length</b> — {@value #MIN_LENGTH}-{@value #MAX_LENGTH} characters.</li>
 *   <li><b>Uppercase</b> — at least one A-Z.</li>
 *   <li><b>Lowercase</b> — at least one a-z.</li>
 *   <li><b>Digit</b> — at least one 0-9.</li>
 *   <li><b>Special</b> — at least one character that is none of the above.</li>
 * </ol>
 *
 * <p>The mirror of this logic for the browser lives in
 * {@code shared/assets/js/password-validation.js}. The two must be changed
 * together -- the client copy exists to focus the offending input immediately,
 * not to be the only gate.
 */
public final class PasswordPolicy {

    public static final int MIN_LENGTH = 8;
    public static final int MAX_LENGTH = 15;

    private PasswordPolicy() {
    }

    /** Why a password was rejected, with the message shown to the user. */
    public enum Violation {
        REQUIRED("စကားဝှက် ဖြည့်စွက်ပါ။"),
        BAD_LENGTH("စကားဝှက်သည် အက္ခရာ " + MyanmarNumberUtils.toMyanmarDigits(MIN_LENGTH)
                + " လုံးမှ " + MyanmarNumberUtils.toMyanmarDigits(MAX_LENGTH) + " လုံးအထိ ဖြစ်ရပါမည်။"),
        MISSING_UPPERCASE("စကားဝှက်တွင် အင်္ဂလိပ်စာလုံးအကြီး (A-Z) အနည်းဆုံး တစ်လုံး ပါဝင်ရပါမည်။"),
        MISSING_LOWERCASE("စကားဝှက်တွင် အင်္ဂလိပ်စာလုံးအသေး (a-z) အနည်းဆုံး တစ်လုံး ပါဝင်ရပါမည်။"),
        MISSING_DIGIT("စကားဝှက်တွင် ဂဏန်း (0-9) အနည်းဆုံး တစ်လုံး ပါဝင်ရပါမည်။"),
        MISSING_SPECIAL("စကားဝှက်တွင် အထူးအက္ခရာ (!@#$%... စသည်) အနည်းဆုံး တစ်လုံး ပါဝင်ရပါမည်။");

        private final String message;

        Violation(String message) {
            this.message = message;
        }

        /** User-facing Burmese text; frontends render {@code body.message} as-is. */
        public String message() {
            return message;
        }
    }

    /**
     * @return empty when the password is acceptable, otherwise the first rule it broke.
     */
    public static Optional<Violation> validate(String raw) {
        if (raw == null || raw.isEmpty()) {
            return Optional.of(Violation.REQUIRED);
        }
        if (raw.length() < MIN_LENGTH || raw.length() > MAX_LENGTH) {
            return Optional.of(Violation.BAD_LENGTH);
        }

        boolean hasUpper = false;
        boolean hasLower = false;
        boolean hasDigit = false;
        boolean hasSpecial = false;
        for (int i = 0; i < raw.length(); i++) {
            char c = raw.charAt(i);
            if (Character.isUpperCase(c)) {
                hasUpper = true;
            } else if (Character.isLowerCase(c)) {
                hasLower = true;
            } else if (Character.isDigit(c)) {
                hasDigit = true;
            } else {
                hasSpecial = true;
            }
        }

        if (!hasUpper) {
            return Optional.of(Violation.MISSING_UPPERCASE);
        }
        if (!hasLower) {
            return Optional.of(Violation.MISSING_LOWERCASE);
        }
        if (!hasDigit) {
            return Optional.of(Violation.MISSING_DIGIT);
        }
        if (!hasSpecial) {
            return Optional.of(Violation.MISSING_SPECIAL);
        }
        return Optional.empty();
    }

    public static boolean isValid(String raw) {
        return validate(raw).isEmpty();
    }

    /**
     * Throws {@link IllegalArgumentException} (mapped to 400 by
     * GlobalExceptionHandler) when {@code raw} breaks a rule. For service
     * methods, which must stand on their own rather than trusting that the
     * caller came through an {@code @Valid} controller.
     */
    public static void require(String raw) {
        validate(raw).ifPresent(violation -> {
            throw new IllegalArgumentException(violation.message());
        });
    }
}
