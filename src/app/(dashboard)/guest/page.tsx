/**
 * Ported from guest/dashboard.jsp — exact legacy markup, styles, and script order.
 */
import type { Metadata } from "next";
import LegacyScripts from "@/components/LegacyScripts";

export const metadata: Metadata = {
  title: "Dashboard | Broiler Farming System",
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
    <a className="nav-link active" href="/guest">
      <i className="bi bi-speedometer2"></i>
      <span>ပင်မစာမျက်နှာ</span>
    </a>
    
    <a className="nav-link " href="/guest/learn">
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
      <h1>ပင်မစာမျက်နှာ</h1>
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
      <div className="welcome-banner">
        <h1 id="dashboardWelcomeName">မင်္ဂလာပါ!</h1>
        
      </div>

      <div className="row g-3">
        <div className="col-6 col-lg-4">
          <a className="card quick-link-card" href="/guest/learn?tab=breeds">
            <div className="quick-link-icon"><i className="bi bi-egg-fried"></i></div>
            <div>
              <div className="quick-link-title">ကြက်မျိုးစိတ်များ</div>
            </div>
          </a>
        </div>

        <div className="col-6 col-lg-4">
          <a className="card quick-link-card" href="/guest/learn?tab=faqs">
            <div className="quick-link-icon"><i className="bi bi-question-circle-fill"></i></div>
            <div>
              <div className="quick-link-title">မေးလေ့ရှိသောမေးခွန်းများ</div>
            </div>
          </a>
        </div>
        <div className="col-6 col-lg-4">
          <a className="card quick-link-card" href="/guest/learn?tab=articles">
            <div className="quick-link-icon"><i className="bi bi-journal-richtext"></i></div>
            <div>
              <div className="quick-link-title">ဆောင်းပါးများ</div>
            </div>
          </a>
        </div>
        <div className="col-6 col-lg-4">
          <a className="card quick-link-card" href="/guest/marketplace">
            <div className="quick-link-icon"><i className="bi bi-shop"></i></div>
            <div>
              <div className="quick-link-title">စျေးကွက်</div>
            </div>
          </a>
        </div>
      </div>
    </main>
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
  "/guest/assets/js/dashboard-home-page.js"
]} />
    </>
  );
}
