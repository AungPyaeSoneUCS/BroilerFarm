package com.poultry.broiler_farming_system.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.poultry.broiler_farming_system.config.jackson.MyanmarNumeralModule;
import org.springframework.boot.jackson.autoconfigure.JsonMapperBuilderCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class AppConfig {

    /**
     * Teaches the JsonMapper behind every {@code @RequestBody} to accept
     * Myanmar digits in numeric fields ("၅၀" -> 50), so only plain numbers
     * ever reach MySQL. See MyanmarNumeralModule.
     *
     * A customizer, not a {@code @Bean JsonMapper} of our own: supplying the
     * mapper outright makes JacksonAutoConfiguration back off and takes Boot's
     * defaults with it -- java.time support (without which every DTO carrying
     * a LocalDate, DailyLogResponse.logDate among them, fails to serialize at
     * all), ISO-8601 date rendering, and lenient handling of unknown
     * properties. Customizing the builder keeps all of that and adds the
     * numeral module on top.
     */
    @Bean
    public JsonMapperBuilderCustomizer myanmarNumeralJsonMapperCustomizer() {
        return builder -> builder.addModule(new MyanmarNumeralModule());
    }

    /**
     * Jackson 2, for the service that talks to a third-party HTTP API
     * (VonageSmsService) and was written against {@code com.fasterxml.jackson}.
     * Boot 4 no longer auto-configures a Jackson 2 ObjectMapper, so without
     * this bean that service has nothing to inject.
     *
     * Nothing user-facing goes through it -- it only reads Vonage's response --
     * which is why it does NOT carry MyanmarNumeralModule. Farmer input is
     * bound by the Jackson 3 mapper above.
     */
    @Bean
    public ObjectMapper objectMapper() {
        return new ObjectMapper();
    }
}
