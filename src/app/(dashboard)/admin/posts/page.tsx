/**
 * Ported from admin/posts.jsp — exact legacy markup, styles, and script order.
 */
import type { Metadata } from "next";
import LegacyScripts from "@/components/LegacyScripts";

export const metadata: Metadata = {
  title: "အသုံးပြုသူများ၏ ပို့စ်များ | Broiler Admin",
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
    
    
    <a className="nav-link active" href="/admin/posts" style={{ position: "relative" }}>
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
      
      <h1 className="i18n" data-my="အသုံးပြုသူများ၏ ပို့စ်များ" data-en="အသုံးပြုသူများ၏ ပို့စ်များ">အသုံးပြုသူများ၏ ပို့စ်များ</h1>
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
        
        <div className="filter-tabs" id="filterTabs">
          <button className="active" data-filter="all">
            <span>အားလုံး</span>
          </button>
          <button data-filter="sale">
            <span>အရောင်းပိုစ့်များ</span>
          </button>
          <button data-filter="request">
            <span>အဝယ်ပိုစ့်များ</span>
          </button>
          <button data-filter="PENDING">
            <span>ဆိုင်းငံ့</span>
          </button>
          <button data-filter="APPROVED">
            <span>အတည်ပြု</span>
          </button>
          <button data-filter="REJECTED">
            <span>ငြင်းပယ်</span>
          </button>
        </div>
        <div className="search-box">
          <i className="bi bi-search"></i>
          <input type="text" id="searchInput" placeholder="အမည်ဖြင့် ရှာဖွေရန်..." />
        </div>
        <span className="results-count" id="resultsCount"></span>
      </div>

      <section className="posts-feed" id="postsFeed"></section>

      
      <div id="postsPagination"></div>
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
        
        <div id="postDetailFields" className="mt-3"></div>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal">
          <span>ပိတ်မည်</span>
        </button>
      </div>
    </div>
  </div>
</div>


<div className="modal fade" id="rejectPostModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered">
    <div className="modal-content border-0 shadow">
      <div className="modal-body p-4">
        <div className="modal-icon text-center mb-2"><i className="bi bi-x-circle-fill text-danger fs-1"></i></div>
        <h3 className="h5 mb-2 modal-title text-center">ဤပို့စ်ကို ငြင်းပယ်မှာ သေချာပါသလား?</h3>
        <label className="form-label mt-2">ငြင်းပယ်ရသည့် အကြောင်းရင်း (ချန်ထားနိုင်သည်)</label>
        <textarea className="form-control" id="rejectPostReasonInput" rows={3} placeholder="ဥပမာ - ပုံမပါခြင်း / ဈေးနှုန်း မပြည့်စုံခြင်း"></textarea>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal">
          <span>မလုပ်တော့ပါ</span>
        </button>
        <button type="button" className="btn btn-danger" id="confirmRejectPostBtn">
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
  "/admin/assets/js/posts-page.js"
]} />
    </>
  );
}
