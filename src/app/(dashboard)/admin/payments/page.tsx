/**
 * Ported from admin/payments.jsp — exact legacy markup, styles, and script order.
 */
import type { Metadata } from "next";
import LegacyScripts from "@/components/LegacyScripts";

export const metadata: Metadata = {
  title: "ငွေပေးချေမှုများ | Broiler Admin",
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

    
    <a className="nav-link active" href="/admin/payments" style={{ position: "relative" }}>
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
      
      <h1 className="i18n" data-my="ငွေပေးချေမှုမှတ်တမ်းများ" data-en="ငွေပေးချေမှုမှတ်တမ်းများ">ငွေပေးချေမှုမှတ်တမ်းများ</h1>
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
      <div className="toolbar">
        <div className="filter-tabs" id="paymentsFilterTabs">
          <button className="active" data-filter="all"><span className="i18n" data-my="အားလုံး" data-en="အားလုံး">အားလုံး</span></button>
          <button data-filter="PENDING"><span className="i18n" data-my="ဆိုင်းငံ့ထား" data-en="ဆိုင်းငံ့ထား">ဆိုင်းငံ့ထား</span></button>
          <button data-filter="APPROVED"><span className="i18n" data-my="အတည်ပြုပြီး" data-en="အတည်ပြုပြီး">အတည်ပြုပြီး</span></button>
          <button data-filter="REJECTED"><span className="i18n" data-my="ငြင်းပယ်ပြီး" data-en="ငြင်းပယ်ပြီး">ငြင်းပယ်ပြီး</span></button>
        </div>

        <a href="/admin/payment-settings" className="btn btn-outline">
          <i className="bi bi-gear-fill"></i>
          <span className="i18n" data-my="စည်းမျဉ်းသတ်မှတ်ရန်" data-en="စည်းမျဉ်းသတ်မှတ်ရန်">စည်းမျဉ်းသတ်မှတ်ရန်</span>
        </a>
        <span className="results-count" id="paymentsResultsCount"></span>
      </div>

      
      <div className="card table-card" id="paymentsTableCard">
        <table className="table table-hover align-middle mb-0 table-responsive-stack">
          <thead>
            <tr>
              <th style={{ minWidth: "160px" }}>ကြက်မွေးသူ</th>
              <th style={{ minWidth: "120px" }}>ငွေပမာဏ</th>
              <th style={{ minWidth: "120px" }}>ရက်စွဲ</th>
              <th style={{ minWidth: "110px" }}>အခြေအနေ</th>
              <th className="text-end" style={{ minWidth: "150px" }}>လုပ်ဆောင်ချက်</th>
            </tr>
          </thead>
          <tbody id="paymentsTableBody"></tbody>
        </table>
      </div>

      
      <div id="paymentsPagination"></div>
    </main>
  </div>
</div>


<div className="modal fade" id="paymentDetailsModal" tabIndex={-1} aria-hidden="true" style={{ position: "fixed", top: "0", left: "0", width: "100vw", height: "100vh" }}>
  <div className="modal-dialog modal-dialog-centered modal-md">
    <div className="modal-content border-0 shadow-lg rounded-4 overflow-hidden">

      
      <div className="modal-header bg-light py-2 px-3">
        <h6 className="modal-title fw-bold mb-0">
          <i className="bi bi-receipt-cutoff me-1"></i> ငွေပေးချေမှု လွှဲစာအသေးစိတ်
        </h6>
        <button type="button" className="btn-close btn-sm" data-bs-dismiss="modal" aria-label="Close"></button>
      </div>

      
      <div className="modal-body p-3">

        
        <div className="text-center py-1 px-2 mb-2 rounded-2" id="modalStatusBanner">
          <span className="fw-bold small" id="modalStatusText"></span>
        </div>

        
        <div className="row g-2 fs-6 mb-2">
          <div className="col-6">
            <span className="text-muted d-block" style={{ fontSize: "11px" }}>ကြက်မွေးသူ</span>
            <strong id="modalFarmerName" className="text-break small">-</strong>
          </div>
          <div className="col-6">
            <span className="text-muted d-block" style={{ fontSize: "11px" }}>အသုတ် / ကြက်ခြံ</span>
            <strong id="modalBatchName" className="text-break small">-</strong>
          </div>
          <div className="col-6">
            <span className="text-muted d-block" style={{ fontSize: "11px" }}>ငွေပေးချေမှုနည်းလမ်း</span>
            <strong id="modalPaymentMethod" className="text-break small">-</strong>
          </div>
          <div className="col-6">
            <span className="text-muted d-block" style={{ fontSize: "11px" }}>ရက်စွဲ</span>
            <strong id="modalTransactionDate" className="small">-</strong>
          </div>
          
          <div className="col-6">
            <span className="text-muted d-block" style={{ fontSize: "11px" }}>ငွေလွှဲနံပါတ်</span>
            <strong id="modalTransactionLast6" className="small">-</strong>
          </div>
          <div className="col-12 py-1">
            <div className="d-flex justify-content-between align-items-center border-top border-bottom py-1">
              <span className="text-muted small">ပေးချေသည့် ပမာဏ</span>
              <h5 className="fw-bold mb-0" id="modalAmountText" style={{ color: "var(--gold-700)" }}>0 MMK</h5>
            </div>
          </div>
        </div>

        
        <div>
          <div className="border rounded-3 p-1 text-center bg-light">
            <a id="modalSlipImageLink" href="#" target="_blank" rel="noopener">
              <img id="modalSlipImage" src="" className="img-fluid rounded mb-1" style={{ maxHeight: "120px", width: "auto", objectFit: "contain" }} alt="Slip Screenshot" />
            </a>
            <div>
              <a id="modalDownloadBtn" href="#" download={true} className="btn btn-link text-decoration-none py-0" style={{ fontSize: "11px", color: "var(--emerald-700)" }}>
                <i className="bi bi-download me-1"></i> ပြေစာဒေါင်းလုဒ်ဆွဲရန်
              </a>
            </div>
          </div>
        </div>

      </div>

      
      <div className="modal-footer py-2 px-3 flex-nowrap" id="modalActionFooter"></div>

    </div>
  </div>
</div>


<div className="modal fade" id="rejectPaymentModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered">
    <div className="modal-content border-0 shadow">
      <div className="modal-body p-4">
        <div className="modal-icon text-center mb-2"><i className="bi bi-x-circle-fill text-danger fs-1"></i></div>
        <h3 className="h5 mb-2 modal-title text-center">ဤတောင်းဆိုချက်ကို ငြင်းပယ်မှာ သေချာပါသလား?</h3>
        <label className="form-label mt-2">ငြင်းပယ်ရသည့် အကြောင်းရင်း</label>
        <textarea className="form-control" id="rejectPaymentReasonInput" rows={3} placeholder="ဥပမာ - ငွေလွှဲပြေစာ ပမာဏ မှားယွင်းနေခြင်း / အသုတ်အမည် မှားယွင်းနေခြင်း / ပုံဖတ်မရခြင်း"></textarea>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal">
          <span>မလုပ်တော့ပါ</span>
        </button>
        <button type="button" className="btn btn-danger" id="confirmRejectPaymentBtn">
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
  "/admin/assets/js/payments-page.js"
]} />
    </>
  );
}
