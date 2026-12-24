/**
 * Ported from admin/users.jsp — exact legacy markup, styles, and script order.
 */
import type { Metadata } from "next";
import LegacyScripts from "@/components/LegacyScripts";

export const metadata: Metadata = {
  title: "အသုံးပြုသူများ | Broiler Admin",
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
    <a className="nav-link active" href="/admin/users">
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
      
      <h1 className="i18n" data-my="အသုံးပြုသူများ" data-en="အသုံးပြုသူများ">အသုံးပြုသူများ</h1>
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
      <div className="row g-3 mb-3">
        <div className="col-6 col-lg-3">
          <div className="stat-card">
            <div className="stat-icon"><i className="bi bi-people-fill"></i></div>
            <div className="stat-value" id="statTotalUsersCount">&hellip;</div>
            <div className="stat-label i18n" data-my="စုစုပေါင်း အသုံးပြုသူများ" data-en="စုစုပေါင်း အသုံးပြုသူများ">စုစုပေါင်း အသုံးပြုသူများ</div>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="stat-card">
            <div className="stat-icon" style={{ background: "var(--gold-100)", color: "var(--gold-700)" }}><i className="bi bi-star-fill"></i></div>
            <div className="stat-value" id="statPaidUsersCount">&hellip;</div>
            <div className="stat-label i18n" data-my="ငွေပေးဆောင်ထားသူများ" data-en="ငွေပေးဆောင်ထားသူများ">ငွေပေးဆောင်ထားသူများ</div>
          </div>
        </div>
        
        <div className="col-6 col-lg-3">
          <div className="stat-card">
            <div className="stat-icon" style={{ background: "#fef3e2", color: "#b45309" }}><i className="bi bi-exclamation-triangle-fill"></i></div>
            <div className="stat-value" id="statWarnedUsersCount">&hellip;</div>
            <div className="stat-label i18n" data-my="သတိပေးထားသူများ" data-en="သတိပေးထားသူများ">သတိပေးထားသူများ</div>
          </div>
        </div>
        
        <div className="col-6 col-lg-3">
          <div className="stat-card">
            <div className="stat-icon" style={{ background: "#eef0ec", color: "var(--muted)" }}><i className="bi bi-slash-circle-fill"></i></div>
            <div className="stat-value" id="statBannedUsersCount">&hellip;</div>
            <div className="stat-label i18n" data-my="ပိတ်ပင်ခံထားရသူများ" data-en="ပိတ်ပင်ခံထားရသူများ">ပိတ်ပင်ခံထားရသူများ</div>
          </div>
        </div>
      </div>

      <div className="toolbar">
        <div className="filter-tabs" id="userFilterTabs">
          <button className="active" data-filter="all"><span className="i18n" data-my="အားလုံး" data-en="အားလုံး">အားလုံး</span></button>
          <button data-filter="farmer"><span className="i18n" data-my="ကြက်မွေးသူ" data-en="တောင်သူ">ကြက်မွေးသူ</span></button>
          <button data-filter="guest"><span className="i18n" data-my="ကြက်ဝယ်သူ" data-en="ကြက်ဝယ်သူ">ကြက်ဝယ်သူ</span></button>
          <button data-filter="paid"><span className="i18n" data-my="ငွေပေးဆောင်ထားသူ" data-en="ငွေပေးဆောင်ထားသူ">ငွေပေးဆောင်ထားသူ</span></button>
          <button data-filter="warned"><span className="i18n" data-my="သတိပေးထားသည်" data-en="သတိပေးထားသည်">သတိပေးထားသည်</span></button>
          <button data-filter="banned"><span className="i18n" data-my="ပိတ်ပင်ထားသည်" data-en="ပိတ်ပင်ထားသည်">ပိတ်ပင်ထားသည်</span></button>
        </div>
        <div className="search-box">
          <i className="bi bi-search"></i>
          <input type="text" id="userSearchInput" placeholder="အမည် သို့မဟုတ် အီးမေးလ်ဖြင့် ရှာဖွေရန်..." data-my-ph="အမည် သို့မဟုတ် အီးမေးလ်ဖြင့် ရှာဖွေရန်..." data-en-ph="အမည် သို့မဟုတ် အီးမေးလ်ဖြင့် ရှာဖွေရန်..." />
        </div>
        <span className="results-count" id="userResultsCount"></span>
      </div>

      <div className="card table-card" id="usersTableCard">
        <table className="table table-hover align-middle mb-0 table-responsive-stack">
          <thead>
            <tr>
              <th className="i18n" data-my="အသုံးပြုသူ" data-en="အသုံးပြုသူ">အသုံးပြုသူ</th>
              <th className="i18n" data-my="အီးမေးလ်" data-en="အီးမေးလ်">အီးမေးလ်</th>
              <th className="i18n" data-my="အခန်းကဏ္ဍ" data-en="အခန်းကဏ္ဍ">အခန်းကဏ္ဍ</th>
              <th className="i18n" data-my="အခြေအနေ" data-en="အခြေအနေ">အခြေအနေ</th>
              <th className="i18n" data-my="ပါဝင်သည့်ရက်" data-en="ပါဝင်သည့်ရက်">ပါဝင်သည့်ရက်</th>
              <th className="text-end i18n" data-my="လုပ်ဆောင်ချက်" data-en="လုပ်ဆောင်ချက်">လုပ်ဆောင်ချက်</th>
            </tr>
          </thead>
          <tbody id="usersTableBody"></tbody>
        </table>
      </div>

      
      <div id="usersPagination"></div>
    </main>
  </div>
</div>


<div className="modal fade" id="reviewModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered">
    <div className="modal-content modal-accent-gold">
      <div className="modal-body p-4">
        <div className="modal-icon" style={{ background: "var(--gold-100)", color: "var(--gold-700)" }}><i className="bi bi-flag-fill"></i></div>
        <h3 className="h5 mb-2 modal-title i18n" data-my="အကြောင်းအရာ ပြန်လည်စစ်ဆေးခြင်း" data-en="အကြောင်းအရာ ပြန်လည်စစ်ဆေးခြင်း">အကြောင်းအရာ ပြန်လည်စစ်ဆေးခြင်း</h3>
        <p className="mb-2" style={{ fontSize: "12.5px", color: "var(--muted)" }}>
          <span className="i18n" data-my="အသုံးပြုသူ" data-en="အသုံးပြုသူ">အသုံးပြုသူ</span>: <strong id="reviewUserName"></strong>
        </p>
        <div className="p-3" style={{ background: "var(--cream)", borderRadius: "var(--radius-sm)", fontSize: "13px", color: "var(--ink)" }} id="reviewContent"></div>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal">
          <span className="i18n" data-my="ပိတ်မည်" data-en="ပိတ်မည်">ပိတ်မည်</span>
        </button>
        <button type="button" className="btn btn-outline" id="clearFlagBtn">
          <i className="bi bi-check-circle"></i>
          <span className="i18n" data-my="အမှတ်အသားဖယ်ရှားမည်" data-en="အမှတ်အသားဖယ်ရှားမည်">အမှတ်အသားဖယ်ရှားမည်</span>
        </button>
        <button type="button" className="btn btn-danger" id="banFromReviewBtn">
          <i className="bi bi-slash-circle"></i>
          <span className="i18n" data-my="အကောင့်ပိတ်မည်" data-en="အကောင့်ပိတ်မည်">အကောင့်ပိတ်မည်</span>
        </button>
      </div>
    </div>
  </div>
</div>


<div className="modal fade" id="warnModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered">
    <div className="modal-content modal-accent-gold">
      <div className="modal-body p-4">
        <div className="modal-icon" style={{ background: "var(--gold-100)", color: "var(--gold-700)" }}><i className="bi bi-exclamation-triangle-fill"></i></div>
        <h3 className="h5 mb-2 modal-title i18n" data-my="အသုံးပြုသူကို သတိပေးမည်" data-en="အသုံးပြုသူကို သတိပေးမည်">အသုံးပြုသူကို သတိပေးမည်</h3>
        <p className="mb-2" style={{ fontSize: "12.5px", color: "var(--muted)" }}>
          <span className="i18n" data-my="အသုံးပြုသူ" data-en="အသုံးပြုသူ">အသုံးပြုသူ</span>: <strong id="warnUserName"></strong>
        </p>
        <textarea className="form-control" id="warnReasonInput" rows={3} placeholder="သတိပေးရသည့် အကြောင်းအရင်း..." data-my-ph="သတိပေးရသည့် အကြောင်းအရင်း..." data-en-ph="Reason for this warning..."></textarea>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal">
          <span className="i18n" data-my="ပိတ်မည်" data-en="ပိတ်မည်">ပိတ်မည်</span>
        </button>
        <button type="button" className="btn btn-gold" id="submitWarnBtn">
          <i className="bi bi-exclamation-triangle"></i>
          <span className="i18n" data-my="သတိပေးမည်" data-en="သတိပေးမည်">သတိပေးမည်</span>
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
  "/admin/assets/js/users-page.js"
]} />
    </>
  );
}
