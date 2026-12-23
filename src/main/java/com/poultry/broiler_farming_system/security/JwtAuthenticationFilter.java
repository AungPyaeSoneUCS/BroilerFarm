package com.poultry.broiler_farming_system.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final String HEADER_NAME = "Authorization";
    private static final String BEARER_PREFIX = "Bearer ";

    private final JwtService jwtService;
    private final UserDetailsService userDetailsService;

    @Override
    protected void doFilterInternal(
            HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {

        String token = extractToken(request);
        if (token == null) {
            filterChain.doFilter(request, response);
            return;
        }

        // NOTE THE MISSING CONDITION. This used to read:
        //
        //     if (jwtService.isValid(token)
        //             && SecurityContextHolder.getContext().getAuthentication() == null) {
        //
        // and that second clause silently disabled the DB re-resolve below.
        //
        // SecurityConfig uses SessionCreationPolicy.IF_REQUIRED, so Spring
        // Security persists the SecurityContext in the HTTP session and
        // restores it on every later request from that browser -- BEFORE this
        // filter runs. getAuthentication() was therefore almost never null, so
        // this filter skipped straight past, and the request was authorized
        // using the authorities captured when the session was first created.
        //
        // The practical effect: a farmer whose session began while they were
        // still FREE kept ROLE_FREE for the life of that session. Admin
        // approval promoted them to PAID in the database -- so /api/v1/users/me
        // and their profile page correctly showed "ငွေပေးဝယ်ယူသူ" -- while
        // POST /api/v1/batches/*/start still failed hasAnyRole("PAID","ADMIN")
        // with a bare 403. Restarting the app destroyed every HTTP session and
        // forced a fresh resolve, which is why the fault appeared to follow
        // whatever code change happened to trigger the restart.
        //
        // It also broke the guarantee this class was written for: a banned
        // user's cached context survived just as happily, so isEnabled() was
        // never consulted again until their session ended.
        //
        // A token is now authoritative on every request it appears on.
        if (jwtService.isValid(token)) {
            String username = jwtService.extractUsername(token);
            // Re-resolved from the DB on every request (not just decoded from
            // the token) so a role change or a ban takes effect immediately
            // instead of waiting out the token's expiry OR the HTTP session.
            UserDetails userDetails = userDetailsService.loadUserByUsername(username);
            if (userDetails.isEnabled()) {
                var authToken = new UsernamePasswordAuthenticationToken(
                        userDetails, null, userDetails.getAuthorities());
                authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                SecurityContextHolder.getContext().setAuthentication(authToken);
            } else {
                // Banned since the session was created. Without this the stale
                // session context would keep them authenticated.
                SecurityContextHolder.clearContext();
            }
        } else {
            // Expired or tampered token presented alongside a still-live HTTP
            // session: the session must not be allowed to vouch for it.
            SecurityContextHolder.clearContext();
        }

        filterChain.doFilter(request, response);
    }

    private String extractToken(HttpServletRequest request) {
        String header = request.getHeader(HEADER_NAME);
        if (StringUtils.hasText(header) && header.startsWith(BEARER_PREFIX)) {
            return header.substring(BEARER_PREFIX.length());
        }

        // Page routes (JSP shells) are loaded by the browser's normal
        // navigation, not a fetch() call, so they can't attach an
        // Authorization header -- they authenticate via the role-specific
        // cookie set on login/register instead (admin_auth_token /
        // farmer_auth_token / guest_auth_token). Never honored for /api/**
        // so a forged cross-site request riding on a cookie alone still
        // can't reach the JSON API; every state-changing call must keep
        // presenting the header explicitly.
        if (request.getRequestURI().startsWith("/api") || request.getCookies() == null) {
            return null;
        }
        // The URL prefix pins which cookie is authoritative for this
        // request, so a Farmer's cookie can never be read while serving
        // /guest/** (and vice versa) even if both happen to be present in
        // the same browser at once.
        String cookieName = resolveCookieNameForPath(request.getRequestURI());
        if (cookieName == null) {
            return null;
        }
        for (Cookie cookie : request.getCookies()) {
            if (cookieName.equals(cookie.getName()) && StringUtils.hasText(cookie.getValue())) {
                return cookie.getValue();
            }
        }
        return null;
    }

    private String resolveCookieNameForPath(String uri) {
        if (uri.startsWith("/admin")) {
            return JwtService.ADMIN_COOKIE_NAME;
        }
        if (uri.startsWith("/farmer")) {
            return JwtService.FARMER_COOKIE_NAME;
        }
        if (uri.startsWith("/guest")) {
            return JwtService.GUEST_COOKIE_NAME;
        }
        return null;
    }
}
