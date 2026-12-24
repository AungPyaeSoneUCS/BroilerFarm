/**
 * Ported from admin/profile.jsp — exact legacy markup, styles, and script order.
 */
import type { Metadata } from "next";
import LegacyScripts from "@/components/LegacyScripts";

export const metadata: Metadata = {
  title: "ကျွန်ုပ်၏ပရိုဖိုင် | Broiler Admin",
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
    <a className="nav-link active" href="/admin/profile">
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
      
      <h1 className="i18n" data-my="ပရိုဖိုင်" data-en="ပရိုဖိုင်">ပရိုဖိုင်</h1>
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
      <div className="row g-3">
        <div className="col-lg-4">
          <div className="card text-center" style={{ padding: "30px 22px" }}>
            <div id="profileAvatar" className="mx-auto mb-3" style={{ width: "96px", height: "96px", borderRadius: "50%", background: "linear-gradient(135deg,var(--emerald-600),var(--emerald-900))", color: "var(--gold-300,var(--gold-400))", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "34px", fontWeight: "700", border: "3px solid var(--gold-500)", overflow: "hidden" }}>SA</div>
            <h3 id="profileFullName" className="h5 mb-0">Super Admin</h3>
            <p id="profileEmail" style={{ fontSize: "12.5px", color: "var(--muted)" }} className="mb-3">admin@gmail.com</p>
            <span id="profileRole" className="badge badge-gold mx-auto" style={{ width: "fit-content" }}>ADMIN</span>
            <input type="file" id="photoInput" accept=".jpg,.jpeg,.png" style={{ display: "none" }} />
            <button type="button" id="changePhotoBtn" className="btn btn-outline mt-4">
              <i className="bi bi-image"></i>
              <span className="i18n" data-my="ပုံပြောင်းရန်">ပုံပြောင်းရန်</span>
            </button>
          </div>
        </div>

        <div className="col-lg-8">
          <div className="card" style={{ padding: "26px" }}>
            <div className="section-heading">
              <h2 className="i18n" data-my="အကောင့်အချက်အလက်များ">အကောင့်အချက်အလက်များ</h2>
            </div>
            <form id="profileForm">
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label i18n" data-my="အမည်အပြည့်အစုံ">အမည်အပြည့်အစုံ</label>
                  <input type="text" className="form-control" id="fullNameInput" defaultValue="Super Admin" />
                </div>
                <div className="col-md-6">
                  <label className="form-label i18n" data-my="အသုံးပြုသူအမည်">အသုံးပြုသူအမည်</label>
                  <input type="text" className="form-control" id="usernameInput" defaultValue="admin" readOnly />
                </div>
                <div className="col-md-6">
                  <label className="form-label i18n" data-my="အီးမေးလ်">အီးမေးလ်</label>
                  <input type="email" className="form-control" id="emailInput" defaultValue="admin@gmail.com" readOnly />
                </div>
                <div className="col-md-6">
                  <label className="form-label i18n" data-my="ဖုန်းနံပါတ်">ဖုန်းနံပါတ်</label>
                  
                  <input type="text" inputMode="numeric" data-my-digits-input={true} className="form-control" id="phoneInput" />
                </div>
              </div>

              <hr style={{ borderColor: "var(--line)", margin: "26px 0" }} />

              <div className="section-heading">
                <h2 className="i18n" data-my="စကားဝှက် ပြောင်းလဲရန်">စကားဝှက် ပြောင်းလဲရန်</h2>
              </div>
              <div className="row g-3">
                <div className="col-md-4">
                  <label className="form-label i18n" data-my="လက်ရှိစကားဝှက်">လက်ရှိစကားဝှက်</label>
                  <input type="password" className="form-control" id="currentPasswordInput" placeholder="••••••••" />
                </div>
                <div className="col-md-4">
                  <label className="form-label i18n" data-my="စကားဝှက်အသစ်">စကားဝှက်အသစ်</label>
                  <input type="password" className="form-control" id="newPasswordInput" placeholder="••••••••" />
                </div>
                <div className="col-md-4">
                  <label className="form-label i18n" data-my="အတည်ပြုပါ">အတည်ပြုပါ</label>
                  <input type="password" className="form-control" id="confirmPasswordInput" placeholder="••••••••" />
                </div>
              </div>

              <div className="mt-4 d-flex justify-content-end gap-2">
                <button type="button" id="cancelBtn" className="btn btn-ghost i18n" data-my="မလုပ်တော့ပါ">မလုပ်တော့ပါ</button>
                <button type="submit" id="saveChangesBtn" className="btn btn-gold">
                  <i className="bi bi-check-lg"></i>
                  <span className="i18n" data-my="အပြောင်းအလဲများ သိမ်းမည်">အပြောင်းအလဲများ သိမ်းမည်</span>
                </button>
              </div>
            </form>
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
  "/admin/assets/js/profile-page.js"
]} />
    </>
  );
}
