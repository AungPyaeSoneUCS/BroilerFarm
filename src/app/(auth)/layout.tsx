import type { Metadata } from "next";
import HeadLinks from "@/components/HeadLinks";
import LegacyScripts from "@/components/LegacyScripts";

export const metadata: Metadata = {
  title: "Broiler Farming System",
  description: "ဘရိုဒါးကြက်မွေးမြူရေး စီမံခန့်ခွဲမှုနှင့် ဈေးကွက်",
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="my" data-lang="my">
      <head>
        <HeadLinks area="auth" />
      </head>
      <body className="public-ui">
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
