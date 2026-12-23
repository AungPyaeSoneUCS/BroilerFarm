package com.poultry.broiler_farming_system.util;

import java.util.Optional;

/**
 * The one definition of "a valid phone number" for this project.
 *
 * <p>Rules, in the order they are checked:
 * <ol>
 *   <li><b>Prefix</b> — the number must start with {@code 09}.</li>
 *   <li><b>Digits only</b> — after normalization nothing but 0-9 may remain.</li>
 *   <li><b>Length</b> — exactly {@value #SHORT_LENGTH} or exactly
 *       {@value #LONG_LENGTH} digits in total (a length in between, e.g. 10,
 *       is rejected) — the Myanmar mobile format {@code 09} + 7 or 9
 *       subscriber digits, nothing else.</li>
 *   <li><b>No sequential runs</b> — the digits after {@code 09} must not contain a
 *       run of {@value #MIN_FORBIDDEN_RUN} or more digits that ascend by one
 *       (123456), descend by one (987654), or repeat (111111).</li>
 * </ol>
 *
 * <p>Only rules 1-3 are expressible as a regex ({@link #SHAPE}); rule 4 needs a
 * scan, which is why this class exists instead of a bare {@code @Pattern}.
 *
 * <p>{@link #normalize(String)} is applied first and is deliberately limited to
 * things that are <em>formatting</em> rather than a different number: Myanmar
 * digits (၀၉၇...) become Latin ones, and spaces, dashes, dots and parentheses
 * are dropped. It does NOT rewrite {@code +959}/{@code 959} into {@code 09} --
 * the prefix rule is meant to be literal. If international entry should be
 * accepted later, that rewrite belongs here and nowhere else.
 *
 * <p>The mirror of this logic for the browser lives in
 * {@code shared/assets/js/phone-validation.js}. The two must be changed
 * together -- the client copy exists to focus the offending input immediately,
 * not to be the only gate.
 */
public final class PhoneNumbers {

    public static final String REQUIRED_PREFIX = "09";

    /**
     * The only two total lengths a phone number may have -- NOT a range.
     * 10 digits (or any other count) is rejected exactly like 5 or 20 would
     * be; there is deliberately no MIN_LENGTH/MAX_LENGTH pair here because
     * that would silently accept everything in between.
     */
    public static final int SHORT_LENGTH = 9;
    public static final int LONG_LENGTH = 11;

    /**
     * How many digits a same/ascending/descending run needs before it counts as
     * a "simple sequential pattern". Six is short enough to catch 111111 and
     * 123456 and long enough that a genuine number is very unlikely to trip it
     * (a 9-digit number would have to be two thirds pattern).
     */
    public static final int MIN_FORBIDDEN_RUN = 6;

    /**
     * Shape only -- prefix, digits, length. Says nothing about rule 4, so this
     * is never sufficient on its own; use {@link #validate(String)}.
     * Exposed because it is the right thing to put in an {@code inputmode}
     * hint or a quick check, and because it documents the format in one place.
     */
    public static final String SHAPE = "^09(\\d{" + (SHORT_LENGTH - 2) + "}|\\d{" + (LONG_LENGTH - 2) + "})$";

    private PhoneNumbers() {
    }

    /** Why a phone number was rejected, with the message shown to the user. */
    public enum Violation {
        REQUIRED("ဖုန်းနံပါတ် ဖြည့်စွက်ပါ။"),
        NOT_DIGITS("ဖုန်းနံပါတ်တွင် ဂဏန်းများသာ ပါဝင်ရပါမည်။"),
        BAD_PREFIX("ဖုန်းနံပါတ်သည် ၀၉ ဖြင့် စတင်ရပါမည်။"),
        BAD_LENGTH("ဖုန်းနံပါတ်သည် ဂဏန်း " + MyanmarNumberUtils.toMyanmarDigits(SHORT_LENGTH)
                + " လုံး (သို့မဟုတ်) " + MyanmarNumberUtils.toMyanmarDigits(LONG_LENGTH)
                + " လုံး အတိအကျ ဖြစ်ရပါမည်။"),
        SEQUENTIAL("ဖုန်းနံပါတ်တွင် ဆက်တိုက်ဂဏန်းစဉ် (ဥပမာ ၁၂၃၄၅၆ သို့မဟုတ် ၁၁၁၁၁၁) ပါဝင်၍ မရပါ။");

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
     * Strips formatting so the rules below compare like with like. Myanmar
     * digits are folded to Latin because the app encourages typing them
     * elsewhere (see {@code shared/assets/js/burmese-numerals.js}) and a user
     * who types ၀၉ here means 09.
     */
    public static String normalize(String raw) {
        if (raw == null) {
            return "";
        }
        StringBuilder sb = new StringBuilder(raw.length());
        for (char c : raw.toCharArray()) {
            if (c >= '၀' && c <= '၉') {
                sb.append((char) ('0' + (c - '၀')));
            } else if (c == ' ' || c == '-' || c == '.' || c == '(' || c == ')'
                    || c == ' ' || c == '\t') {
                // formatting only -- drop it
            } else {
                sb.append(c);
            }
        }
        return sb.toString();
    }

    /**
     * @return empty when the number is acceptable, otherwise the first rule it broke.
     */
    public static Optional<Violation> validate(String raw) {
        String value = normalize(raw);

        if (value.isEmpty()) {
            return Optional.of(Violation.REQUIRED);
        }
        if (!isAllDigits(value)) {
            return Optional.of(Violation.NOT_DIGITS);
        }
        // Prefix before length: "0912" should be told it is too short, but
        // "0812345678" should be told about the prefix rather than sent away
        // to fix a length that is already fine.
        if (!value.startsWith(REQUIRED_PREFIX)) {
            return Optional.of(Violation.BAD_PREFIX);
        }
        if (value.length() != SHORT_LENGTH && value.length() != LONG_LENGTH) {
            return Optional.of(Violation.BAD_LENGTH);
        }
        if (hasForbiddenRun(value.substring(REQUIRED_PREFIX.length()), MIN_FORBIDDEN_RUN)) {
            return Optional.of(Violation.SEQUENTIAL);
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

    private static boolean isAllDigits(String value) {
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            if (c < '0' || c > '9') {
                return false;
            }
        }
        return true;
    }

    /**
     * True when {@code digits} contains {@code minRun} or more consecutive
     * characters whose step is a constant 0 (repeat), +1 (ascending) or -1
     * (descending).
     *
     * <p>The step is plain subtraction, not modulo 10, so "8901" does not count
     * as ascending. Wrapping runs are rare enough in fake numbers, and treating
     * them as sequential would reject genuine numbers that happen to cross a 9.
     */
    static boolean hasForbiddenRun(String digits, int minRun) {
        if (digits.length() < minRun) {
            return false;
        }
        int runLength = 1;
        int runStep = Integer.MIN_VALUE;

        for (int i = 1; i < digits.length(); i++) {
            int step = digits.charAt(i) - digits.charAt(i - 1);
            if (!isForbiddenStep(step)) {
                runStep = Integer.MIN_VALUE;
                runLength = 1;
            } else if (step == runStep) {
                runLength++;
            } else {
                runStep = step;
                runLength = 2;
            }
            if (runLength >= minRun) {
                return true;
            }
        }
        return false;
    }

    private static boolean isForbiddenStep(int step) {
        return step == 0 || step == 1 || step == -1;
    }
}
