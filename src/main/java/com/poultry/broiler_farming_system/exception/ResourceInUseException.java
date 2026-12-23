package com.poultry.broiler_farming_system.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

/**
 * Thrown when an admin tries to delete a config row that a real, already-
 * created record still references (e.g. an {@code EstimationMedicineConfig}
 * with locked-in {@code EstimationBatchMedicinePrice} rows against it). The
 * fix is never to cascade the delete -- those rows are a farmer's frozen
 * batch cost history, not disposable UI state -- so the service layer must
 * check for this case itself and throw here with a message that says what to
 * do instead (edit the config, or delete it once nothing points at it),
 * rather than let the FK constraint reject it with a raw SQL error.
 */
@ResponseStatus(HttpStatus.CONFLICT)
public class ResourceInUseException extends RuntimeException {

    public ResourceInUseException(String message) {
        super(message);
    }
}
