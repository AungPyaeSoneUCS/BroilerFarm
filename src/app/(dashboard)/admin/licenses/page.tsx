/**
 * Ported from admin/licenses.jsp — exact legacy markup, styles, and script order.
 */
import type { Metadata } from "next";
import LegacyScripts from "@/components/LegacyScripts";

export const metadata: Metadata = {
  title: "မွေးမြူရေး လိုင်စင်များ | Broiler Admin",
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
    <a className="nav-link " href="/admin/dashboard">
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

    
    <a className="nav-link active" href="/admin/licenses" style={{ position: "relative" }}>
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
      
      <h1 className="i18n" data-my="မွေးမြူရေး လိုင်စင် စစ်ဆေးခြင်း" data-en="မွေးမြူရေး လိုင်စင် စစ်ဆေးခြင်း">မွေးမြူရေး လိုင်စင် စစ်ဆေးခြင်း</h1>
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

      
      <div className="filter-tabs mb-3" id="licenseTabs">
        <button className="active" data-tab="licenses" type="button">
          <i className="bi bi-patch-check"></i>
          <span>လိုင်စင်များ</span>
        </button>
        <button data-tab="renewals" type="button">
          <i className="bi bi-calendar-plus"></i>
          <span>သက်တမ်းတိုး လျှောက်လွှာ</span>
          <span className="tab-count" id="renewalsTabCount" hidden></span>
        </button>
        <button data-tab="capacity" type="button">
          <i className="bi bi-sliders"></i>
          <span>ကန့်သတ်ချက် ပြင်ဆင်ရန်</span>
          <span className="tab-count" id="capacityTabCount" hidden></span>
        </button>
      </div>


      
      <div id="licensesPane">
        <div className="toolbar">
          <div className="filter-tabs" id="licensesFilterTabs">
            <button className="active" data-filter="all"><span>အားလုံး</span></button>
            <button data-filter="PENDING_VERIFICATION"><span>စစ်ဆေးရန်</span></button>
            <button data-filter="ACTIVE"><span>အသုံးပြုနိုင်</span></button>
            <button data-filter="EXPIRED"><span>သက်တမ်းကုန်</span></button>
            <button data-filter="REJECTED"><span>ငြင်းပယ်ပြီး</span></button>
            <button data-filter="REVOKED"><span>ရုပ်သိမ်းပြီး</span></button>
          </div>
          <span className="results-count" id="licensesResultsCount"></span>
        </div>

        <div className="card table-card" id="licensesTableCard">
          <table className="table table-hover align-middle mb-0 table-responsive-stack">
            <thead>
              <tr>
                <th style={{ minWidth: "170px" }}>ကြက်မွေးသူ</th>
                <th style={{ minWidth: "130px" }}>လိုင်စင်နံပါတ်</th>
                <th style={{ minWidth: "120px" }}>ဒေသ</th>
                <th style={{ minWidth: "110px" }}>ကန့်သတ်ချက်</th>
                <th style={{ minWidth: "120px" }}>သက်တမ်းကုန်ဆုံးရက်</th>
                <th style={{ minWidth: "120px" }}>အခြေအနေ</th>
                <th className="text-end" style={{ minWidth: "150px" }}>လုပ်ဆောင်ချက်</th>
              </tr>
            </thead>
            <tbody id="licensesTableBody"></tbody>
          </table>
        </div>

        
        <div id="licensesPagination"></div>
      </div>


      
      <div id="renewalsPane" hidden>
        <div className="toolbar">
          <span className="results-count" id="renewalsResultsCount"></span>
        </div>

        <div className="card table-card" id="renewalsTableCard">
          <table className="table table-hover align-middle mb-0 table-responsive-stack">
            <thead>
              <tr>
                <th style={{ minWidth: "170px" }}>ကြက်မွေးသူ</th>
                <th style={{ minWidth: "130px" }}>လိုင်စင်နံပါတ်</th>
                <th style={{ minWidth: "190px" }}>သက်တမ်း ပြောင်းလဲမှု</th>
                <th style={{ minWidth: "100px" }}>ဓာတ်ပုံ</th>
                <th className="text-end" style={{ minWidth: "190px" }}>လုပ်ဆောင်ချက်</th>
              </tr>
            </thead>
            <tbody id="renewalsTableBody"></tbody>
          </table>
        </div>
      </div>


      
      <div id="capacityPane" hidden>
        <div className="toolbar">
          <span className="results-count" id="capacityResultsCount"></span>
        </div>

        <div className="card table-card" id="capacityTableCard">
          <table className="table table-hover align-middle mb-0 table-responsive-stack">
            <thead>
              <tr>
                <th style={{ minWidth: "170px" }}>ကြက်မွေးသူ</th>
                <th style={{ minWidth: "130px" }}>လိုင်စင်နံပါတ်</th>
                <th style={{ minWidth: "190px" }}>ကန့်သတ်ချက် ပြောင်းလဲမှု</th>
                <th style={{ minWidth: "110px" }}>သုံးပြီး</th>
                <th style={{ minWidth: "180px" }}>အကြောင်းပြချက်</th>
                <th className="text-end" style={{ minWidth: "170px" }}>လုပ်ဆောင်ချက်</th>
              </tr>
            </thead>
            <tbody id="capacityTableBody"></tbody>
          </table>
        </div>
      </div>

    </main>
  </div>
</div>



<div className="modal fade" id="licenseDetailsModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable">
    <div className="modal-content border-0 shadow-lg rounded-4 overflow-hidden">

      <div className="modal-header bg-light py-2 px-3">
        <h6 className="modal-title fw-bold mb-0">
          <i className="bi bi-patch-check me-1"></i> လိုင်စင် အသေးစိတ်
        </h6>
        <button type="button" className="btn-close btn-sm" data-bs-dismiss="modal" aria-label="ပိတ်ရန်"></button>
      </div>

      <div className="modal-body p-3">

        <div className="text-center py-1 px-2 mb-2 rounded-2" id="licModalStatusBanner">
          <span className="fw-bold small" id="licModalStatusText"></span>
        </div>

        
        <div className="alert alert-danger py-2 px-3 mb-2" id="licModalReasonBox" style={{ display: "none", fontSize: "12.5px" }}>
          <strong id="licModalReasonLabel">ငြင်းပယ်ရသည့် အကြောင်းရင်း</strong>
          <div id="licModalReasonText" style={{ marginTop: "2px" }}>-</div>
        </div>

        <div className="row g-2 mb-2">
          <div className="col-6">
            <span className="text-muted d-block" style={{ fontSize: "11px" }}>ကြက်မွေးသူ</span>
            <strong id="licModalFarmerName" className="text-break small">-</strong>
          </div>
          <div className="col-6">
            <span className="text-muted d-block" style={{ fontSize: "11px" }}>လိုင်စင်နံပါတ်</span>
            <strong id="licModalLicenseNo" className="text-break small">-</strong>
          </div>
          <div className="col-6">
            <span className="text-muted d-block" style={{ fontSize: "11px" }}>တိုင်းဒေသကြီး / ပြည်နယ်</span>
            <strong id="licModalRegion" className="text-break small">-</strong>
          </div>
          <div className="col-6">
            <span className="text-muted d-block" style={{ fontSize: "11px" }}>အသေးစိတ် လိပ်စာ</span>
            <strong id="licModalAddress" className="text-break small">-</strong>
          </div>
          <div className="col-6">
            <span className="text-muted d-block" style={{ fontSize: "11px" }}>ထုတ်ပေးသည့်ရက်</span>
            <strong id="licModalIssueDate" className="small">-</strong>
          </div>
          <div className="col-6">
            <span className="text-muted d-block" style={{ fontSize: "11px" }}>သက်တမ်းကုန်ဆုံးရက်</span>
            <strong id="licModalExpiryDate" className="small">-</strong>
          </div>
          <div className="col-6">
            <span className="text-muted d-block" style={{ fontSize: "11px" }}>ခွင့်ပြု ကန့်သတ်ချက်</span>
            <strong id="licModalCapacity" className="small">-</strong>
          </div>
          
          <div className="col-6">
            <span className="text-muted d-block" style={{ fontSize: "11px" }}>ကြက်ခြံများတွင် သုံးပြီး</span>
            <strong id="licModalAllocated" className="small">-</strong>
          </div>
          <div className="col-6">
            <span className="text-muted d-block" style={{ fontSize: "11px" }}>ကြက်ခြံ အရေအတွက်</span>
            <strong id="licModalFarmCount" className="small">-</strong>
          </div>
          <div className="col-6">
            <span className="text-muted d-block" style={{ fontSize: "11px" }}>ဗားရှင်း</span>
            <strong id="licModalVersion" className="small">-</strong>
          </div>
        </div>

        <div className="border rounded-3 p-2 text-center bg-light mb-2" id="licModalDocumentBox">
          <a id="licModalDocumentLink" href="#" target="_blank" rel="noopener">
            <img id="licModalDocumentImage" src="" className="img-fluid rounded mb-1" style={{ maxHeight: "220px", width: "auto", objectFit: "contain" }} alt="လိုင်စင် ဓာတ်ပုံ" />
          </a>
          <div id="licModalNoDocument" style={{ display: "none", fontSize: "12px", color: "var(--danger,#b42318)" }}>
            <i className="bi bi-exclamation-triangle-fill"></i>
            ဓာတ်ပုံ တင်ထားခြင်း မရှိပါ။ အတည်မပြုမီ ကြက်မွေးသူထံ တောင်းခံပါ။
          </div>
        </div>

        <div className="section-heading"><h2 className="h6 mb-1">မှတ်တမ်း</h2></div>
        <div className="table-responsive">
          <table className="table table-sm align-middle mb-0">
            <thead>
              <tr>
                <th>ဗားရှင်း</th>
                <th>လုပ်ဆောင်ချက်</th>
                <th className="text-end">ကန့်သတ်ချက်</th>
                <th>သက်တမ်းကုန်ဆုံးရက်</th>
                <th>မှတ်ချက်</th>
                <th>ဆောင်ရွက်သူ</th>
              </tr>
            </thead>
            <tbody id="licModalHistoryBody"></tbody>
          </table>
        </div>

      </div>

      <div className="modal-footer py-2 px-3 flex-nowrap" id="licModalActionFooter"></div>

    </div>
  </div>
</div>



<div className="modal fade" id="licenseReasonModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered">
    <div className="modal-content border-0 shadow">
      <div className="modal-body p-4">
        <div className="modal-icon text-center mb-2">
          <i className="bi bi-x-circle-fill text-danger fs-1" id="licReasonIcon"></i>
        </div>
        <h3 className="h5 mb-2 modal-title text-center" id="licReasonTitle">-</h3>
        <p className="text-center text-muted small mb-2" id="licReasonSubtitle" style={{ display: "none" }}></p>
        <label className="form-label mt-2" id="licReasonLabel">အကြောင်းရင်း</label>
        <textarea className="form-control" id="licReasonInput" rows={3} maxLength={500}></textarea>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal">
          <span>မလုပ်တော့ပါ</span>
        </button>
        <button type="button" className="btn btn-danger" id="confirmLicReasonBtn">
          <i className="bi bi-check-lg"></i>
          <span id="licReasonConfirmLabel">အတည်ပြုမည်</span>
        </button>
      </div>
    </div>
  </div>
</div>



<div className="modal fade" id="requestReviewModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered">
    <div className="modal-content border-0 shadow">
      <div className="modal-header bg-light py-2 px-3">
        <h6 className="modal-title fw-bold mb-0" id="reqReviewTitle">-</h6>
        <button type="button" className="btn-close btn-sm" data-bs-dismiss="modal" aria-label="ပိတ်ရန်"></button>
      </div>
      <div className="modal-body p-3">
        <div id="reqReviewSummary" style={{ background: "var(--surface-2,#f6f7f9)", borderRadius: "8px", padding: "12px 14px", fontSize: "13px" }} className="mb-3"></div>

        <div id="reqReviewError" className="alert alert-danger py-2 px-3 mt-2 mb-0" style={{ display: "none", fontSize: "13px" }}></div>
      </div>
      <div className="modal-footer flex-nowrap">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal">ပိတ်မည်</button>
        <button type="button" className="btn btn-danger" id="reqRejectBtn">
          <i className="bi bi-x-lg"></i> ငြင်းပယ်မည်
        </button>
        <button type="button" className="btn btn-gold" id="reqApproveBtn">
          <i className="bi bi-check-lg"></i> အတည်ပြုမည်
        </button>
      </div>
    </div>
  </div>
</div>


<div className="modal fade" id="reqRejectReasonModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered">
    <div className="modal-content border-0 shadow">
      <div className="modal-body p-4">
        <div className="modal-icon text-center mb-2"><i className="bi bi-x-circle-fill text-danger fs-1"></i></div>
        <h3 className="h5 mb-2 modal-title text-center">ဤတောင်းဆိုချက်ကို ငြင်းပယ်မှာ သေချာပါသလား?</h3>
        <label className="form-label mt-2" htmlFor="reqRejectReasonInput">ငြင်းပယ်ရသည့် အကြောင်းရင်း</label>
        <textarea className="form-control" id="reqRejectReasonInput" rows={3} maxLength={500} placeholder="ဥပမာ - စာရွက်စာတမ်း မပြည့်စုံခြင်း / လိုင်စင်နံပါတ် မကိုက်ညီခြင်း / အချက်အလက် မမှန်ကန်ခြင်း"></textarea>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal">
          <span>မလုပ်တော့ပါ</span>
        </button>
        <button type="button" className="btn btn-danger" id="confirmReqRejectBtn">
          <i className="bi bi-x-lg"></i>
          <span>ငြင်းပယ်မည်</span>
        </button>
      </div>
    </div>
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
  "/admin/assets/js/licenses-page.js"
]} />
    </>
  );
}
