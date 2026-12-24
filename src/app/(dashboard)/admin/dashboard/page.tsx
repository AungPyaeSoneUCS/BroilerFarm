/**
 * Ported from admin/dashboard.jsp — exact legacy markup, styles, and script order.
 */
import type { Metadata } from "next";
import LegacyScripts from "@/components/LegacyScripts";

export const metadata: Metadata = {
  title: "Dashboard | Broiler Admin",
};

export default function Page() {
  return (
    <>
<div className="admin-shell">
  


<aside className="sidebar" id="adminSidebar">
  <div className="sidebar-brand">
    
    <div className="brand-icon">
      <img src="/uploads/logo/logo4.png" alt="BoilerFarm logo" />
    </div>
    <div>
      <div className="brand-name">BoilerFarm</div>
      <div className="brand-tag">စီမံခန့်ခွဲသူ</div>
    </div>
  </div>

  <nav className="sidebar-nav">
    <a className="nav-link active" href="/admin/dashboard">
      <i className="bi bi-speedometer2"></i>
      <span>ပင်မစာမျက်နှာ</span>
    </a>
    <a className="nav-link " href="/admin/users">
      <i className="bi bi-people-fill"></i>
      <span>အသုံးပြုသူများ</span>
    </a>
    <a className="nav-link " href="/admin/locations">
      <i className="bi bi-geo-alt-fill"></i>
      <span>ကြက်ခြံ တည်နေရာများ</span>
    </a>
    
    
    <a className="nav-link " href="/admin/posts" style={{ position: "relative" }}>
      <i className="bi bi-megaphone-fill"></i>
      <span>အသုံးပြုသူများ၏ ပို့စ်များ</span>
      <span id="postsNavBell" title="ပြန်လည်သုံးသပ်ရန် ကျန်ရှိနေသော ပို့စ်များ" style={{ display: "none", position: "absolute", top: "4px", right: "8px", lineHeight: "1" }}>
        <i className="bi bi-bell-fill" style={{ color: "#f59e0b", fontSize: "13px" }}></i>
        <span id="postsNavBadge" style={{ position: "absolute", top: "-6px", right: "-8px", background: "#ef4444", color: "#fff", borderRadius: "999px", minWidth: "14px", height: "14px", padding: "0 4px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "8px", fontWeight: "700", lineHeight: "1", boxShadow: "0 1px 3px rgba(0,0,0,0.3)" }}></span>
      </span>
    </a>
    
    <a className="nav-link " href="/admin/group-chats" style={{ position: "relative" }}>
      <i className="bi bi-chat-dots-fill"></i>
      <span>စကားဝိုင်း</span>
      <span id="groupChatNavBell" title="မဖတ်ရသေးသော မက်ဆေ့ချ်များ" style={{ display: "none", position: "absolute", top: "4px", right: "8px", lineHeight: "1" }}>
        <i className="bi bi-bell-fill" style={{ color: "#f59e0b", fontSize: "13px" }}></i>
        <span id="groupChatNavBadge" style={{ position: "absolute", top: "-6px", right: "-8px", background: "#ef4444", color: "#fff", borderRadius: "999px", minWidth: "14px", height: "14px", padding: "0 4px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "8px", fontWeight: "700", lineHeight: "1", boxShadow: "0 1px 3px rgba(0,0,0,0.3)" }}></span>
      </span>
    </a>
    
    <a className="nav-link " href="/admin/feedback" style={{ position: "relative" }}>
      <i className="bi bi-chat-square-text-fill"></i>
      <span>အကြံပြုချက်များ</span>
      <span id="feedbackNavBell" title="ပြန်လည်သုံးသပ်ရန် ကျန်ရှိနေသော အကြံပြုချက်များ" style={{ display: "none", position: "absolute", top: "4px", right: "8px", lineHeight: "1" }}>
        <i className="bi bi-bell-fill" style={{ color: "#f59e0b", fontSize: "13px" }}></i>
        <span id="feedbackNavBadge" style={{ position: "absolute", top: "-6px", right: "-8px", background: "#ef4444", color: "#fff", borderRadius: "999px", minWidth: "14px", height: "14px", padding: "0 4px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "8px", fontWeight: "700", lineHeight: "1", boxShadow: "0 1px 3px rgba(0,0,0,0.3)" }}></span>
      </span>
    </a>

    
    <a className="nav-link " href="/admin/payments" style={{ position: "relative" }}>
      <i className="bi bi-cash-coin"></i>
      <span>ငွေပေးချေမှုများ</span>
      <span id="paymentsNavBell" title="ပြန်လည်သုံးသပ်ရန် ကျန်ရှိနေသော ငွေပေးချေမှုများ" style={{ display: "none", position: "absolute", top: "4px", right: "8px", lineHeight: "1" }}>
        <i className="bi bi-bell-fill" style={{ color: "#f59e0b", fontSize: "13px" }}></i>
        <span id="pendingPaymentsBadge" style={{ position: "absolute", top: "-6px", right: "-8px", background: "#ef4444", color: "#fff", borderRadius: "999px", minWidth: "14px", height: "14px", padding: "0 4px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "8px", fontWeight: "700", lineHeight: "1", boxShadow: "0 1px 3px rgba(0,0,0,0.3)" }}></span>
      </span>
    </a>

    
    <a className="nav-link " href="/admin/licenses" style={{ position: "relative" }}>
      <i className="bi bi-patch-check-fill"></i>
      <span>မွေးမြူရေး လိုင်စင် စစ်ဆေးရန်</span>
      <span id="licensesNavBell" title="စစ်ဆေးရန် ကျန်ရှိနေသော လိုင်စင်များ" style={{ display: "none", position: "absolute", top: "4px", right: "8px", lineHeight: "1" }}>
        <i className="bi bi-bell-fill" style={{ color: "#f59e0b", fontSize: "13px" }}></i>
        <span id="pendingLicensesBadge" style={{ position: "absolute", top: "-6px", right: "-8px", background: "#ef4444", color: "#fff", borderRadius: "999px", minWidth: "14px", height: "14px", padding: "0 4px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "8px", fontWeight: "700", lineHeight: "1", boxShadow: "0 1px 3px rgba(0,0,0,0.3)" }}></span>
      </span>
    </a>

    
    <a className="nav-link " href="/admin/content-library">
      <i className="bi bi-collection-fill"></i>
      <span>အကြောင်းအရာ စီမံမှု</span>
    </a>
    <a className="nav-link " href="/admin/feed-medicine-config">
      <i className="bi bi-gear-fill"></i>
      <span>အစာနှင့်ဆေးဝါး စီမံမှု</span>
    </a>
  </nav>

  <div className="sidebar-footer">
    <a className="nav-link " href="/admin/profile">
      <i className="bi bi-person-circle"></i>
      <span>ပရိုဖိုင်</span>
    </a>
    <a className="nav-link nav-link-logout" href="/admin/login">
      <i className="bi bi-box-arrow-right"></i>
      <span>အကောင့် ထွက်ရန်</span>
    </a>
  </div>
</aside>


  <div className="main">
    

<header className="topbar">
  <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
    <button className="menu-toggle" aria-label="Toggle menu"><i className="bi bi-list"></i></button>
    <div className="topbar-title">
      
      <h1 className="i18n" data-my="ပင်မစာမျက်နှာ" data-en="ပင်မစာမျက်နှာ">ပင်မစာမျက်နှာ</h1>
    </div>
  </div>
  <div className="topbar-actions">
    

    <a href="/admin/profile" className="admin-profile">
      <div className="avatar">SA</div>
      <div>
        <div className="name">Super Admin</div>
        
        <div className="role i18n" data-my="စီမံခန့်ခွဲသူ" data-en="စီမံခန့်ခွဲသူ">စီမံခန့်ခွဲသူ</div>
      </div>
    </a>
  </div>
</header>


    <main className="content">
      
      <div className="row g-3 mb-1">
        <div className="col-6 col-lg-4">
          <a className="stat-card stat-card-link" href="/admin/users">
            <div className="stat-icon"><i className="bi bi-people-fill"></i></div>
            <div className="stat-value" id="statTotalUsers">&hellip;</div>
            <div className="stat-label">စုစုပေါင်း အသုံးပြုသူများ</div>
          </a>
        </div>
        <div className="col-6 col-lg-4">
          <a className="stat-card stat-card-link" href="/admin/payments">
            <div className="stat-icon"><i className="bi bi-cash-coin"></i></div>
            <div className="stat-value" id="statPendingPayments">&hellip;</div>
            <div className="stat-label">စောင့်ဆိုင်းနေသော ငွေပေးချေမှုများ</div>
          </a>
        </div>
        <div className="col-6 col-lg-4">
          <a className="stat-card stat-card-link" href="/admin/locations">
            <div className="stat-icon"><i className="bi bi-geo-alt-fill"></i></div>
            <div className="stat-value" id="statLocationsCount">&hellip;</div>
            <div className="stat-label">ကြက်ကြီးမွေးမြူရေး တည်နေရာများ</div>
          </a>
        </div>
      </div>

      
      <div className="row g-3 mt-1">
        <div className="col-12">
          <div className="card" style={{ padding: "22px" }}>
            <div className="section-heading">
              <h2>လစဉ် ဝင်ငွေ</h2>
              <select className="form-select" id="dashboardRevenueYearSelect" style={{ width: "auto" }}></select>
            </div>
            <div style={{ position: "relative", height: "320px" }}>
              <canvas id="dashboardRevenueChart" role="img" aria-label="လစဉ် စုစုပေါင်း ဝင်ငွေ"></canvas>
            </div>
            <p id="dashboardRevenueEmpty" className="text-center" style={{ padding: "30px", color: "var(--muted)", display: "none" }}>
              ရွေးထားသည့် နှစ်အတွက် ဝင်ငွေ မှတ်တမ်း မရှိသေးပါ။
            </p>
          </div>
        </div>
      </div>

      <div className="row g-3 mt-1">
        <div className="col-lg-7">
          
          <div className="card" style={{ padding: "22px", height: "100%" }}>
            <div className="section-heading">
              <h2>အသုံးပြုသူများ၏ ပို့စ်များ</h2>
               <a className="btn btn-outline" href="/admin/posts">
            အားလုံးကြည့်ရန်<i className="bi bi-arrow-right"></i> 
          </a>
            </div>
            <div className="posts-feed" id="dashboardPostsFeed">
              <p className="text-center" style={{ padding: "30px", color: "var(--muted)" }}>တင်နေသည်...</p>
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          
          <div className="card" style={{ padding: "22px", height: "100%" }}>
            <div className="section-heading">
              <h2>အကြံပြုချက်များ</h2>
              
              <a className="btn btn-outline" href="/admin/feedback">
            အားလုံးကြည့်ရန်<i className="bi bi-arrow-right"></i> 
          </a>
            </div>
            <div className="d-flex flex-column gap-3" id="dashboardFeedbackPanel">
              <p className="text-center" style={{ padding: "30px", color: "var(--muted)" }}>တင်နေသည်...</p>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</div>
      <LegacyScripts urls={[
  "https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js",
  "/shared/assets/js/api.js",
  "/shared/assets/js/phone-validation.js",
  "/shared/assets/js/post-date.js",
  "/shared/assets/js/burmese-numerals.js",
  "/shared/assets/js/myanmar-numeral-display.js",
  "/shared/assets/js/avatar.js",
  "/admin/assets/js/admin-common.js",
  "/admin/assets/js/admin-pagination.js",
  "https://cdn.jsdelivr.net/npm/sockjs-client@1.6.1/dist/sockjs.min.js",
  "https://cdn.jsdelivr.net/npm/@stomp/stompjs@7.0.0/bundles/stomp.umd.min.js",
  "/admin/assets/js/group-chat-notifications.js",
  "https://cdn.jsdelivr.net/npm/chart.js@4",
  "/admin/assets/js/dashboard-page.js"
]} />
    </>
  );
}
