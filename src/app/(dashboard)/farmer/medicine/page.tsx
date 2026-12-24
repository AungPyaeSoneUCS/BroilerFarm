/**
 * Ported from farmer/medicine-schedule.jsp — exact legacy markup, styles, and script order.
 */
import type { Metadata } from "next";
import LegacyScripts from "@/components/LegacyScripts";

export const metadata: Metadata = {
  title: "ဆေးတိုက်ချိန် အသိပေးချက် | Broiler Farming System",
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
    <a className="nav-link active" href="/farmer/medicine" style={{ position: "relative" }}>
      <i className="bi bi-capsule"></i>
      <span>ဆေးတိုက်ချိန် အသိပေးချက်</span>
      <span id="medicineScheduleNavBell" title="ယနေ့အတွက် ဆေးဝါး/မှတ်တမ်း ဆောင်ရွက်ရန်ရှိသည်" style={{ display: "none", position: "absolute", top: "5px", right: "8px", background: "#f59e0b", color: "#fff", borderRadius: "50%", minWidth: "16px", height: "16px", padding: "0 4px", alignItems: "center", justifyContent: "center", fontSize: "9px", lineHeight: "1", boxShadow: "0 1px 3px rgba(0,0,0,0.3)" }}>
        <i className="bi bi-bell-fill"></i>
      </span>
    </a>
    <a className="nav-link " href="/farmer/marketplace">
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
      <h1>ဆေးတိုက်ချိန် အသိပေးချက်</h1>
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


    <main className="content" id="medicineScheduleContent">

      
      <h3 className="h5 mb-3">လက်ရှိ လည်ပတ်နေသော ကြက်ခြံများ</h3>
      <div className="farm-carousel mb-4">
        <button type="button" className="carousel-arrow" id="farmPrevBtn" aria-label="ရှေ့သို့">
          <i className="bi bi-chevron-left"></i>
        </button>
        <div className="farm-track" id="farmCardsGrid">
          <div className="card text-center" style={{ padding: "30px", color: "var(--muted)", flex: "1" }}>
            <span>တင်နေသည်...</span>
          </div>
        </div>
        <button type="button" className="carousel-arrow" id="farmNextBtn" aria-label="နောက်သို့">
          <i className="bi bi-chevron-right"></i>
        </button>
      </div>

      
      <div id="farmWorkspace" style={{ display: "none" }}>

        
        <div className="sub-action-bar">
          <button type="button" className="btn btn-gold sub-action-btn" id="btnGotoMedicine">
            <i className="bi bi-capsule"></i>
            <span>ဆေးတိုက်ချိန်အသိပေးချက်</span>
            <span className="section-bell" id="medicineBell"><i className="bi bi-bell-fill"></i></span>
          </button>
          <button type="button" className="btn btn-outline sub-action-btn" id="btnGotoMortality">
            <i className="bi bi-clipboard2-x"></i>
            <span>ကြက်သေဆုံးမှု မှတ်တမ်း</span>
            <span className="section-bell" id="mortalityBell"><i className="bi bi-bell-fill"></i></span>
          </button>
        </div>

        
        <div className="reminder-card mb-4" id="medicineSection" style={{ display: "none" }}>
          <button type="button" className="btn btn-ghost btn-sm reminder-history" id="medicineHistoryBtn">
            <i className="bi bi-clock-history"></i>
            <span>မှတ်တမ်း</span>
          </button>
          <div className="reminder-title">ဆေးတိုက်ချိန်အသိပေးချက်</div>
          <div id="medicineInstruction" className="reminder-body" style={{ fontWeight: "600" }}>
            <span style={{ color: "var(--muted)" }}>တင်နေသည်...</span>
          </div>

          <div id="medicineList"></div>

          <div id="medicineBasis" className="reminder-sub"></div>
          <button type="button" className="btn btn-gold btn-pill" id="medicineDoneBtn">
            <i className="bi bi-check-lg"></i>
            <span>လုပ်ဆောင်ပြီး</span>
          </button>
        </div>

        
        <div className="reminder-card mb-4" id="mortalitySection" style={{ display: "none" }}>
          <button type="button" className="btn btn-ghost btn-sm reminder-history" id="mortalityHistoryBtn">
            <i className="bi bi-clock-history"></i>
            <span>မှတ်တမ်း</span>
          </button>
          <div className="reminder-title">ကြက်သေဆုံးမှု မှတ်တမ်း</div>
          <div className="reminder-fields">
            <div className="mb-3">
              <label className="form-label">သေဆုံးသည့် ကြက်အရေအတွက်</label>
              <input type="text" inputMode="numeric" data-my-digits-input={true} className="form-control" id="mortalityInput" placeholder="0" />
            </div>
            <div className="mb-2">
              <label className="form-label">လက်ကျန် ကြက်အရေအတွက်</label>
              <input type="text" className="form-control" id="remainingInput" readOnly disabled />
            </div>
            <div style={{ fontSize: "12px", color: "var(--muted)", marginTop: "6px" }}>
              <i className="bi bi-info-circle"></i>
              ယနေ့ မှတ်တမ်းတင်သော သေဆုံးမှုသည် မနက်ဖြန် ဆေးပမာဏကို ပြောင်းလဲစေပါမည်။
            </div>
          </div>
          <button type="button" className="btn btn-gold btn-pill" id="mortalitySaveBtn">
            <i className="bi bi-save"></i>
            <span>မှတ်တမ်းတင်မည်</span>
          </button>
        </div>

      </div>
    </main>
  </div>
</div>


<div className="modal fade" id="medicineHistoryModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered modal-dialog-scrollable">
    <div className="modal-content">
      <div className="modal-body p-4">
        <h3 className="h5 mb-3">ဆေးတိုက်ချိန် မှတ်တမ်း</h3>
        <div style={{ overflowX: "auto" }}>
          <table className="table table-hover align-middle mb-0">
            <thead><tr><th>ရက်စွဲ</th><th>အခြေအနေ</th></tr></thead>
            <tbody id="medicineHistoryBody"></tbody>
          </table>
        </div>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal"><span>ပိတ်မည်</span></button>
      </div>
    </div>
  </div>
</div>


<div className="modal fade" id="mortalityHistoryModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered modal-dialog-scrollable">
    <div className="modal-content">
      <div className="modal-body p-4">
        <h3 className="h5 mb-3">ကြက်သေဆုံးမှု မှတ်တမ်း</h3>
        <div style={{ overflowX: "auto" }}>
          <table className="table table-hover align-middle mb-0">
            <thead><tr><th>ရက်စွဲ</th><th>သေဆုံး</th><th>လက်ကျန်</th></tr></thead>
            <tbody id="mortalityHistoryBody"></tbody>
          </table>
        </div>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal"><span>ပိတ်မည်</span></button>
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
  "/farmer/assets/js/medicine-schedule-page.js"
]} />
    </>
  );
}
