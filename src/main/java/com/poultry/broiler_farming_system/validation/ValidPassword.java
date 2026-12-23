package com.poultry.broiler_farming_system.validation;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Declarative form of the rules in
 * {@link com.poultry.broiler_farming_system.util.PasswordPolicy}: 8-15
 * characters, with at least one uppercase letter, one lowercase letter, one
 * digit and one special character.
 *
 * <p>The rejection message is chosen per violation by the validator, so the
 * user is told which rule they broke rather than a generic "invalid". The
 * {@code message} attribute below is only the fallback Bean Validation
 * requires.
 *
 * <p>This is the OUTER gate, applied to {@code @Valid} JSON request bodies.
 * Services re-check with {@code PasswordPolicy.require} for the same reason
 * RegisterRequest documents: a service is callable in its own right and must
 * not depend on having been reached through an annotated controller.
 */
@Documented
@Constraint(validatedBy = PasswordValidator.class)
@Target({ElementType.FIELD, ElementType.PARAMETER, ElementType.RECORD_COMPONENT})
@Retention(RetentionPolicy.RUNTIME)
public @interface ValidPassword {

    String message() default "စကားဝှက် မမှန်ကန်ပါ။";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};
}
