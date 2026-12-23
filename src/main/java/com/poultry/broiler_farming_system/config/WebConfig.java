package com.poultry.broiler_farming_system.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.MessageSource;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.support.ResourceBundleMessageSource;
import org.springframework.format.FormatterRegistry;
import org.springframework.web.servlet.LocaleResolver;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.i18n.FixedLocaleResolver;

import java.util.Locale;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Value("${app.upload.dir}")
    private String uploadDir;

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/uploads/**")
                .addResourceLocations("file:" + uploadDir + "/");
    }

    // Global inbound numeral handling for everything the data binder touches:
    // @RequestParam, @PathVariable, and the numeric fields of @ModelAttribute
    // DTOs (the multipart endpoints in KnowledgePostController). JSON
    // bodies are handled separately by
    // MyanmarNumeralModule, registered on the ObjectMapper in AppConfig.
    @Override
    public void addFormatters(FormatterRegistry registry) {
        registry.addConverterFactory(new MyanmarNumberConverterFactory());
    }

    // Bundle base name "messages" -> Spring loads messages_my.properties
    // because localeResolver below always resolves to Locale("my","MM").
    @Bean
    public MessageSource messageSource() {
        ResourceBundleMessageSource source = new ResourceBundleMessageSource();
        source.setBasenames("messages");
        source.setDefaultEncoding("UTF-8");
        source.setUseCodeAsDefaultMessage(true); // dev safety net: shows the key if a translation is missing
        return source;
    }

    // App is strict Myanmar-only -- no language switcher, so a fixed
    // locale (not session/cookie-based) is the correct choice here.
    @Bean
    public LocaleResolver localeResolver() {
        return new FixedLocaleResolver(new Locale("my", "MM"));
    }
}