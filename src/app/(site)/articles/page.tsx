/**
 * Ported from templates/site/articles.html — exact legacy markup and script order.
 */
import type { Metadata } from "next";
import { SiteSidebar, SitePageHeader, SiteGuideScripts } from "@/components/SiteChrome";

export const metadata: Metadata = {
  title: "ဗဟုသုတဆောင်းပါးများ | Broiler Farming System",
};

export default function Page() {
  return (
    <>
      <div className="site-shell">
        <SiteSidebar active="articles" />
        <div className="site-main">
          <SitePageHeader titleMy="ဗဟုသုတဆောင်းပါးများ" subMy="" />
          <main className="site-container site-content">
            <div className="toolbar">
              <div className="filter-tabs" id="articleCategoryTabs"></div>
              <span className="results-count" id="articleResultsCount"></span>
            </div>
            <section className="article-grid" id="articleGrid">
              <p className="text-center" style={{ gridColumn: "1/-1", padding: "30px", color: "var(--muted)" }}>
                တင်နေသည်...
              </p>
            </section>
          </main>
        </div>
      </div>

      <div className="modal fade" id="articleViewModal" tabIndex={-1} aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered modal-lg">
          <div className="modal-content modal-accent-gold">
            <div className="modal-body p-4">
              <img
                id="articleViewImage"
                src=""
                alt=""
                style={{ display: "none", width: "100%", maxHeight: "220px", objectFit: "cover", borderRadius: "10px", marginBottom: "14px" }}
              />
              <h3 className="h5 mb-1" id="articleViewTitle"></h3>
              <p className="mb-3" style={{ fontSize: "12.5px", color: "var(--muted)" }} id="articleViewMeta"></p>
              <p style={{ whiteSpace: "pre-line", color: "#3d473f" }} id="articleViewContent"></p>
            </div>
            <div className="modal-footer">
              <a
                id="articleViewDocumentLink"
                href="#"
                target="_blank"
                rel="noopener"
                className="btn btn-outline me-auto"
                style={{ display: "none" }}
              >
                <i className="bi bi-file-earmark-pdf-fill"></i>
                <span>PDF ဒေါင်းလုဒ်</span>
              </a>
              <button type="button" className="btn btn-ghost" data-bs-dismiss="modal">
                <span>ပိတ်မည်</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <SiteGuideScripts extra={["/shared/assets/js/article-guide.js"]} />
    </>
  );
}
