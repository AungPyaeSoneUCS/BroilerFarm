import type { Metadata } from "next";
import HeadLinks from "@/components/HeadLinks";
import LegacyScripts from "@/components/LegacyScripts";

export const metadata: Metadata = {
  title: "Poultry Farm | Broiler Farming System",
  description: "Broiler Farm Management and Commerce Platform",
};

export default function HomeLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="my" data-lang="my">
      <head>
        <HeadLinks area="home" />
      </head>
      <body className="home-page public-ui">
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
