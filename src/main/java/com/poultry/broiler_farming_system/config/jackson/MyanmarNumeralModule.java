package com.poultry.broiler_farming_system.config.jackson;

import com.poultry.broiler_farming_system.util.MyanmarNumberUtils;
import tools.jackson.core.JsonParser;
import tools.jackson.databind.DeserializationContext;
import tools.jackson.databind.ValueDeserializer;
import tools.jackson.databind.module.SimpleModule;

import java.math.BigDecimal;
import java.math.BigInteger;
import java.util.function.Function;

/**
 * Makes every numeric field in every request body accept Myanmar digits.
 *
 * This is the JSON half of the app's inbound numeral handling; the form/query
 * half is {@link com.poultry.broiler_farming_system.config.MyanmarNumberConverterFactory}.
 * Together they mean a Myanmar-digit value can arrive from any client -- a
 * fetch() body, a multipart form, a query string -- and still land in the
 * database as a plain number. No DTO or entity changes: the fields stay
 * Integer/BigDecimal, and normalization happens as the token is read.
 *
 * IMPORTANT -- this is a JACKSON 3 module ({@code tools.jackson.*}), not
 * Jackson 2 ({@code com.fasterxml.jackson.*}). Spring Boot 4 / Framework 7
 * bind {@code @RequestBody} through JacksonJsonHttpMessageConverter, which is
 * Jackson 3. Both Jackson generations are on this project's classpath (jjwt
 * and the AI client still pull in Jackson 2), so a Jackson 2 module compiles
 * and registers perfectly happily while having no effect whatsoever on
 * controller payloads -- the exact failure that left Myanmar digits returning
 * 400s from the daily-log form. If a numeral ever stops being accepted, check
 * this import list first.
 *
 * Registration goes through AppConfig#myanmarNumeralJsonMapperCustomizer,
 * which hangs the module off Boot's own JsonMapper.Builder so everything Boot
 * normally configures (java.time handling, ISO-8601 dates, lenient unknown
 * properties) is kept.
 *
 * Deliberately NOT registered for String: normalizing every incoming string
 * would rewrite Myanmar digits inside ordinary prose -- a farmer's note
 * reading "ကြက် ၅၀ ကောင်" would be stored as "ကြက် 50 ကောင်", corrupting text
 * the user typed. String fields that really do hold digits (phone numbers, NRC
 * numbers) should opt in per-field with
 * {@code @JsonDeserialize(using = MyanmarDigitStringDeserializer.class)}.
 */
public class MyanmarNumeralModule extends SimpleModule {

    public MyanmarNumeralModule() {
        super("myanmar-numerals");

        register(Integer.class, Integer.TYPE, Integer::valueOf);
        register(Long.class, Long.TYPE, Long::valueOf);
        register(Short.class, Short.TYPE, Short::valueOf);
        register(Byte.class, Byte.TYPE, Byte::valueOf);
        register(Double.class, Double.TYPE, Double::valueOf);
        register(Float.class, Float.TYPE, Float::valueOf);
        register(BigDecimal.class, null, BigDecimal::new);
        register(BigInteger.class, null, BigInteger::new);
    }

    // Registers one deserializer under both the boxed and primitive types --
    // Jackson keys these separately, so a DTO with an `int` field would miss
    // out if only Integer.class were registered.
    private <T> void register(Class<T> boxed, Class<?> primitive, Function<String, T> parse) {
        MyanmarNumberDeserializer<T> deserializer = new MyanmarNumberDeserializer<>(boxed, parse);
        addDeserializer(boxed, deserializer);
        if (primitive != null) {
            @SuppressWarnings("unchecked") // primitive and boxed erase to the same T here
            Class<T> primitiveAsT = (Class<T>) primitive;
            addDeserializer(primitiveAsT, deserializer);
        }
    }

    /**
     * Reads the token as text, normalizes Myanmar digits out of it, then
     * parses. Reading as text first is what lets one implementation cover both
     * {@code {"count": "၅၀"}} (a JSON string, which is what a form-driven
     * client sends) and {@code {"count": 50}} (a real JSON number) -- for a
     * numeric token getValueAsString() hands back the literal, so the
     * normalization is a no-op and parsing proceeds as normal.
     */
    static final class MyanmarNumberDeserializer<T> extends ValueDeserializer<T> {

        private final Class<T> targetType;
        private final Function<String, T> parse;

        MyanmarNumberDeserializer(Class<T> targetType, Function<String, T> parse) {
            this.targetType = targetType;
            this.parse = parse;
        }

        @Override
        public T deserialize(JsonParser parser, DeserializationContext context) {
            String raw = parser.getValueAsString();
            String normalized = MyanmarNumberUtils.normalizeNumericInput(raw);
            if (normalized == null) {
                return null; // null / "" / "   " -- treated as absent
            }
            try {
                return parse.apply(normalized);
            } catch (NumberFormatException e) {
                // Surfaces as the app's standard 400 rather than a 500, and
                // echoes what the user actually typed (not the normalized
                // form) so the message matches what they see on screen.
                @SuppressWarnings("unchecked")
                T handled = (T) context.handleWeirdStringValue(
                        targetType, raw,
                        "ဂဏန်းအမှန် ဖြည့်သွင်းပါ (not a valid number, even after Myanmar-digit normalization)");
                return handled;
            }
        }
    }
}
