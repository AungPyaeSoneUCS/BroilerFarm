/**
 * Ported from templates/site/breeds.html — exact legacy markup and script order.
 */
import type { Metadata } from "next";
import { SiteSidebar, SitePageHeader, SiteGuideScripts } from "@/components/SiteChrome";

export const metadata: Metadata = {
  title: "ကြက်မျိုးစိတ်များ | Broiler Farming System",
};

export default function Page() {
  return (
    <>
      <div className="site-shell">
        <SiteSidebar active="breeds" />
        <div className="site-main">
          <SitePageHeader titleMy="ကြက်မျိုးစိတ်များ" subMy="" />
          <main className="site-container site-content">
            <div className="toolbar">
              <div className="filter-tabs" id="breedFamilyTabs"></div>
              <span className="results-count" id="breedResultsCount"></span>
            </div>
            <section className="breed-grid" id="breedGrid">
              <p className="text-center" style={{ gridColumn: "1/-1", padding: "30px", color: "var(--muted)" }}>
                တင်နေသည်...
              </p>
            </section>
          </main>
        </div>
      </div>

      <div className="modal fade" id="breedDetailsModal" tabIndex={-1} aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered modal-lg">
          <div className="modal-content modal-accent-gold">
            <div className="modal-body p-4">
              <div className="d-flex align-items-center gap-3 mb-3">
                <img
                  id="breedDetailsImage"
                  src=""
                  alt=""
                  style={{ width: "64px", height: "64px", objectFit: "cover", borderRadius: "10px", display: "none" }}
                />
                <div>
                  <h3 className="h5 mb-1" id="breedDetailsName"></h3>
                  <p className="mb-0" style={{ fontSize: "12.5px", color: "var(--muted)" }} id="breedDetailsMeta"></p>
                </div>
              </div>
              <div style={{ whiteSpace: "pre-wrap", fontSize: "13.5px", lineHeight: "1.6" }} id="breedDetailsDescription"></div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-ghost" data-bs-dismiss="modal">
                <span>ပိတ်မည်</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <SiteGuideScripts extra={["/shared/assets/js/breed-guide.js"]} />
    </>
  );
}
