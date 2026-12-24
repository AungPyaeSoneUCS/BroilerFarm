import type { Metadata } from "next";
import HeadLinks from "@/components/HeadLinks";
import LegacyScripts from "@/components/LegacyScripts";

export const metadata: Metadata = {
  title: "Poultry Farm | Broiler Farming System",
  description: "Broiler Farm Management and Commerce Platform",
};

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="my" data-lang="my">
      <head>
        <HeadLinks area="site" />
      </head>
      <body className="home-page site-page public-ui">
        {children}
        <LegacyScripts
          urls={[
            "/shared/assets/js/legacy-form-guard.js",
            "/shared/assets/js/burmese-numerals.js",
            "/shared/assets/js/myanmar-numeral-display.js",
          ]}
        />
      </body>
    </html>
  );
}
