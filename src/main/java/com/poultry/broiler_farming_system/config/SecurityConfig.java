package com.poultry.broiler_farming_system.config;

import com.poultry.broiler_farming_system.security.JwtAuthenticationFilter;
import com.poultry.broiler_farming_system.security.PageAccessDeniedHandler;
import com.poultry.broiler_farming_system.security.PageAuthenticationEntryPoint;
import com.poultry.broiler_farming_system.security.RestAccessDeniedHandler;
import com.poultry.broiler_farming_system.security.RestAuthenticationEntryPoint;
import jakarta.servlet.DispatcherType;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final RestAuthenticationEntryPoint restAuthenticationEntryPoint;
    private final RestAccessDeniedHandler restAccessDeniedHandler;
    private final PageAuthenticationEntryPoint pageAuthenticationEntryPoint;
    private final PageAccessDeniedHandler pageAccessDeniedHandler;
    private final UserDetailsService userDetailsService;

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    @Bean
    public DaoAuthenticationProvider authenticationProvider(PasswordEncoder passwordEncoder) {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider(userDetailsService);
        provider.setPasswordEncoder(passwordEncoder);
        return provider;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable)
                .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED))
                .exceptionHandling(eh -> eh
                        // AntPathRequestMatcher အစား request URI ကို တိုက်ရိုက်စစ်ဆေးပြီး Error ကို ကျော်လွှားခြင်း
                        // /api/** gets the JSON 401/403 body; every other path (the
                        // server-rendered /admin/**, /farmer/** and /guest/** JSP
                        // shells) gets bounced to the matching login page instead.
                        .defaultAuthenticationEntryPointFor(restAuthenticationEntryPoint,
                                request -> request.getRequestURI().startsWith("/api"))
                        .defaultAuthenticationEntryPointFor(pageAuthenticationEntryPoint,
                                request -> !request.getRequestURI().startsWith("/api"))
                        .defaultAccessDeniedHandlerFor(restAccessDeniedHandler,
                                request -> request.getRequestURI().startsWith("/api"))
                        .defaultAccessDeniedHandlerFor(pageAccessDeniedHandler,
                                request -> !request.getRequestURI().startsWith("/api")))
                .authorizeHttpRequests(auth -> auth
                        // ERROR belongs here alongside FORWARD/INCLUDE. Without it,
                        // Boot's error dispatch (which is DispatcherType.ERROR, NOT
                        // FORWARD) fell through to anyRequest().authenticated(), so
                        // any 404 hit by an unauthenticated request was turned into a
                        // 302 to /login. That broke every profile photo whose file is
                        // missing or stale: the browser asked for the image, followed
                        // the redirect, and got a 200 text/html login page as the
                        // image payload -- which renders as the broken-image icon
                        // rather than as a missing image the frontend could detect.
                        // With ERROR permitted the same request returns a plain 404
                        // and the avatar onerror fallback can do its job.
                        .dispatcherTypeMatchers(DispatcherType.FORWARD, DispatcherType.INCLUDE,
                                DispatcherType.ERROR).permitAll()
                        // The public site: landing page plus the four reference
                        // pages. An unauthenticated visitor browses these
                        // freely -- PublicViewController renders a public
                        // version for them, and redirects signed-in users into
                        // their own role area instead so they keep their
                        // sidebar and nav.
                        //
                        // "/guide" (စနစ်အသုံးပြုမှုလမ်းညွှန်ချက်များ) was missing
                        // from this list while templates/site/guide.html, the
                        // public sidebar link and the landing page's fourth
                        // feature button all already pointed at it. An anonymous
                        // GET /guide therefore fell through to
                        // anyRequest().authenticated() and PageAuthenticationEntryPoint
                        // redirected it to /login -- a public information page
                        // that demanded an account to read. Unlike the other
                        // three it has no per-role JSP, so PublicViewController
                        // renders it directly rather than dispatching by role;
                        // see the javadoc on PublicViewController#guide.
                        .requestMatchers("/", "/breeds", "/articles", "/guide", "/faq", "/faqs",
                                "/admin/login", "/login", "/register", "/public_assets/**", "/farmer/assets/**", "/guest/assets/**", "/shared/assets/**", "/css/**", "/js/**", "/images/**", "/uploads/**", "/WEB-INF/jsp/**").permitAll()
                        .requestMatchers("/api/v1/auth/**").permitAll()
                        //
                        // Public READ access to the reference data behind those
                        // three pages. Without this the pages themselves would
                        // load but stay empty: they are rendered client-side by
                        // shared/assets/js/{breed,article,faq}-guide.js, which
                        // GET these endpoints, and an anonymous GET would have
                        // fallen through to anyRequest().authenticated() and
                        // returned 401.
                        //
                        // /guide needs nothing here: templates/site/guide.html
                        // is static prose with no fetch behind it.
                        //
                        // Scoped to GET on purpose. The POST/PUT/DELETE rules
                        // further down still demand ROLE_ADMIN, and because
                        // these matchers name a method they cannot widen those
                        // -- an anonymous POST /api/v1/breeds does not match
                        // here and still hits the admin rule. This is read-only
                        // catalogue content (breed descriptions, articles,
                        // FAQs) that the app already showed to every signed-in
                        // user regardless of role; nothing user-owned or
                        // personal is exposed.
                        .requestMatchers(HttpMethod.GET,
                                "/api/v1/breeds", "/api/v1/breeds/*",
                                "/api/v1/breed-families", "/api/v1/breed-families/*",
                                "/api/v1/knowledge-posts", "/api/v1/knowledge-posts/*",
                                "/api/v1/article-categories", "/api/v1/article-categories/*",
                                "/api/v1/faqs", "/api/v1/faqs/*").permitAll()
                        // The STOMP handshake itself (GET /ws, or SockJS's info/xhr
                        // negotiation requests under /ws/**) is intentionally public --
                        // it carries no JWT the servlet filter chain could check (see
                        // StompAuthChannelInterceptor's Javadoc for why). Real
                        // authentication happens per STOMP session on the CONNECT
                        // frame instead, which this HTTP-level rule cannot see or
                        // enforce.
                        .requestMatchers("/ws/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/v1/payment-transactions/*/review").hasRole("ADMIN")
                        .requestMatchers("/api/v1/admin/**").hasRole("ADMIN")
                        .requestMatchers("/api/v1/reports/admin-audit").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/v1/breeds").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/v1/breeds/*").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/v1/breeds/*").hasRole("ADMIN")
                        // Breed families follow the breeds rule exactly: anyone
                        // at all may read them (they label the breed data the
                        // public guide shows), only an admin may change them.
                        .requestMatchers(HttpMethod.POST, "/api/v1/breed-families").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/v1/breed-families/*").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/v1/breed-families/*").hasRole("ADMIN")
                        // Article categories follow the breed-families rule exactly:
                        // anyone at all may read them (they drive the filter tabs on
                        // the article guide, public and signed-in alike), only an
                        // admin may change them.
                        .requestMatchers(HttpMethod.POST, "/api/v1/article-categories").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/v1/article-categories/*").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/v1/article-categories/*").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/v1/faqs").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/v1/faqs/*").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/v1/faqs/*").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/v1/knowledge-posts").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/v1/knowledge-posts/*").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/v1/knowledge-posts/*").hasRole("ADMIN")
                        //
                        // A မွေးမြူရေး လိုင်စင် is a farming licence: only an
                        // AccountType.FARMER can hold one, and only they need to read
                        // one. Previously unmatched, so it fell through to
                        // anyRequest().authenticated() and a GUEST (buyer) account
                        // could POST a licence for itself -- creating a record no
                        // farm could ever attach to and putting junk in the admin
                        // verification queue.
                        //
                        // Covers the whole subtree deliberately, methods included:
                        // create, the PENDING_VERIFICATION edit, the REJECTED
                        // resubmit, renewals and capacity changes are all
                        // farmer-only, and the GETs are scoped per-caller inside
                        // LicenseServiceImpl.loadOwned rather than here. ADMIN is
                        // included so an admin can still exercise these endpoints
                        // directly; the wider admin review surface lives under
                        // /api/v1/admin/** and is already covered above.
                        .requestMatchers("/api/v1/licenses/**").hasAnyRole("FARMER", "ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/v1/batches/*/start", "/api/v1/batches/*/stop").hasAnyRole("PAID", "ADMIN")
                        .requestMatchers("/api/v1/daily-logs/**").hasAnyRole("PAID", "ADMIN")
                        .requestMatchers("/api/v1/inventory/**").hasAnyRole("PAID", "ADMIN")
                        .requestMatchers("/api/v1/medication-tasks/**").hasAnyRole("PAID", "ADMIN")
                        .requestMatchers("/api/v1/medicine-schedule/**").hasAnyRole("PAID", "ADMIN")
                        .requestMatchers("/api/v1/medicine-estimation/**").hasAnyRole("PAID", "ADMIN")
                        .requestMatchers("/api/v1/group-chats/**").hasAnyRole("PAID", "ADMIN")
                        // Buy requests are free for any authenticated account -- FREE
                        // or PAID, GUEST or FARMER -- so intentionally no role
                        // restriction here (falls through to anyRequest().authenticated()
                        // below); the previous hasAnyRole("FARMER","ADMIN") wrongly
                        // blocked GUEST accountType users, since ROLE_FARMER only comes
                        // from AccountType.FARMER, not from UserRole.
                        //
                        // Marketplace role split: Sellers are AccountType.FARMER
                        // (ROLE_FARMER), Buyers are AccountType.GUEST (ROLE_GUEST).
                        // Only Sellers create sell posts and make offers; only
                        // Buyers create buy (demand) posts and place orders. Read
                        // endpoints stay open to any authenticated account (they
                        // fall through to anyRequest().authenticated()). Accept/
                        // decline/withdraw on offers are ownership-checked in the
                        // service, so they aren't role-gated here.
                        .requestMatchers(HttpMethod.POST, "/api/v1/sales-posts").hasRole("FARMER")
                        .requestMatchers(HttpMethod.POST, "/api/v1/buy-requests").hasRole("GUEST")
                        .requestMatchers(HttpMethod.POST, "/api/v1/buy-requests/*/offers").hasRole("FARMER")
                        // Orders follow the same split: only Buyers place them.
                        // Accept/reject and the seller badge/mark-seen endpoints
                        // are ownership-checked in MarketplaceOrderServiceImpl
                        // (seller id always comes from the principal), so they
                        // fall through to anyRequest().authenticated() like the
                        // offer actions above.
                        .requestMatchers(HttpMethod.POST, "/api/v1/marketplace-orders", "/api/v1/marketplace-orders/from-offer").hasRole("GUEST")
                        //
                        // The JSP page shells: previously permitAll(), so anyone could
                        // load them even though the data APIs behind them were already
                        // protected. /admin/login stays public above; every other admin
                        // page now requires ROLE_ADMIN.
                        //
                        // Farmer and Guest used to share one "/dashboard/**" area,
                        // distinguished only by client-side JS reading the accountType
                        // field -- nothing server-side stopped a Guest token from
                        // rendering Farmer-only pages. Splitting the URL space by role
                        // here (backed by the ROLE_FARMER/ROLE_GUEST authorities
                        // UserPrincipal already grants) means the server refuses to
                        // serve the wrong area's pages even if client-side state is
                        // stale or tampered with.
                        .requestMatchers("/admin/**").hasRole("ADMIN")
                        .requestMatchers("/farmer/**").hasRole("FARMER")
                        .requestMatchers("/guest/**").hasRole("GUEST")
                        .anyRequest().authenticated()
                )
//                .formLogin(form -> form
//                        .loginPage("/admin/login")
//                        .permitAll()
//                )
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public org.springframework.security.config.annotation.web.configuration.WebSecurityCustomizer webSecurityCustomizer() {
        return (web) -> web.ignoring().requestMatchers(
                "/css/**",
                "/js/**",
                "/images/**",
                "/admin/assets/**",
                "/public_assets/**",
                "/farmer/assets/**",
                "/guest/assets/**",
                "/shared/assets/**",
                "/WEB-INF/jsp/**"
        );
    }
}
