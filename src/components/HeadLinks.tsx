/**
 * Exact stylesheet / font / CDN link sets from the original design's
 * head.jspf and templates/site/fragments/layout.html fragments.
 * Load order is preserved deliberately: tokens.css and ui-slice1.css win
 * over admin-theme.css, and buttons.css wins over login.css.
 */
export type HeadArea = "home" | "site" | "auth" | "farmer" | "guest" | "admin";

const FONT_URL =
  "https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=Inter:wght@400;500;600;700;800&family=Noto+Sans+Myanmar:wght@400;500;600;700&display=swap";
const FONT_URL_ADMIN =
  "https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=Inter:wght@400;500;600;700;800&family=Noto+Sans+Myanmar:wght@400;500;600;700&family=Noto+Serif+Myanmar:wght@400;600;700&display=swap";
const BOOTSTRAP_CSS = "https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css";
const BOOTSTRAP_ICONS = "https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css";

const STYLES: Record<HeadArea, string[]> = {
  home: [
    "/shared/assets/css/tokens.css",
    "/public_assets/css/home.css",
    BOOTSTRAP_ICONS,
  ],
  site: [
    BOOTSTRAP_CSS,
    BOOTSTRAP_ICONS,
    "/admin/assets/css/admin-theme.css",
    "/shared/assets/css/theme-warm-palette.css",
    "/shared/assets/css/tokens.css",
    "/shared/assets/css/ui-slice1.css",
    "/public_assets/css/home.css",
    "/public_assets/css/site.css",
    "/public_assets/css/buttons.css",
  ],
  auth: [
    BOOTSTRAP_CSS,
    BOOTSTRAP_ICONS,
    "/admin/assets/css/admin-theme.css",
    "/shared/assets/css/theme-warm-palette.css",
    "/admin/assets/css/login.css",
    "/public_assets/css/style.css",
    "/public_assets/css/auth-extra.css",
    "/public_assets/css/buttons.css",
    "/shared/assets/css/tokens.css",
    "/shared/assets/css/ui-slice1.css",
  ],
  farmer: [
    BOOTSTRAP_CSS,
    BOOTSTRAP_ICONS,
    "/admin/assets/css/admin-theme.css",
    "/shared/assets/css/theme-warm-palette.css",
    "/shared/assets/css/dashboard-extra.css",
    "/shared/assets/css/tokens.css",
    "/shared/assets/css/ui-slice1.css",
  ],
  guest: [
    BOOTSTRAP_CSS,
    BOOTSTRAP_ICONS,
    "/admin/assets/css/admin-theme.css",
    "/shared/assets/css/theme-warm-palette.css",
    "/shared/assets/css/dashboard-extra.css",
    "/shared/assets/css/tokens.css",
    "/shared/assets/css/ui-slice1.css",
  ],
  admin: [
    BOOTSTRAP_CSS,
    BOOTSTRAP_ICONS,
    "/admin/assets/css/admin-theme.css",
    "/shared/assets/css/theme-warm-palette.css",
    "/shared/assets/css/dashboard-extra.css",
    "/shared/assets/css/tokens.css",
    "/shared/assets/css/ui-slice1.css",
    // Page-specific extras from admin/login.jsp and admin/feed-medicine-config.jsp
    "/admin/assets/css/login.css",
    "/admin/assets/css/medicine-config.css",
  ],
};

export default function HeadLinks({ area }: { area: HeadArea }) {
  return (
    <>
      <meta charSet="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link
        href={area === "admin" ? FONT_URL_ADMIN : FONT_URL}
        rel="stylesheet"
      />
      {STYLES[area].map((href) => (
        <link key={href} rel="stylesheet" href={href} />
      ))}
    </>
  );
}
