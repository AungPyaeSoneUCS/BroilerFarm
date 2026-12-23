package com.poultry.broiler_farming_system.config.jackson;

import com.poultry.broiler_farming_system.util.MyanmarNumberUtils;
import tools.jackson.core.JsonParser;
import tools.jackson.databind.DeserializationContext;
import tools.jackson.databind.ValueDeserializer;

/**
 * Opt-in, per-field: normalizes Myanmar digits inside a String field.
 *
 * MyanmarNumeralModule deliberately does not do this globally, because most
 * String fields in this app hold Myanmar prose and rewriting digits inside
 * them would corrupt what the user wrote. But a few String fields are numbers
 * that merely happen to be typed as String -- phone numbers, NRC numbers,
 * account numbers -- and those DO want normalizing, or a phone number typed
 * with Myanmar digits would fail PhoneNumbers validation and be unsearchable
 * alongside the ASCII ones already in the table.
 *
 * Jackson 3, like MyanmarNumeralModule -- see the note in that class about why
 * a {@code com.fasterxml} deserializer would be silently ignored here.
 *
 * Usage:
 * <pre>
 *   &#64;JsonDeserialize(using = MyanmarDigitStringDeserializer.class)
 *   private String phoneNumber;
 * </pre>
 *
 * Unlike the numeric deserializers this preserves the string exactly as typed
 * apart from the digits themselves -- no trimming, no comma stripping -- since
 * the surrounding punctuation of a phone number is meaningful.
 */
public class MyanmarDigitStringDeserializer extends ValueDeserializer<String> {

    @Override
    public String deserialize(JsonParser parser, DeserializationContext context) {
        return MyanmarNumberUtils.toLatinDigits(parser.getValueAsString());
    }
}
