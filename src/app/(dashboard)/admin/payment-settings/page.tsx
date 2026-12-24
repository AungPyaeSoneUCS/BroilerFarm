/**
 * Ported from admin/payment-settings.jsp — exact legacy markup, styles, and script order.
 */
import type { Metadata } from "next";
import LegacyScripts from "@/components/LegacyScripts";

export const metadata: Metadata = {
  title: "ငွေပေးချေမှု စည်းမျဉ်းများ | Broiler Admin",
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
      
      <h1 className="i18n" data-my="ငွေပေးချေမှု စည်းမျဉ်းများ" data-en="ငွေပေးချေမှု စည်းမျဉ်းများ">ငွေပေးချေမှု စည်းမျဉ်းများ</h1>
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
      <a href="/admin/payments" className="btn btn-outline mb-3">
        <i className="bi bi-arrow-left"></i>
        <span className="i18n" data-my="ငွေပေးချေမှုများသို့ ပြန်သွားရန်">ငွေပေးချေမှုများသို့ ပြန်သွားရန်</span>
      </a>

      
      <div className="card p-4 mb-4">
        <div className="d-flex justify-content-between align-items-center mb-2">
          <h3 className="h5 mb-0 i18n" data-my="Premium အခကြေးငွေ (ကြက်အရေအတွက်အလိုက်)">Premium အခကြေးငွေ (ကြက်အရေအတွက်အလိုက်)</h3>
          <button className="btn btn-gold btn-sm" id="addTierBtn">
            <i className="bi bi-plus-lg"></i>
            <span className="i18n" data-my="အပိုင်းအခြားထည့်ရန်">အပိုင်းအခြားထည့်ရန်</span>
          </button>
        </div>

        <div className="card" style={{ padding: "6px 4px", overflowX: "auto", marginBottom: "16px" }}>
          <table className="table table-hover align-middle mb-0 table-responsive-stack">
            <thead>
              <tr>
                <th className="i18n" data-my="အနည်းဆုံးကြက်အရေအတွက်">အနည်းဆုံးကြက်အရေအတွက်</th>
                <th className="i18n" data-my="အများဆုံးကြက်အရေအတွက်">အများဆုံးကြက်အရေအတွက်</th>
                <th className="i18n" data-my="အခကြေးငွေ">အခကြေးငွေ</th>
                <th className="text-end i18n" data-my="လုပ်ဆောင်ချက်">လုပ်ဆောင်ချက်</th>
              </tr>
            </thead>
            <tbody id="feeTiersTableBody">
              <tr><td colSpan={4} className="text-center" style={{ padding: "24px", color: "var(--muted)" }}>တင်နေသည်...</td></tr>
            </tbody>
          </table>
        </div>

        <details>
          <summary style={{ cursor: "pointer", fontSize: "12.5px", fontWeight: "600", color: "var(--gold-700)" }}>
            <span className="i18n" data-my="အစုလိုက် ကူးထည့်ရန် (လက်ရှိဇယားကို အစားထိုးမည်)">အစုလိုက် ကူးထည့်ရန် (လက်ရှိဇယားကို အစားထိုးမည်)</span>
          </summary>
          <div className="mt-2">
            <p className="mb-2" style={{ fontSize: "12.5px", color: "var(--muted)" }}>
              တစ်ကြောင်းလျှင် အပိုင်းအခြားတစ်ခု - ပုံစံမှာ အနည်းဆုံးအရေအတွက်-အများဆုံးအရေအတွက်=အခကြေးငွေ ဖြစ်ပါသည်
            </p>
            <textarea className="form-control" id="feeTiersBulkInput" rows={5} placeholder="၀-၅၀၀=၁၅၀၀၀&amp;#10;၅၀၁-၁၀၀၀=၂၅၀၀၀&amp;#10;၁၀၀၁-၅၀၀၀=၄၀၀၀၀"></textarea>
            <button className="btn btn-outline mt-2" id="importTiersBtn">
              <i className="bi bi-upload"></i>
              <span className="i18n" data-my="အစားထိုးသွင်းမည်">အစားထိုးသွင်းမည်</span>
            </button>
          </div>
        </details>
      </div>

      
      <div className="card p-4">
        <div className="d-flex justify-content-between align-items-center mb-2">
          <div>
            <h3 className="h5 mb-1 i18n" data-my="ငွေပေးချေမှုနည်းလမ်းများ">ငွေပေးချေမှုနည်းလမ်းများ</h3>

          </div>
          <button className="btn btn-gold btn-sm" id="addChannelBtn">
            <i className="bi bi-plus-lg"></i>
            <span className="i18n" data-my="နည်းလမ်းအသစ်ထည့်ရန်">နည်းလမ်းအသစ်ထည့်ရန်</span>
          </button>
        </div>

        <div className="card" style={{ padding: "6px 4px", overflowX: "auto" }}>
          <table className="table table-hover align-middle mb-0 table-responsive-stack">
            <thead>
              <tr>
                <th className="i18n" data-my="နည်းလမ်းအမည်">ငွေပေးချေမှုနည်းလမ်း</th>
                <th className="i18n" data-my="ဖုန်းနံပါတ်">ဖုန်းနံပါတ်</th>
                <th className="i18n" data-my="အသုံးပြုနေသည်">အသုံးပြုနေသည်</th>
                <th className="text-end i18n" data-my="လုပ်ဆောင်ချက်">လုပ်ဆောင်ချက်</th>
              </tr>
            </thead>
            <tbody id="channelsTableBody">
              <tr><td colSpan={4} className="text-center" style={{ padding: "24px", color: "var(--muted)" }}>တင်နေသည်...</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </main>
  </div>
</div>


<div className="modal fade" id="tierModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered">
    <div className="modal-content modal-accent-gold">
      <div className="modal-body p-4">
        <h3 className="h5 mb-3" id="tierModalTitle">အပိုင်းအခြားထည့်ရန်</h3>
        <form id="tierForm">
          <input type="hidden" id="tierIdInput" />
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label i18n" data-my="အနည်းဆုံး">အနည်းဆုံး</label>
              <input type="text" inputMode="numeric" data-my-digits-input={true} className="form-control myanmar-num-input" id="tierMinInput" required />
            </div>
            <div className="col-md-6">
              <label className="form-label i18n" data-my="အများဆုံး">အများဆုံး</label>
              <input type="text" inputMode="numeric" data-my-digits-input={true} className="form-control myanmar-num-input" id="tierMaxInput" required />
            </div>
            <div className="col-md-12">
              <label className="form-label i18n" data-my="အခကြေးငွေ">အခကြေးငွေ</label>
              <input type="text" inputMode="decimal" data-my-digits-input={true} className="form-control myanmar-num-input" id="tierFeeInput" required />
            </div>
          </div>
        </form>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal">
          <span className="i18n" data-my="မလုပ်တော့ပါ">မလုပ်တော့ပါ</span>
        </button>
        <button type="button" className="btn btn-gold" id="saveTierBtn">
          <i className="bi bi-check-lg"></i>
          <span className="i18n" data-my="သိမ်းမည်">သိမ်းမည်</span>
        </button>
      </div>
    </div>
  </div>
</div>


<div className="modal fade" id="deleteTierModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered">
    <div className="modal-content">
      <div className="modal-body p-4">
        <div className="modal-icon"><i className="bi bi-exclamation-triangle-fill"></i></div>
        <h3 className="h5 mb-2 modal-title i18n" data-my="ဤအပိုင်းအခြားကို ဖျက်မှာ သေချာပါသလား?">ဤအပိုင်းအခြားကို ဖျက်မှာ သေချာပါသလား?</h3>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal">
          <span className="i18n" data-my="မဖျက်ပါ">မဖျက်ပါ</span>
        </button>
        <button type="button" className="btn btn-danger" id="confirmDeleteTier">
          <i className="bi bi-trash-fill"></i>
          <span className="i18n" data-my="ဖျက်မည်">ဖျက်မည်</span>
        </button>
      </div>
    </div>
  </div>
</div>


<div className="modal fade" id="channelModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered">
    <div className="modal-content modal-accent-gold">
      <div className="modal-body p-4">
        <h3 className="h5 mb-3" id="channelModalTitle">နည်းလမ်းအသစ်ထည့်ရန်</h3>
        <form id="channelForm">
          <input type="hidden" id="channelIdInput" />
          <div className="row g-3">
            <div className="col-md-12">
              <label className="form-label i18n" data-my="နည်းလမ်းအမည်">နည်းလမ်းအမည်</label>
              <input type="text" className="form-control" id="channelMethodNameInput" placeholder="WaveMoney" required />
            </div>
            <div className="col-md-12">
              <label className="form-label i18n" data-my="ဖုန်းနံပါတ်">ဖုန်းနံပါတ်</label>
              
              <input type="text" inputMode="numeric" data-my-digits-input={true} className="form-control myanmar-num-input" id="channelPhoneNumberInput" placeholder="09xxxxxxxxx" required />
            </div>
            
            <div className="col-md-12">
              <div className="form-check">
                <input type="checkbox" className="form-check-input" id="channelActiveInput" defaultChecked />
                <label className="form-check-label i18n" htmlFor="channelActiveInput" data-my="အသုံးပြုနေသည်">အသုံးပြုနေသည်</label>
              </div>
            </div>
          </div>
        </form>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal">
          <span className="i18n" data-my="မလုပ်တော့ပါ">မလုပ်တော့ပါ</span>
        </button>
        <button type="button" className="btn btn-gold" id="saveChannelBtn">
          <i className="bi bi-check-lg"></i>
          <span className="i18n" data-my="သိမ်းမည်">သိမ်းမည်</span>
        </button>
      </div>
    </div>
  </div>
</div>


<div className="modal fade" id="deleteChannelModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered">
    <div className="modal-content">
      <div className="modal-body p-4">
        <div className="modal-icon"><i className="bi bi-exclamation-triangle-fill"></i></div>
        <h3 className="h5 mb-2 modal-title i18n" data-my="ဤနည်းလမ်းကို ဖျက်မှာ သေချာပါသလား?">ဤနည်းလမ်းကို ဖျက်မှာ သေချာပါသလား?</h3>
        <p className="mb-0 i18n" style={{ fontSize: "13.5px", color: "var(--muted)" }} data-my="ယခင် ငွေပေးချေမှုများ၏ မှတ်တမ်းများကို မထိခိုက်ပါ။">
          ယခင် ငွေပေးချေမှုများ၏ မှတ်တမ်းများကို မထိခိုက်ပါ။
        </p>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal">
          <span className="i18n" data-my="မဖျက်ပါ">မဖျက်ပါ</span>
        </button>
        <button type="button" className="btn btn-danger" id="confirmDeleteChannel">
          <i className="bi bi-trash-fill"></i>
          <span className="i18n" data-my="ဖျက်မည်">ဖျက်မည်</span>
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
  "/admin/assets/js/payment-settings-page.js"
]} />
    </>
  );
}
