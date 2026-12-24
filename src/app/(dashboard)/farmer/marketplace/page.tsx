/**
 * Ported from farmer/marketplace.jsp — exact legacy markup, styles, and script order.
 */
import type { Metadata } from "next";
import LegacyScripts from "@/components/LegacyScripts";

export const metadata: Metadata = {
  title: "စျေးကွက် | Broiler Farming System",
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
      <div className="brand-tag">မွေးမြူသူ</div>
    </div>
  </div>

  <nav className="sidebar-nav">
    <a className="nav-link " href="/farmer">
      <i className="bi bi-speedometer2"></i>
      <span>ပင်မစာမျက်နှာ</span>
    </a>
    
    <a className="nav-link " href="/farmer/farm-management" style={{ position: "relative" }}>
      <i className="bi bi-clipboard2-pulse"></i>
      <span>ကြက်ခြံစီမံခန့်ခွဲမှု</span>
      <span id="paymentNavBell" title="ငွေပေးချေမှု အသိပေးချက် အသစ်ရှိသည်" style={{ display: "none", position: "absolute", top: "5px", right: "8px", background: "#f59e0b", color: "#fff", borderRadius: "50%", minWidth: "16px", height: "16px", padding: "0 4px", alignItems: "center", justifyContent: "center", fontSize: "9px", lineHeight: "1", boxShadow: "0 1px 3px rgba(0,0,0,0.3)" }}>
        <i className="bi bi-bell-fill"></i>
      </span>
    </a>

    
    <a className="nav-link " href="/farmer/learn">
      <i className="bi bi-mortarboard-fill"></i>
      <span>လေ့လာရန်</span>
    </a>
    <a className="nav-link " href="/farmer/medicine" style={{ position: "relative" }}>
      <i className="bi bi-capsule"></i>
      <span>ဆေးတိုက်ချိန် အသိပေးချက်</span>
      <span id="medicineScheduleNavBell" title="ယနေ့အတွက် ဆေးဝါး/မှတ်တမ်း ဆောင်ရွက်ရန်ရှိသည်" style={{ display: "none", position: "absolute", top: "5px", right: "8px", background: "#f59e0b", color: "#fff", borderRadius: "50%", minWidth: "16px", height: "16px", padding: "0 4px", alignItems: "center", justifyContent: "center", fontSize: "9px", lineHeight: "1", boxShadow: "0 1px 3px rgba(0,0,0,0.3)" }}>
        <i className="bi bi-bell-fill"></i>
      </span>
    </a>
    <a className="nav-link active" href="/farmer/marketplace">
      <i className="bi bi-shop"></i>
      <span>စျေးကွက်</span>
    </a>
    <a className="nav-link " href="/farmer/my-sales-orders" style={{ position: "relative" }}>
      <i className="bi bi-receipt-cutoff"></i>
      <span>အော်ဒါများနှင့် ကမ်းလှမ်းချက်များ</span>
      <span id="salesOrdersNavBell" title="အော်ဒါအသစ် ရောက်ရှိနေသည်" style={{ display: "none", position: "absolute", top: "5px", right: "8px", background: "#f59e0b", color: "#fff", borderRadius: "50%", minWidth: "16px", height: "16px", padding: "0 4px", alignItems: "center", justifyContent: "center", fontSize: "9px", lineHeight: "1", boxShadow: "0 1px 3px rgba(0,0,0,0.3)" }}>
        <i className="bi bi-bell-fill"></i>
      </span>
    </a>
    <a className="nav-link " href="/farmer/group-chat" style={{ position: "relative" }}>
      <i className="bi bi-people-fill"></i>
      <span>စကားဝိုင်း</span>
      
      <span id="groupChatNavBell" title="မဖတ်ရသေးသော မက်ဆေ့ချ်များ" style={{ display: "none", position: "absolute", top: "4px", right: "8px", lineHeight: "1" }}>
        <i className="bi bi-bell-fill" style={{ color: "#f59e0b", fontSize: "13px" }}></i>
        <span id="groupChatNavBadge" style={{ position: "absolute", top: "-6px", right: "-8px", background: "#ef4444", color: "#fff", borderRadius: "999px", minWidth: "14px", height: "14px", padding: "0 4px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "8px", fontWeight: "700", lineHeight: "1", boxShadow: "0 1px 3px rgba(0,0,0,0.3)" }}></span>
      </span>
    </a>
    <a className="nav-link " href="/farmer/feedback" style={{ position: "relative" }}>
      <i className="bi bi-chat-square-text-fill"></i>
      <span>အကြံပြုချက်</span>
      <span id="feedbackNavBell" title="အကြံပြုချက် အဖြေအသစ်ရှိသည်" style={{ display: "none", position: "absolute", top: "5px", right: "8px", background: "#f59e0b", color: "#fff", borderRadius: "50%", minWidth: "16px", height: "16px", padding: "0 4px", alignItems: "center", justifyContent: "center", fontSize: "9px", lineHeight: "1", boxShadow: "0 1px 3px rgba(0,0,0,0.3)" }}>
        <i className="bi bi-bell-fill"></i>
      </span>
    </a>
  </nav>

  <div className="sidebar-footer">
    
    <a className="nav-link " href="/farmer/profile" style={{ position: "relative" }}>
      <i className="bi bi-person-circle"></i>
      <span>ပရိုဖိုင်</span>
      <span id="profileNavBell" title="ပရိုဖိုင်တွင် အသိပေးချက်/လိုင်စင်/ပိုစ့် အသစ်ရှိသည်" style={{ display: "none", position: "absolute", top: "5px", right: "8px", background: "#f59e0b", color: "#fff", borderRadius: "50%", minWidth: "16px", height: "16px", padding: "0 4px", alignItems: "center", justifyContent: "center", fontSize: "9px", lineHeight: "1", boxShadow: "0 1px 3px rgba(0,0,0,0.3)" }}>
        <i className="bi bi-bell-fill"></i>
      </span>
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
      <h1>စျေးကွက်</h1>
    </div>
  </div>
  <div className="topbar-actions">
    
    
    <div className="admin-profile">
      <div className="avatar">?</div>
      <div>
        <div className="name">-</div>
        <div className="role" id="dashboardAccountTypeLabel">-</div>
      </div>
    </div>
  </div>
</header>


    <main className="content">
      <div className="toolbar">
        <div className="filter-tabs" id="marketplaceTabs">
          <button type="button" data-tab="sale" className="active">
            <i className="bi bi-tag-fill"></i>
            <span>အရောင်းပိုစ့်များ</span>
          </button>
          <button type="button" data-tab="buy">
            <i className="bi bi-boxes"></i>
            <span>အဝယ်ပိုစ့်များ</span>
          </button>
        </div>
      </div>

      <div className="marketplace-pane" data-pane="sale">
        
        <div className="d-flex justify-content-between align-items-center mb-3 gap-2 flex-wrap">
          <select className="form-control" id="salesLocationFilter" style={{ maxWidth: "260px" }}>
            <option defaultValue="">တိုင်းဒေသကြီး/ပြည်နယ် အားလုံး</option>
          </select>
        </div>
        <div className="row g-3" id="salesPostsGrid">
          <div className="col-12 card text-center" style={{ padding: "30px", color: "var(--muted)" }}>
            <span>တင်နေသည်...</span>
          </div>
        </div>
      </div>

      <div className="marketplace-pane" data-pane="buy" style={{ display: "none" }}>
        
        <div className="row g-3" id="buyRequestsGrid">
          <div className="col-12 card text-center" style={{ padding: "30px", color: "var(--muted)" }}>
            <span>တင်နေသည်...</span>
          </div>
        </div>
      </div>
    </main>
  </div>
</div>


<div className="modal fade" id="postDetailModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered">
    <div className="modal-content">
      <div className="modal-body p-4">
        <div className="d-flex align-items-center gap-3 mb-3">
          <div className="post-avatar" id="postDetailAvatar" style={{ width: "44px", height: "44px", overflow: "hidden" }}></div>
          <div style={{ flex: "1" }}>
            <div className="name" id="postDetailAuthor" style={{ fontWeight: "600" }}></div>
            <div className="time" id="postDetailTime" style={{ fontSize: "12px", color: "var(--muted)" }}></div>
          </div>
          <span id="postDetailBadge"></span>
        </div>
        <img id="postDetailPhoto" src="" alt="" style={{ display: "none", width: "100%", maxHeight: "280px", objectFit: "cover", borderRadius: "8px", marginBottom: "12px" }} />
        <p id="postDetailDescription" style={{ whiteSpace: "pre-wrap" }}></p>
        <div className="d-flex flex-wrap gap-2 mt-3" id="postDetailChips"></div>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal"><span>ပိတ်မည်</span></button>
      </div>
    </div>
  </div>
</div>


<div className="modal fade" id="offerModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered">
    <div className="modal-content">
      <div className="modal-body p-4">
        <h3 className="h5 mb-1 modal-title">ကမ်းလှမ်းချက် ပေးပို့ရန်</h3>
        <p className="text-muted mb-3" id="offerTargetTitle" style={{ fontSize: "13px" }}></p>
        <form id="offerForm">
          <input type="hidden" id="offerBuyRequestId" />

          
          <div className="mb-3">
            <label className="form-label" htmlFor="offerLocationInput">တည်နေရာ</label>
            <input type="text" className="form-control" id="offerLocationInput" readOnly />
          </div>
          <div className="mb-3">
            <label className="form-label" htmlFor="offerPhoneInput">ဆက်သွယ်ရန် ဖုန်းနံပါတ်</label>
            <input type="tel" data-my-digits-input={true} className="form-control" id="offerPhoneInput" readOnly />
          </div>
          <div className="mb-3">
            <label className="form-label">ငွေလွှဲနည်းလမ်းများ</label>
            <div id="offerPaymentMethods" className="form-control" style={{ minHeight: "44px", height: "auto", background: "var(--surface-2,#f8f9fa)" }}></div>
          </div>

          <hr  />

          
          <div className="mb-3">
            <label className="form-label" htmlFor="offerBatchInput">
              ကြက်ခြံ <span className="text-danger">*</span>
            </label>
            <select className="form-control" id="offerBatchInput">
              <option defaultValue="">ကြက်ခြံ ရွေးပါ</option>
            </select>
            <small id="offerBatchStockHint" className="text-muted"></small>
          </div>
          <div className="mb-3">
            <label className="form-label" htmlFor="offerFarmAddressInput">
              ကြက်ခြံ၏နေရပ်လိပ်စာ အတိအကျ <span className="text-danger">*</span>
            </label>
            <input type="text" className="form-control" id="offerFarmAddressInput" />
          </div>
          
          <div className="mb-3">
            <label className="form-label" htmlFor="offerWeightInput">
              ပျမ်းမျှပိဿာ <span className="text-danger">*</span>
            </label>
            <div className="input-group">
              <input type="text" inputMode="decimal" data-my-digits-input={true} className="form-control" id="offerWeightInput" placeholder="ဥပမာ - ၂" />
              <span className="input-group-text">ပိဿာ</span>
            </div>
          </div>
          <div className="mb-3">
            <label className="form-label" htmlFor="offerPriceInput">
              တစ်ပိဿာဈေး <span className="text-danger">*</span>
            </label>
            <div className="input-group">
              <input type="text" inputMode="decimal" data-my-digits-input={true} className="form-control" id="offerPriceInput" />
              <span className="input-group-text">ကျပ်</span>
            </div>
          </div>
          <div className="mb-3">
            <label className="form-label" htmlFor="offerQuantityInput">
              ကမ်းလှမ်းအရေအတွက် (ကောင်) <span className="text-danger">*</span>
            </label>
            
            <input type="text" inputMode="numeric" data-my-digits-input={true} className="form-control" id="offerQuantityInput" />
            <small className="text-muted">အနည်းဆုံး ၁၀၀ ကောင်မှ စတင် ကမ်းလှမ်းနိုင်ပါသည်။</small>
            
            <small id="offerRemainingCapacityHint" className="text-muted d-block mt-1"></small>
          </div>

          
          <div className="mb-3 p-3" style={{ background: "var(--surface-2,#f8f9fa)", borderRadius: "8px" }}>
            <div style={{ fontSize: "12px", color: "var(--muted)" }}>ဝယ်သူ ပေးချေရမည့် စုစုပေါင်း</div>
            <div style={{ fontSize: "18px", fontWeight: "700" }} id="offerTotalLine">-</div>
          </div>

          <div className="mb-3">
            <label className="form-label" htmlFor="offerMessageInput">အကြောင်းအရာ</label>
            <textarea className="form-control" id="offerMessageInput" rows={3}></textarea>
          </div>
        </form>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal"><span>မလုပ်တော့ပါ</span></button>
        <button type="button" className="btn btn-gold" id="saveOfferBtn"><i className="bi bi-send"></i> <span>ပေးပို့မည်</span></button>
      </div>
    </div>
  </div>
</div>
      <LegacyScripts urls={[
  "https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js",
  "/shared/assets/js/api.js",
  "/shared/assets/js/phone-validation.js",
  "/shared/assets/js/image-file-validation.js",
  "/shared/assets/js/post-date.js",
  "/shared/assets/js/burmese-numerals.js",
  "/admin/assets/js/admin-pagination.js",
  "/shared/assets/js/myanmar-numeral-display.js",
  "/shared/assets/js/avatar.js",
  "/farmer/assets/js/farmer-common.js",
  "https://cdn.jsdelivr.net/npm/sockjs-client@1.6.1/dist/sockjs.min.js",
  "https://cdn.jsdelivr.net/npm/@stomp/stompjs@7.0.0/bundles/stomp.umd.min.js",
  "/farmer/assets/js/notification-bell.js",
  "/farmer/assets/js/sidebar-notifications.js",
  "/shared/assets/js/warning-banner.js",
  "/shared/assets/js/myanmar-locations.js",
  "/farmer/assets/js/marketplace-page.js"
]} />
    </>
  );
}
