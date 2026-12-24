/**
 * Ported from farmer/farm-management.jsp — exact legacy markup, styles, and script order.
 */
import type { Metadata } from "next";
import LegacyScripts from "@/components/LegacyScripts";

export const metadata: Metadata = {
  title: "Farm Management | Broiler Farming System",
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
    
    <a className="nav-link active" href="/farmer/farm-management" style={{ position: "relative" }}>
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
      <h1>ကြက်ခြံစီမံခန့်ခွဲမှု</h1>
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
        <div className="filter-tabs" id="farmManagementTabs">
          <button type="button" data-tab="batches" className="active">
            <i className="bi bi-clipboard2-pulse"></i>
            <span>မိမိ၏ကြက်ခြံများ</span>
          </button>
          <button type="button" data-tab="payment">
            <i className="bi bi-cash-coin"></i>
            <span>ငွေပေးချေမှု</span>
          </button>
          <button type="button" data-tab="estimate">
            <i className="bi bi-cash-stack"></i>
            <span>ကုန်ကျစရိတ် ခန့်မှန်းရန်</span>
          </button>
          <button type="button" data-tab="profit">
            <i className="bi bi-graph-up-arrow"></i>
            <span>အမြတ်ငွေတွက်ချက်ရန်</span>
          </button>
        </div>
      </div>

      



<div className="farm-mgmt-pane" data-pane="batches">
  <div className="stats-grid mb-4" id="batchStatsGrid">
    <div className="stat-card">
      <div className="stat-icon"><i className="bi bi-clipboard2-pulse"></i></div>
      <div className="stat-value" id="statTotalBatches">-</div>
      <div className="stat-label">ကြက်ခြံ စုစုပေါင်း</div>
    </div>
    <div className="stat-card">
      <div className="stat-icon"><i className="bi bi-play-circle"></i></div>
      <div className="stat-value" id="statRunningBatches">-</div>
      <div className="stat-label">လက်ရှိလည်ပတ်နေသည်</div>
    </div>
    <div className="stat-card">
      <div className="stat-icon"><i className="bi bi-hourglass-split"></i></div>
      <div className="stat-value" id="statAwaitingBatches">-</div>
      <div className="stat-label">အတည်ပြုရန်စောင့်ဆိုင်း</div>
    </div>
    <div className="stat-card">
      <div className="stat-icon"><i className="bi bi-check2-circle"></i></div>
      <div className="stat-value" id="statFinishedBatches">-</div>
      <div className="stat-label">ပြီးဆုံးသည်</div>
    </div>
  </div>

  <div className="d-flex justify-content-between align-items-center mb-3" id="farmsListHeader">
    <h3 className="h5 mb-0">ကြက်ခြံ စာရင်း</h3>
    <button className="btn btn-gold" id="addBatchBtn">
      <i className="bi bi-plus-lg"></i>
      <span>ကြက်ခြံ အသစ်</span>
    </button>
  </div>
  <div className="row g-3" id="batchesGrid">
    <div className="col-12 card text-center" style={{ padding: "30px", color: "var(--muted)" }}>
      <span>တင်နေသည်...</span>
    </div>
  </div>

  
  <div id="farmsPagination"></div>
</div>


<div className="modal fade" id="batchModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered">
    <div className="modal-content modal-accent-gold">
      <div className="modal-body p-4">
        <h3 className="h5 mb-3">ကြက်ခြံ အသစ်</h3>
        <form id="batchForm">
          <div className="row g-3">

            
            <div className="col-md-12">
              <label className="form-label" htmlFor="batchLicenseSelect">
                မွေးမြူရေး လိုင်စင် <span className="text-danger">*</span>
              </label>
              <select className="form-select" id="batchLicenseSelect"></select>

              
              <div className="form-text" id="batchLicenseHint"></div>

              
              <div id="batchLicenseNotice" style={{ display: "none" }}></div>
            </div>

            <div className="col-md-12">
              <label className="form-label">ကြက်ခြံနာမည်</label>
              <input type="text" className="form-control" id="batchNameInput" placeholder="Coop A" />
            </div>
            
            <div className="col-md-12">
              <label className="form-label">ကြက်ခြံ၏ တည်နေရာ လိပ်စာ</label>
              <input type="text" className="form-control" id="batchAddressInput" placeholder="ဥပမာ - အမှတ်(၁၂၃)၊ ..." />
              <div className="form-text">
                လိုင်စင်တွင် မှတ်ပုံတင်ထားသော လိပ်စာကို အလိုအလျောက် ဖြည့်ပေးပါမည် (လိုအပ်ပါက ပြင်ဆင်နိုင်ပါသည်)။
                ရောင်းရန်ပို့စ်အသစ် တင်သည့်အခါလည်း ဤလိပ်စာကို အလိုအလျောက် ထပ်မံ ဖြည့်ပေးပါမည်။
              </div>
            </div>
            <div className="col-md-12">
              <label className="form-label">မွေးမယ့် ကြက်အရေအတွက်</label>
              
              <input type="text" inputMode="numeric" data-my-digits-input={true} maxLength={7} autoComplete="off" className="form-control" id="batchChickenCountInput" />
              <div className="form-text">
                အနည်းဆုံး ကြက် ၁၀၀ ကောင်မှ စတင် မွေးမြူနိုင်ပါသည်။
              </div>
            </div>
            <div className="col-md-12">
              <label className="form-label">Batch နံပါတ်</label>
              
              <input type="text" inputMode="numeric" data-my-digits-input={true} className="form-control" id="batchNumberDisplay" defaultValue="1" readOnly disabled />
            </div>
          </div>
        </form>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal">
          <span>မလုပ်တော့ပါ</span>
        </button>
        <button type="button" className="btn btn-gold" id="saveBatchBtn">
          <i className="bi bi-check-lg"></i>
          <span>ဖန်တီးမည်</span>
        </button>
      </div>
    </div>
  </div>
</div>


<div className="modal fade" id="stopBatchModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered">
    <div className="modal-content">
      <div className="modal-body p-4 text-center">
        <div className="modal-icon"><i className="bi bi-stop-circle"></i></div>
        <h3 className="h5 mb-2">စနစ်ကို ရပ်ဆိုင်းမည်</h3>
        <p>ဤ စနစ် ကို ပြီးဆုံးအောင် အောင်မြင်စွာ ပြီးဆုံးကြောင်း သတ်မှတ်လိုပါသလား၊ သို့မဟုတ် ပယ်ဖျက်လိုပါသလား။</p>
      </div>
      <div className="modal-footer justify-content-center">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal">
          <span>မလုပ်တော့ပါ</span>
        </button>
        <button type="button" className="btn btn-gold" id="confirmCompleteBatchBtn">
          <i className="bi bi-check-lg"></i>
          <span>ပြီးစီးကြောင်းသတ်မှတ်မည်</span>
        </button>
      </div>
    </div>
  </div>
</div>


<div className="modal fade" id="arrivalCareModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered">
    <div className="modal-content modal-accent-gold">
      <div className="modal-body p-4 text-center">
        <div className="modal-icon"><i className="bi bi-droplet-fill"></i></div>
        <h3 className="h5 mb-2">Batch စတင်ပြီးပါပြီ</h3>
        <p style={{ fontSize: "15px" }}>ကြက်များအား ရောက်ပြီးပြီးချင်း ၁ နာရီ အကြာတွင် ရေတိုက်ပေးပါ။</p>
      </div>
      <div className="modal-footer justify-content-center">
        <button type="button" className="btn btn-gold" data-bs-dismiss="modal">
          <i className="bi bi-check-lg"></i>
          <span>နားလည်ပါပြီ</span>
        </button>
      </div>
    </div>
  </div>
</div>

      



<div className="farm-mgmt-pane" data-pane="payment" id="premiumContent" style={{ display: "none" }}>
  <h3 className="h5 mb-3">ကျွန်ုပ်၏ ငွေပေးချေမှု တောင်းဆိုချက်များ</h3>

  <div className="card" style={{ padding: "6px 4px", overflowX: "auto" }}>
    <table className="table table-hover align-middle mb-0">
      <thead>
        <tr>
          <th>Batch</th>
          <th>အမျိုးအစား</th>
          <th>ငွေပေးချေမှုနည်းလမ်း</th>
          <th>ငွေလွှဲနံပါတ်</th>
          <th>ဓာတ်ပုံ</th>
          <th>အခြေအနေ</th>
          <th>တင်ပြသည့်ရက်</th>
          <th></th>
        </tr>
      </thead>
      <tbody id="paymentRequestsTableBody">
        <tr>
          <td colSpan={8} className="text-center" style={{ padding: "30px", color: "var(--muted)" }}>
            <span>တင်နေသည်...</span>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</div>

      



<div className="farm-mgmt-pane" data-pane="estimate" style={{ display: "none" }}>

  <div className="card mb-4" style={{ padding: "20px" }}>
    <div id="estimateFormAlert" className="login-alert" style={{ display: "none", marginBottom: "14px" }}>
      <i className="bi bi-exclamation-triangle-fill"></i><span></span>
    </div>
    <div className="row g-3">
      <div className="col-md-6">
        <label className="form-label">ကြက်ခြံ ရွေးပါ</label>
        <select className="form-select" id="estimateBatchSelect"></select>
        <div id="estimateNoBatchNotice" className="empty-state" style={{ display: "none" }}>
          <i className="bi bi-clipboard2-pulse"></i>
          <p>လက်ရှိလည်ပတ်နေသော ကြက်ခြံ မရှိသေးပါ။</p>
        </div>
      </div>
    </div>
  </div>

  
  <div className="card mb-4" id="estimateFeedingGuideCard" style={{ padding: "20px" }}>
    <div className="d-flex align-items-center mb-3" style={{ gap: "10px" }}>
      <i className="bi bi-info-circle-fill" style={{ fontSize: "20px", color: "var(--emerald-700)" }}></i>
      <h2 className="h5 mb-0">အစာကျွေးရန် လမ်းညွှန်</h2>
    </div>

    <div className="row g-3">
      <div className="col-md-4">
        <div style={{ height: "100%", padding: "14px 16px", borderLeft: "4px solid var(--emerald-700)", background: "rgba(0,0,0,.02)", borderRadius: "6px" }}>
          <div style={{ fontSize: "11.5px", fontWeight: "700", color: "var(--emerald-700)", letterSpacing: ".3px", marginBottom: "6px" }}>
            ကြက်ပေါက်စ အစာ
          </div>
          <div style={{ fontSize: "13px", color: "var(--ink)", lineHeight: "1.75" }}>
            စရောက်တဲ့ နေ့မှ စပြီး တစ်ပတ်သားအထိ ကြက်ပေါက်စ အစာ ကျွေးရမယ်။
          </div>
        </div>
      </div>

      <div className="col-md-4">
        <div style={{ height: "100%", padding: "14px 16px", borderLeft: "4px solid var(--emerald-700)", background: "rgba(0,0,0,.02)", borderRadius: "6px" }}>
          <div style={{ fontSize: "11.5px", fontWeight: "700", color: "var(--emerald-700)", letterSpacing: ".3px", marginBottom: "6px" }}>
            ကြက်လတ် အစာ
          </div>
          <div style={{ fontSize: "13px", color: "var(--ink)", lineHeight: "1.75" }}>
            နှစ်ပတ်သားမှ လေးပတ်သားအထိ ကြက်လတ် အစာကျွေးရမယ်။
          </div>
        </div>
      </div>

      <div className="col-md-4">
        <div style={{ height: "100%", padding: "14px 16px", borderLeft: "4px solid var(--emerald-700)", background: "rgba(0,0,0,.02)", borderRadius: "6px" }}>
          <div style={{ fontSize: "11.5px", fontWeight: "700", color: "var(--emerald-700)", letterSpacing: ".3px", marginBottom: "6px" }}>
            ကြက်ကြီး အစာ
          </div>
          <div style={{ fontSize: "13px", color: "var(--ink)", lineHeight: "1.75" }}>
            ငါးပတ်သားမှနောက်ရောင်းတန်း ဝင်တဲ့အထိ ကြက်ကြီးစာကျွေးရမယ်။
          </div>
        </div>
      </div>
    </div>
  </div>

  
  <div className="card mb-4" id="estimateCalcCard" style={{ padding: "20px", display: "none" }}>

    <h2 className="h5 mb-3">ကြက်ကောင်ရေနှင့် ကြက်ငယ်ကုန်ကျစရိတ်</h2>
    
    <p id="estimateChickPriceNote" style={{ fontSize: "11.5px", color: "var(--muted)", marginTop: "-8px", marginBottom: "12px" }}>
      အက်ဒမင်သတ်မှတ်ထားသော တစ်ကောင်ဈေးနှုန်းကို အလိုအလျောက်အသုံးပြုပါသည်
    </p>
    <div className="row g-3 align-items-end mb-4">
      <div className="col-md-4">
        <label className="form-label">ကြက်ကောင်ရေ</label>
        
        <input type="text" inputMode="numeric" data-my-digits-input={true} className="form-control" id="estimateChickCount" readOnly style={{ backgroundColor: "var(--bs-secondary-bg, #f8f9fa)", cursor: "not-allowed" }} />
      </div>
      
      <div className="col-md-4">
        <div style={{ fontSize: "11.5px", color: "var(--muted)" }}>ကြက်ငယ် တစ်ကောင်ဈေး</div>
        <div style={{ fontSize: "20px", fontWeight: "700", color: "var(--ink)" }} id="estimatePricePerChickDisplay">0.00</div>
      </div>
      <div className="col-md-4">
        <div style={{ fontSize: "11.5px", color: "var(--muted)" }}>ကြက်ငယ်ဝယ်ယူသည့် စုစုပေါင်းကုန်ကျငွေ</div>
        <div style={{ fontSize: "20px", fontWeight: "800", color: "var(--emerald-900)" }} id="estimateChickCostDisplay">0.00</div>
      </div>
    </div>

    <h2 className="h5 mb-3">အစာအိတ်ဖိုး</h2>
    
    <p id="estimateFeedPriceNote" style={{ fontSize: "11.5px", color: "var(--muted)", marginTop: "-8px", marginBottom: "12px" }}>
      အက်ဒမင်သတ်မှတ်ထားသော တစ်အိတ်ဈေးနှုန်းများကို အလိုအလျောက်အသုံးပြုပါသည်
    </p>
    <div className="table-responsive mb-2">
      <table className="table align-middle mb-0">
        <thead>
          <tr>
            <th>အစာအမျိုးအစား</th>
            <th className="text-end">လိုအပ်သည့် အိတ်ရေ</th>
            <th className="text-end">တစ်အိတ်ဈေးနှုန်း</th>
            <th className="text-end">စုစုပေါင်း</th>
          </tr>
        </thead>
        <tbody id="estimateFeedTableBody">
          <tr><td colSpan={4} className="text-center text-muted py-4">Loading...</td></tr>
        </tbody>
      </table>
    </div>
    <div style={{ textAlign: "right", fontSize: "13px", color: "var(--muted)", marginBottom: "16px" }}>
      <span>အစာစုစုပေါင်း</span>:
      <span style={{ fontWeight: "700", color: "var(--ink)" }} id="estimateFeedTotalDisplay">0.00</span>
    </div>

    <h2 className="h5 mb-3">ဆေးဝါးကုန်ကျစရိတ်များ</h2>
    <p id="estimateMedicinePriceNote" style={{ fontSize: "11.5px", color: "var(--muted)", marginTop: "-8px", marginBottom: "12px" }}>
      အက်ဒမင်သတ်မှတ်ထားသော တစ်ဘူးဈေးနှုန်းများကို အလိုအလျောက်အသုံးပြုပါသည်
    </p>
    <div className="table-responsive mb-2">
      <table className="table align-middle mb-0">
        <thead>
          <tr>
            <th>ဆေးဝါးအမည်</th>
            <th className="text-end">လိုအပ်သည့်ပမာဏ</th>
            <th className="text-end">ဝယ်ရမည့်ဘူးအရေအတွက်</th>
            <th className="text-end">လက်လီဈေးနှုန်း (တစ်ဘူး)</th>
            <th className="text-end">စုစုပေါင်း</th>
          </tr>
        </thead>
        <tbody id="estimateMedicineTableBody">
          <tr><td colSpan={5} className="text-center text-muted py-4">Loading...</td></tr>
        </tbody>
      </table>
    </div>
    <div style={{ textAlign: "right", fontSize: "13px", color: "var(--muted)", marginBottom: "20px" }}>
      <span>ဆေးဝါးစုစုပေါင်း</span>:
      <span style={{ fontWeight: "700", color: "var(--ink)" }} id="estimateMedicineTotalDisplay">0.00</span>
    </div>

    <div className="card" style={{ padding: "20px", textAlign: "right", background: "var(--emerald-900)", color: "#fff", border: "none", marginBottom: "20px" }}>
      <div style={{ fontSize: "13px", color: "var(--gold-100)", opacity: ".85" }}>ခန့်မှန်း စုစုပေါင်း ကုန်ကျစရိတ်</div>
      <div style={{ fontSize: "30px", fontWeight: "700", color: "var(--gold-100)" }} id="estimateGrandTotalDisplay">0.00</div>
    </div>

    
    <div className="d-flex justify-content-end align-items-center flex-wrap" id="estimateLockedActionRow" style={{ gap: "10px", display: "none" }}>
      <a className="btn btn-ghost" id="lockedVoucherBtn" href="#" target="_blank" rel="noopener">
        <i className="bi bi-file-earmark-pdf"></i>
        <span>ဘောက်ချာ ဒေါင်းလုဒ်</span>
      </a>
    </div>
  </div>

</div>

      



<div className="farm-mgmt-pane" data-pane="profit" id="inventoryContent" style={{ display: "none" }}>
  
  <div className="card mb-4" style={{ padding: "20px" }}>
    <label className="form-label" htmlFor="inventoryFarmSelect">
      <i className="bi bi-house-door-fill"></i>
      <span>ကြက်ခြံ ရွေးပါ</span>
    </label>
    <select className="form-select" id="inventoryFarmSelect" style={{ maxWidth: "420px" }}>
      <option defaultValue="">တင်နေသည်...</option>
    </select>
    <div id="inventoryNoFarmNotice" className="empty-state" style={{ display: "none" }}>
      <i className="bi bi-house-slash"></i>
      
      <p>လက်ရှိ လည်ပတ်နေသော ကြက်ခြံ မရှိသေးပါ။</p>
    </div>
  </div>

  
  <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
    <h2 className="h6 mb-0">
      <i className="bi bi-clipboard2-data-fill"></i>
      <span>Batch အလိုက် အမြတ်</span>
    </h2>
    <span id="batchProfitCountLabel" style={{ fontSize: "13px", color: "var(--muted)" }}></span>
  </div>
  <div className="row g-3" id="batchProfitGrid">
    <div className="col-12 card text-center" style={{ padding: "30px", color: "var(--muted)" }}>
      <span>တင်နေသည်...</span>
    </div>
  </div>

  
  <nav className="mt-3 mb-4" id="batchProfitPagination" style={{ display: "none" }}>
    <ul className="pagination justify-content-center mb-0" id="batchProfitPageList"></ul>
  </nav>
</div>

    </main>
  </div>
</div>





<div className="modal fade" id="premiumPaymentModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable">
    <div className="modal-content">
      <div className="modal-body p-4">
        <h3 className="h5 mb-3" id="premiumFormHeading">Premium ငွေပေးချေမှု</h3>

        
        <div id="premiumRejectionNotice" className="mb-3 p-2" style={{ display: "none", background: "#fee2e2", borderRadius: "8px", fontSize: "12.5px", color: "#991b1b" }}>
          <i className="bi bi-exclamation-triangle-fill"></i>
          ယခင် တောင်းဆိုမှု ငြင်းပယ်ခံရသည့် အကြောင်းရင်း — <span id="premiumRejectionReason"></span>
        </div>

        <form id="premiumForm">
          <div className="row g-3">
            <div className="col-md-12">
              <label className="form-label" id="premiumBatchLabel">ကြက်ခြံ ရွေးပါ</label>
              <select className="form-select" id="premiumBatchSelect"></select>
            </div>

            <div className="col-md-12">
              <div id="premiumAmountDisplay" style={{ padding: "12px 14px", border: "1.5px solid var(--gold-500)", borderRadius: "var(--radius-sm)", background: "var(--cream)", fontSize: "14px", fontWeight: "700", color: "var(--emerald-800)" }}>
                <i className="bi bi-cash-coin"></i> ကြေးနှုန်း တင်နေသည်...
              </div>
            </div>

            <div className="col-md-12" id="premiumFormFields">
              <label className="form-label">ငွေပေးချေမှုနည်းလမ်း</label>
              <div id="premiumChannelOptions" className="payment-channel-options">
                <span style={{ fontSize: "12.5px", color: "var(--muted)" }}>တင်နေသည်...</span>
              </div>
              <div id="premiumChannelPhoneDisplay" className="payment-channel-phone" style={{ display: "none" }}></div>

              
              <label className="form-label mt-3" htmlFor="premiumTransactionLast6Input">
                ငွေလွှဲနံပါတ် (နောက်ဆုံး ဂဏန်း ၆ လုံး)
              </label>
              <input type="text" className="form-control" id="premiumTransactionLast6Input" inputMode="numeric" data-my-digits-input={true} maxLength={6} autoComplete="off" placeholder="၇၃၄၅၁၂" />
              <div className="form-text" id="premiumTransactionLast6Help">
                ငွေလွှဲပြေစာပေါ်ရှိ ငွေလွှဲနံပါတ်၏ နောက်ဆုံး ဂဏန်း ၆ လုံးကို ထည့်သွင်းပါ။
              </div>

              <label className="form-label mt-3">ငွေပေးချေမှု ဓာတ်ပုံ</label>
              <input type="file" className="form-control" id="premiumScreenshotInput" accept=".jpg,.jpeg,.png,image/jpeg,image/png" required />
              <div className="form-text">JPG/PNG ဓာတ်ပုံဖိုင်သာ လက်ခံပါသည်။</div>
            </div>
          </div>
          <div id="premiumNoBatchNotice" className="empty-state" style={{ display: "none" }}>
            <i className="bi bi-inbox"></i>
            <p>ငွေပေးချေမှု တောင်းဆိုရန် အရင်ဆုံး ကြက်ခြံ တစ်ခု ဖန်တီးပါ။</p>
          </div>
        </form>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal">
          <span>မလုပ်တော့ပါ</span>
        </button>
        <button type="button" className="btn btn-gold" id="submitPremiumBtn">
          <i className="bi bi-send-fill"></i>
          <span>Premium တောင်းဆိုမည်</span>
        </button>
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
  "/farmer/assets/js/my-batches-page.js",
  "/farmer/assets/js/premium-page.js",
  "/farmer/assets/js/estimate-page.js",
  "/farmer/assets/js/inventory-page.js",
  "/farmer/assets/js/farm-management-page.js"
]} />
    </>
  );
}
