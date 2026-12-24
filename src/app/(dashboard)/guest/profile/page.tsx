/**
 * Ported from guest/profile.jsp — exact legacy markup, styles, and script order.
 */
import type { Metadata } from "next";
import LegacyScripts from "@/components/LegacyScripts";

export const metadata: Metadata = {
  title: "ကျွန်ုပ်၏ပရိုဖိုင် | Broiler Farming System",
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
    <a className="nav-link active" href="/guest/profile">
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
      <h1>ပရိုဖိုင်</h1>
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
      <div className="row g-3">
        <div className="col-lg-4">
          <div className="card text-center" style={{ padding: "30px 22px" }}>
            <div id="profileAvatar" className="mx-auto mb-3" style={{ width: "96px", height: "96px", borderRadius: "50%", background: "linear-gradient(135deg,var(--emerald-600),var(--emerald-900))", color: "var(--gold-300,var(--gold-400))", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "34px", fontWeight: "700", border: "3px solid var(--gold-500)", overflow: "hidden" }}>?</div>
            <h3 id="profileFullName" className="h5 mb-0">-</h3>
            <p id="profileEmail" style={{ fontSize: "12.5px", color: "var(--muted)" }} className="mb-3">-</p>
            <span id="profileRole" className="badge badge-emerald mx-auto" style={{ width: "fit-content" }}>-</span>
            <p id="profileUserId" style={{ fontSize: "11px", color: "var(--muted)", margin: "8px 0 0" }}>
              <span>User ID</span>: <span id="profileUserIdValue">-</span>
            </p>
            <input type="file" id="photoInput" accept=".jpg,.jpeg,.png,image/jpeg,image/png" style={{ display: "none" }} />
            <button type="button" id="changePhotoBtn" className="btn btn-outline mt-4">
              <i className="bi bi-image"></i>
              <span>ပုံပြောင်းရန်</span>
            </button>
          </div>
        </div>

        <div className="col-lg-8">
          <div className="card" style={{ padding: "26px" }}>
            <div className="section-heading">
              <h2>အကောင့်အချက်အလက်များ</h2>
            </div>
            <form id="profileForm">
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">အမည်အပြည့်အစုံ</label>
                  <input type="text" className="form-control" id="fullNameInput" />
                </div>
                <div className="col-md-6">
                  <label className="form-label">အသုံးပြုသူအမည်</label>
                  <input type="text" className="form-control" id="usernameInput" readOnly />
                </div>
                <div className="col-md-6">
                  <label className="form-label">အီးမေးလ်</label>
                  <input type="email" className="form-control" id="emailInput" readOnly />
                </div>
                <div className="col-md-6">
                  <label className="form-label">ဖုန်းနံပါတ်</label>
                  
                  <input type="text" inputMode="numeric" data-my-digits-input={true} className="form-control" id="phoneInput" />
                </div>
                <div className="col-md-6">
                  <label className="form-label">တည်နေရာ</label>
                  <input type="text" className="form-control" id="locationInput" placeholder="ဥပမာ - ရန်ကုန်၊ လှိုင်သာယာ" />
                </div>
              </div>

              <hr style={{ borderColor: "var(--line)", margin: "26px 0" }} />

              <div className="section-heading">
                <h2>စကားဝှက် ပြောင်းလဲရန်</h2>
              </div>
              <div className="row g-3">
                <div className="col-md-4">
                  <label className="form-label">လက်ရှိစကားဝှက်</label>
                  <input type="password" className="form-control" id="currentPasswordInput" placeholder="••••••••" />
                </div>
                <div className="col-md-4">
                  <label className="form-label">စကားဝှက်အသစ်</label>
                  <input type="password" className="form-control" id="newPasswordInput" placeholder="••••••••" />
                </div>
                <div className="col-md-4">
                  <label className="form-label">အတည်ပြုပါ</label>
                  <input type="password" className="form-control" id="confirmPasswordInput" placeholder="••••••••" />
                </div>
              </div>

              <div className="mt-4 d-flex justify-content-end gap-2">
                <button type="button" id="cancelBtn" className="btn btn-ghost">မလုပ်တော့ပါ</button>
                <button type="submit" id="saveChangesBtn" className="btn btn-gold">
                  <i className="bi bi-check-lg"></i>
                  <span>အပြောင်းအလဲများ သိမ်းမည်</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      



<div className="card mt-3" id="warningsSection" style={{ padding: "26px" }}>
  <div className="section-heading">
    <h2>သတိပေးချက်များနှင့် အယူခံများ</h2>
  </div>
  <p style={{ fontSize: "12.5px", color: "var(--muted)", margin: "-4px 0 14px" }}>
    အက်ဒမင်ထံမှ ရရှိထားသည့် သတိပေးချက်များနှင့် တင်သွင်းထားသည့် အယူခံများကို
    ဤနေရာတွင် ကြည့်ရှုနိုင်ပါသည်။
  </p>
  <div id="warningsList">
    <span style={{ fontSize: "12.5px", color: "var(--muted)" }}>တင်နေသည်...</span>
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
  "/guest/assets/js/profile-page.js",
  "/guest/assets/js/warning-section.js"
]} />
    </>
  );
}
