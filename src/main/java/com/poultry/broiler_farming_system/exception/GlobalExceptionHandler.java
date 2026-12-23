package com.poultry.broiler_farming_system.exception;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

import java.io.UncheckedIOException;
import java.time.LocalDateTime;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ApiError> handleNotFound(ResourceNotFoundException ex) {
        return build(HttpStatus.NOT_FOUND, ex.getMessage());
    }

    @ExceptionHandler(ProfaneContentException.class)
    public ResponseEntity<ApiError> handleProfanity(ProfaneContentException ex) {
        return build(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    @ExceptionHandler(MissingSystemConfigurationException.class)
    public ResponseEntity<ApiError> handleMissingConfiguration(MissingSystemConfigurationException ex) {
        return build(HttpStatus.UNPROCESSABLE_CONTENT, ex.getMessage());
    }

    @ExceptionHandler(UnauthorizedActionException.class)
    public ResponseEntity<ApiError> handleUnauthorized(UnauthorizedActionException ex) {
        return build(HttpStatus.FORBIDDEN, ex.getMessage());
    }

    @ExceptionHandler(InvalidAlarmStateException.class)
    public ResponseEntity<ApiError> handleInvalidState(InvalidAlarmStateException ex) {
        return build(HttpStatus.CONFLICT, ex.getMessage());
    }

    @ExceptionHandler(InvalidBatchStateException.class)
    public ResponseEntity<ApiError> handleInvalidBatchState(InvalidBatchStateException ex) {
        return build(HttpStatus.CONFLICT, ex.getMessage());
    }

    @ExceptionHandler(InvalidPaymentStateException.class)
    public ResponseEntity<ApiError> handleInvalidPaymentState(InvalidPaymentStateException ex) {
        return build(HttpStatus.CONFLICT, ex.getMessage());
    }

    @ExceptionHandler(BanRequiresWarningException.class)
    public ResponseEntity<ApiError> handleBanRequiresWarning(BanRequiresWarningException ex) {
        return build(HttpStatus.CONFLICT, ex.getMessage());
    }

    @ExceptionHandler(AppealAlreadyResolvedException.class)
    public ResponseEntity<ApiError> handleAppealAlreadyResolved(AppealAlreadyResolvedException ex) {
        return build(HttpStatus.CONFLICT, ex.getMessage());
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ApiError> handleBadInput(IllegalArgumentException ex) {
        return build(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    /**
     * Bean Validation failures from {@code @Valid} request bodies.
     *
     * <p>Without this handler Spring answers with its own default error body,
     * which has no {@code message} field -- and every frontend on this project
     * reads exactly that field ({@code result.body.message}) to decide what to
     * show. A validation failure would surface to the user as a blank or
     * "undefined" error, so the annotations would be actively worse than the
     * manual checks they supplement. Collapsing to the same ApiError shape as
     * every other handler keeps one error contract across the whole API.
     *
     * <p>Field messages are joined rather than returned as a map because that
     * is what the existing single-line alert boxes can render; the field names
     * are prefixed so a multi-field failure still says which input is wrong.
     */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiError> handleValidationErrors(MethodArgumentNotValidException ex) {
        String message = ex.getBindingResult().getFieldErrors().stream()
                .map(error -> error.getDefaultMessage() != null
                        ? error.getDefaultMessage()
                        : error.getField() + " is invalid.")
                .distinct()
                .collect(java.util.stream.Collectors.joining(" "));
        return build(HttpStatus.BAD_REQUEST,
                message.isBlank() ? "Some of the details you entered are not valid." : message);
    }

    @ExceptionHandler(SchedulingException.class)
    public ResponseEntity<ApiError> handleScheduling(SchedulingException ex) {
        return build(HttpStatus.INTERNAL_SERVER_ERROR, ex.getMessage());
    }

    @ExceptionHandler(DuplicateResourceException.class)
    public ResponseEntity<ApiError> handleDuplicate(DuplicateResourceException ex) {
        return build(HttpStatus.CONFLICT, ex.getMessage());
    }

    @ExceptionHandler(ResourceInUseException.class)
    public ResponseEntity<ApiError> handleResourceInUse(ResourceInUseException ex) {
        return build(HttpStatus.CONFLICT, ex.getMessage());
    }

    /**
     * Last-resort net for a delete/update that hits a foreign key constraint
     * no service-layer check caught first (this is what used to happen for
     * {@code EstimationMedicineConfig} deletion -- see
     * EstimationConfigServiceImpl.deleteMedicine(), which now checks
     * proactively and throws {@link ResourceInUseException} with a specific
     * message instead of reaching this). Without this handler, Spring's
     * default error handling lets a raw {@code DataIntegrityViolationException}
     * -- full SQL statement, constraint name, table name and all -- reach
     * the response body, and every admin page just renders {@code
     * body.message} verbatim in a toast. The real exception is still logged
     * here (with its SQL cause) so the underlying constraint is diagnosable
     * server-side; the admin only ever sees the generic message below.
     */
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiError> handleDataIntegrityViolation(DataIntegrityViolationException ex) {
        log.warn("Blocked by a database constraint: {}", ex.getMessage(), ex);
        return build(HttpStatus.CONFLICT,
                "This can't be deleted or changed because other records still depend on it.");
    }

    @ExceptionHandler(InvalidCredentialsException.class)
    public ResponseEntity<ApiError> handleInvalidCredentials(InvalidCredentialsException ex) {
        return build(HttpStatus.UNAUTHORIZED, ex.getMessage());
    }

    @ExceptionHandler(AccountBannedException.class)
    public ResponseEntity<ApiError> handleAccountBanned(AccountBannedException ex) {
        return build(HttpStatus.FORBIDDEN, ex.getMessage());
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ApiError> handleMaxUploadSize(MaxUploadSizeExceededException ex) {
        return build(HttpStatus.BAD_REQUEST, "Uploaded file is too large.");
    }

    @ExceptionHandler(UncheckedIOException.class)
    public ResponseEntity<ApiError> handleUncheckedIO(UncheckedIOException ex) {
        return build(HttpStatus.INTERNAL_SERVER_ERROR, ex.getMessage());
    }

    private ResponseEntity<ApiError> build(HttpStatus status, String message) {
        return ResponseEntity.status(status)
                .body(new ApiError(LocalDateTime.now(), status.value(), status.getReasonPhrase(), message));
    }
}
