/**
 * Ported from guest/learn.jsp — exact legacy markup, styles, and script order.
 */
import type { Metadata } from "next";
import LegacyScripts from "@/components/LegacyScripts";

export const metadata: Metadata = {
  title: "လေ့လာရန် | Broiler Farming System",
};

export default function Page() {
  return (
    <>
<div className="admin-shell">
  

<aside className="sidebar" id="dashboardSidebar">
  <div className="sidebar-brand">
    
    <div className="brand-icon">
      <img src="/uploads/logo/logo4.png" alt="BoilerFarm logo" />
    </div>
    <div>
      <div className="brand-name">BoilerFarm</div>
      <div className="brand-tag">ကြက်ဝယ်သူ</div>
    </div>
  </div>

  <nav className="sidebar-nav">
    <a className="nav-link " href="/guest">
      <i className="bi bi-speedometer2"></i>
      <span>ပင်မစာမျက်နှာ</span>
    </a>
    
    <a className="nav-link active" href="/guest/learn">
      <i className="bi bi-mortarboard-fill"></i>
      <span>လေ့လာရန်</span>
    </a>
    <a className="nav-link " href="/guest/marketplace">
      <i className="bi bi-shop"></i>
      <span>စျေးကွက်</span>
    </a>
    
    <a className="nav-link " href="/guest/order-history" style={{ position: "relative" }}>
      <i className="bi bi-receipt-cutoff"></i>
      <span>ပိုစ့်နှင့်အော်ဒါများ</span>
      
      <span id="orderHistoryNavBadge" title="ဖတ်ရှုရန် ကျန်ရှိသည်" style={{ display: "none", position: "absolute", top: "5px", right: "8px", background: "#f59e0b", color: "#fff", borderRadius: "50%", minWidth: "16px", height: "16px", padding: "0 4px", alignItems: "center", justifyContent: "center", fontSize: "9px", lineHeight: "1", boxShadow: "0 1px 3px rgba(0,0,0,0.3)" }}>
        <i className="bi bi-bell-fill"></i>
      </span>
    </a>
    <a className="nav-link " href="/guest/feedback">
      <i className="bi bi-chat-square-text-fill"></i>
      <span>အကြံပြုချက်</span>
    </a>
  </nav>

  <div className="sidebar-footer">
    <a className="nav-link " href="/guest/profile">
      <i className="bi bi-person-circle"></i>
      <span>ပရိုဖိုင်</span>
    </a>
    <a className="nav-link nav-link-logout" href="/login">
      <i className="bi bi-box-arrow-right"></i>
      <span>အကောင့်ထွက်ရန်</span>
    </a>
  </div>
</aside>


  <div className="main">
    

<header className="topbar">
  <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
    <button className="menu-toggle" aria-label="Toggle menu"><i className="bi bi-list"></i></button>
    
    <div className="topbar-title">
      <h1>လေ့လာရန်</h1>
    </div>
  </div>
  <div className="topbar-actions">
    <div className="admin-profile">
      <div className="avatar">?</div>
      <div>
        <div className="name">-</div>
        <div className="role">ကြက်ဝယ်သူ</div>
      </div>
    </div>
  </div>
</header>


    <main className="content">
      
      <div className="toolbar">
        <div className="filter-tabs" id="learnTabs">
          <button type="button" data-panel="breeds" className="active">
            <i className="bi bi-egg-fried"></i>
            <span>ကြက်မျိုးစိတ်များ</span>
          </button>
          <button type="button" data-panel="faqs">
            <i className="bi bi-question-circle-fill"></i>
            <span>မေးလေ့ရှိသောမေးခွန်းများ</span>
          </button>
          <button type="button" data-panel="articles">
            <i className="bi bi-journal-richtext"></i>
            <span>ဗဟုသုတဆောင်းပါးများ</span>
          </button>
        </div>
      </div>

      
      <section id="breedsPanel">
        <div className="toolbar">
          
          <div className="filter-tabs" id="breedFamilyTabs"></div>
          <span className="results-count" id="breedResultsCount"></span>
        </div>

        
        <section className="breed-grid" id="breedGrid" data-page-size="4" data-pager="#breedPagination">
          <p className="text-center" style={{ gridColumn: "1/-1", padding: "30px", color: "var(--muted)" }}>တင်နေသည်...</p>
        </section>

        
        <div id="breedPagination"></div>
      </section>

      
      <section id="faqsPanel" hidden>
        <div className="accordion" id="faqAccordion">
          <div className="card text-center" style={{ padding: "30px", color: "var(--muted)" }}>
            <span>တင်နေသည်...</span>
          </div>
        </div>
      </section>

      
      <section id="articlesPanel" hidden>
        <div className="toolbar">
          
          <div className="filter-tabs" id="articleCategoryTabs"></div>
          <span className="results-count" id="articleResultsCount"></span>
        </div>

        
        <section className="article-grid" id="articleGrid" data-page-size="4" data-pager="#articlePagination">
          <p className="text-center" style={{ gridColumn: "1/-1", padding: "30px", color: "var(--muted)" }}>တင်နေသည်...</p>
        </section>

        
        <div id="articlePagination"></div>
      </section>
    </main>
  </div>
</div>


<div className="modal fade" id="breedDetailsModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered modal-lg">
    <div className="modal-content modal-accent-gold">
      <div className="modal-body p-4">
        <div className="d-flex align-items-center gap-3 mb-3">
          <img id="breedDetailsImage" src="" alt="" style={{ width: "64px", height: "64px", objectFit: "cover", borderRadius: "10px", display: "none" }} />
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


<div className="modal fade" id="articleViewModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered modal-lg">
    <div className="modal-content modal-accent-gold">
      <div className="modal-body p-4">
        <img id="articleViewImage" src="" alt="" style={{ display: "none", width: "100%", maxHeight: "220px", objectFit: "cover", borderRadius: "10px", marginBottom: "14px" }} />
        <h3 className="h5 mb-1" id="articleViewTitle"></h3>
        <p className="mb-3" style={{ fontSize: "12.5px", color: "var(--muted)" }} id="articleViewMeta"></p>
        <p style={{ whiteSpace: "pre-line", color: "#3d473f" }} id="articleViewContent"></p>
      </div>
      <div className="modal-footer">
        <a id="articleViewDocumentLink" href="#" target="_blank" rel="noopener" className="btn btn-outline me-auto" style={{ display: "none" }}>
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
      <LegacyScripts urls={[
  "https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js",
  "/shared/assets/js/api.js",
  "/shared/assets/js/phone-validation.js",
  "/shared/assets/js/image-file-validation.js",
  "/shared/assets/js/avatar.js",
  "/guest/assets/js/guest-common.js",
  "/shared/assets/js/burmese-numerals.js",
  "/admin/assets/js/admin-pagination.js",
  "/shared/assets/js/myanmar-numeral-display.js",
  "/shared/assets/js/post-date.js",
  "https://cdn.jsdelivr.net/npm/sockjs-client@1.6.1/dist/sockjs.min.js",
  "https://cdn.jsdelivr.net/npm/@stomp/stompjs@7.0.0/bundles/stomp.umd.min.js",
  "/guest/assets/js/sidebar-notifications.js",
  "/shared/assets/js/warning-banner.js",
  "/shared/assets/js/guide-common.js",
  "/shared/assets/js/breed-guide.js",
  "/guest/assets/js/faqs-page.js",
  "/shared/assets/js/article-guide.js",
  "/guest/assets/js/learn-page.js"
]} />
    </>
  );
}
