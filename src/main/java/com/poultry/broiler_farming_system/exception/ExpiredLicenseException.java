package com.poultry.broiler_farming_system.exception;

/**
 * Thrown when an action requires a usable licence and the farmer's licence is
 * expired, unverified, rejected or revoked.
 *
 * <p>Distinct from InvalidRequestStateException on purpose: the frontend needs
 * to tell this case apart to show the "သက်တမ်းတိုးရန်" call to action rather
 * than a generic error. GlobalExceptionHandler maps it to 409 CONFLICT -- not
 * 403, which would suggest the user lacks permission when in fact they lack a
 * current document, and not 400, which would suggest they sent something
 * malformed.
 */
public class ExpiredLicenseException extends RuntimeException {

    public ExpiredLicenseException(String message) {
        super(message);
    }
}
