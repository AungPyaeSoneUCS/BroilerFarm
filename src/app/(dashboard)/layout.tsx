import type { Metadata } from "next";
import HeadLinks from "@/components/HeadLinks";
import LegacyScripts from "@/components/LegacyScripts";

export const metadata: Metadata = {
  title: "Dashboard | Broiler Farming System",
  description: "ဘရိုဒါးကြက်မွေးမြူရေး စီမံခန့်ခွဲမှုနှင့် ဈေးကွက်",
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="my" data-lang="my">
      <head>
        <HeadLinks area="admin" />
      </head>
      <body>
        {children}
        <LegacyScripts urls={["/shared/assets/js/legacy-form-guard.js"]} />
      </body>
    </html>
  );
}
