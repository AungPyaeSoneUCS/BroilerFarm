package com.poultry.broiler_farming_system.validation;

import com.poultry.broiler_farming_system.util.PasswordPolicy;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

import java.util.Optional;

public class PasswordValidator implements ConstraintValidator<ValidPassword, String> {

    @Override
    public boolean isValid(String value, ConstraintValidatorContext context) {
        Optional<PasswordPolicy.Violation> violation = PasswordPolicy.validate(value);
        if (violation.isEmpty()) {
            return true;
        }

        // Replace the annotation's generic default with the specific rule that
        // was broken -- GlobalExceptionHandler joins these into the single
        // `message` string the frontends display.
        context.disableDefaultConstraintViolation();
        context.buildConstraintViolationWithTemplate(escapeEl(violation.get().message()))
                .addConstraintViolation();
        return false;
    }

    /**
     * Message templates go through EL interpolation, where a stray {@code $} or
     * {@code {} } would be read as an expression. Our messages are plain
     * Burmese text, but escaping keeps that true if one ever gains punctuation.
     */
    private static String escapeEl(String message) {
        return message.replace("\\", "\\\\").replace("$", "\\$").replace("{", "\\{").replace("}", "\\}");
    }
}
