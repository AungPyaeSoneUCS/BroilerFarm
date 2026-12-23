package com.poultry.broiler_farming_system.controller;

import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

import java.util.Set;
import java.util.stream.Collectors;

@Controller
public class PublicViewController {

    // The public landing page. Part of the Thymeleaf-rendered public site under
    // templates/site/; every other view in this controller is a JSP. The
    // "site/*" pattern must stay listed in spring.thymeleaf.view-names or the
    // JSP resolver claims these names instead and the requests 404.
    @GetMapping("/")
    public String home() {
        return "site/home"; // classpath:/templates/site/home.html
    }

    @GetMapping("/login")
    public String login() {
        return "public/login"; // WEB-INF/jsp/public/login.jsp
    }

    @GetMapping("/register")
    public String register() {
        return "public/register"; // WEB-INF/jsp/public/register.jsp
    }

    // ---------------------------------------------------------------------
    // The three reference guides: public to read, role-aware when signed in.
    //
    // Each guide exists once per role area (/admin/breeds, /farmer/breeds,
    // /guest/breeds ...) and SecurityConfig locks each area to that role, so no
    // single hardcoded href works for every visitor: /guest/breeds 403s for a
    // Farmer and vice versa. These stable public URLs resolve that at request
    // time:
    //
    //   anonymous  -> render the public page (templates/site/*.html)
    //   signed in  -> redirect into their own area, so they keep the sidebar,
    //                 topbar and notification badges they expect
    //
    // Reading is free; nothing here is user-owned. The actions that need an
    // account -- buying, selling, managing farms and batches, cost estimation
    // -- live under /guest/**, /farmer/** and their /api/v1/** endpoints, and
    // are untouched by this: they still require the right role. The only thing
    // opened up is GET on the read-only catalogue endpoints these pages call
    // (see the GET permitAll block in SecurityConfig).
    // ---------------------------------------------------------------------

    @GetMapping("/breeds")
    public String breeds() {
        return dispatchByRole("breeds", "site/breeds");
    }

    @GetMapping("/articles")
    public String articles() {
        return dispatchByRole("articles", "site/articles");
    }

    // Both spellings are mapped: "/faq" is what the site links to, and "/faqs"
    // matches the per-area page names (/guest/faqs, /farmer/faqs ...) so either
    // URL a developer guesses lands in the right place.
    @GetMapping({"/faq", "/faqs"})
    public String faqs() {
        return dispatchByRole("faqs", "site/faq");
    }

    /**
     * စနစ်အသုံးပြုမှုလမ်းညွှန်ချက်များ -- the static usage notes linked from the
     * landing page's fourth feature button and from the public sidebar.
     *
     * <p>Deliberately does NOT go through {@link #dispatchByRole}, unlike the
     * three guides above. That helper redirects a signed-in caller to
     * {@code /<area>/<page>}, and there is no {@code /farmer/guide},
     * {@code /guest/guide} or {@code /admin/guide} -- only
     * {@code templates/site/guide.html}. Routing an authenticated farmer
     * through it would send them to a URL that does not exist, turning a
     * working public link into a 404 the moment they log in.
     *
     * <p>So everyone gets the same page. That is correct for this content: it
     * is static prose about what the system does and the licence requirement,
     * with no per-role variation and no data behind it. If a role-specific
     * guide is ever written, add the JSPs first and only then switch this to
     * dispatchByRole.
     *
     * <p>NOTE: this mapping is only half the fix. {@code /guide} must ALSO be
     * listed in SecurityConfig's permitAll block, or an anonymous visitor is
     * bounced to /login by PageAuthenticationEntryPoint before this method is
     * ever reached -- which is precisely the bug this method was added for.
     */
    @GetMapping("/guide")
    public String guide() {
        return "site/guide"; // classpath:/templates/site/guide.html
    }

    /**
     * Sends a signed-in caller to their own area's copy of {@code page}, and
     * everyone else to {@code publicView}.
     *
     * UserPrincipal grants TWO authorities per user -- ROLE_&lt;role&gt; and
     * ROLE_&lt;accountType&gt; -- so one user routinely holds both an
     * area-granting role and another one. The bootstrap admin is exactly this
     * case: role ADMIN with accountType FARMER, i.e. ROLE_ADMIN *and*
     * ROLE_FARMER. The checks below are therefore ordered by precedence and read
     * from a set, rather than returning on the first authority the iterator
     * happens to yield -- that would leave the admin's destination depending on
     * UserPrincipal's list order, and silently send them into /farmer/** if that
     * order ever changed.
     *
     * @param page       area-relative page name ("breeds", "articles", "faqs")
     * @param publicView Thymeleaf view for visitors with no session
     */
    private String dispatchByRole(String page, String publicView) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();

        // AnonymousAuthenticationToken.isAuthenticated() returns true, so the
        // instanceof check is what actually catches "not signed in" here --
        // testing isAuthenticated() alone would treat every anonymous visitor as
        // logged in and fall through to the redirects below.
        if (auth == null
                || !auth.isAuthenticated()
                || auth instanceof AnonymousAuthenticationToken) {
            return publicView;
        }

        Set<String> roles = auth.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .collect(Collectors.toSet());

        if (roles.contains("ROLE_ADMIN")) {
            return "redirect:/admin/" + page;
        }
        if (roles.contains("ROLE_FARMER")) {
            return "redirect:/farmer/" + page;
        }
        if (roles.contains("ROLE_GUEST")) {
            return "redirect:/guest/" + page;
        }

        // Authenticated but with no area-granting role (shouldn't happen with
        // the current User model). The public page is the safe landing spot --
        // it renders for anyone, so they see the content instead of a 403.
        return publicView;
    }
}
