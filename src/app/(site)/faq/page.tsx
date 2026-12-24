/**
 * Ported from templates/site/faq.html — exact legacy markup and script order.
 */
import type { Metadata } from "next";
import { SiteSidebar, SitePageHeader, SiteGuideScripts } from "@/components/SiteChrome";

export const metadata: Metadata = {
  title: "မေးလေ့ရှိသောမေးခွန်းများ | Broiler Farming System",
};

export default function Page() {
  return (
    <>
      <div className="site-shell">
        <SiteSidebar active="faq" />
        <div className="site-main">
          <SitePageHeader titleMy="မေးလေ့ရှိသောမေးခွန်းများ" subMy="" />
          <main className="site-container site-content">
            <div className="accordion site-faq" id="faqAccordion">
              <p className="text-center" style={{ padding: "30px", color: "var(--muted)" }}>
                တင်နေသည်...
              </p>
            </div>
          </main>
        </div>
      </div>
      <SiteGuideScripts extra={["/shared/assets/js/faq-guide.js"]} />
    </>
  );
}
