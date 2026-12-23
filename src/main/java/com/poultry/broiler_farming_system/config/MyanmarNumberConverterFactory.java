package com.poultry.broiler_farming_system.config;

import com.poultry.broiler_farming_system.util.MyanmarNumberUtils;
import org.springframework.core.convert.converter.Converter;
import org.springframework.core.convert.converter.ConverterFactory;
import org.springframework.lang.Nullable;
import org.springframework.util.NumberUtils;

/**
 * Makes Spring MVC's data binder accept Myanmar digits wherever it converts a
 * String into a number -- {@code @RequestParam int page},
 * {@code @PathVariable Long id}, and every numeric field of an
 * {@code @ModelAttribute} DTO (this project has multipart form endpoints bound
 * that way in KnowledgePostController).
 *
 * This is the form/query counterpart to
 * {@link com.poultry.broiler_farming_system.config.jackson.MyanmarNumeralModule},
 * which covers JSON request bodies. Registered from
 * WebConfig#addFormatters.
 *
 * It replaces Spring's built-in StringToNumberConverterFactory for the
 * (String -> Number) pair rather than sitting alongside it: ConvertersForPair
 * prepends, so the last registration for a pair wins, and addFormatters runs
 * after the defaults are in place. Behaviour for plain ASCII input is
 * unchanged because parsing is still delegated to Spring's own NumberUtils --
 * the only difference is the normalization step in front of it.
 */
public class MyanmarNumberConverterFactory implements ConverterFactory<String, Number> {

    @Override
    public <T extends Number> Converter<String, T> getConverter(Class<T> targetType) {
        return new MyanmarNumberConverter<>(targetType);
    }

    private static final class MyanmarNumberConverter<T extends Number> implements Converter<String, T> {

        private final Class<T> targetType;

        private MyanmarNumberConverter(Class<T> targetType) {
            this.targetType = targetType;
        }

        @Override
        @Nullable
        public T convert(String source) {
            String normalized = MyanmarNumberUtils.normalizeNumericInput(source);
            if (normalized == null) {
                // Matches Spring's own behaviour for a blank field: bind null
                // rather than throwing, so an untouched optional input on a
                // form doesn't fail the whole request.
                return null;
            }
            return NumberUtils.parseNumber(normalized, targetType);
        }
    }
}
