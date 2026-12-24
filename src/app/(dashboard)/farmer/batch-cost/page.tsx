/**
 * Ported from farmer/batch-cost.jsp — exact legacy markup, styles, and script order.
 */
import type { Metadata } from "next";
import LegacyScripts from "@/components/LegacyScripts";

export const metadata: Metadata = {
  title: "ကုန်ကျစရိတ် စီမံခန့်ခွဲမှု | Broiler Farming System",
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
      <h1>ကုန်ကျစရိတ် စီမံခန့်ခွဲမှု</h1>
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


    <main className="content" id="batchCostContent">

      <div className="mb-3">
        <a className="btn btn-outline" href="/farmer/farm-management?tab=profit">
          <i className="bi bi-arrow-left"></i> ကြက်ခြံစာရင်းသို့
        </a>
      </div>

      <div className="d-flex justify-content-between align-items-center mb-3 gap-2 flex-wrap">
        <div>
          <h2 className="h6 mb-0" id="batchCostTitle">-</h2>
          <div style={{ fontSize: "12px", color: "var(--muted)" }} id="batchCostSubtitle"></div>
        </div>
      </div>

      <div id="batchCostAlert" className="login-alert" style={{ display: "none", marginBottom: "14px" }}>
        <i className="bi bi-exclamation-triangle-fill"></i><span></span>
      </div>

      
      <div className="cost-section" id="priceSection" style={{ display: "none" }}>
        <div className="card">
          <p className="section-title">၁။ အစာနှင့် ဆေးဝါး ဈေးနှုန်းများ ပြင်ဆင်ရန်</p>
          <p className="section-hint">
            ခန့်မှန်းချက်တွင် သိမ်းဆည်းထားသော ဈေးနှုန်းများဖြစ်ပါသည်။
            အမှန်တကယ် ဝယ်ယူခဲ့သည့် ဈေးနှုန်းအတိုင်း ပြင်ဆင်နိုင်ပါသည်။
          </p>

          <h3 className="h6 mt-3">ကြက်ပေါက်စ</h3>
          <div className="row g-3">
            <div className="col-md-4">
              <label className="form-label" htmlFor="chickPriceInput">ကြက်ပေါက်စ ဈေးနှုန်း (တစ်ကောင်)</label>
              <div className="input-group">
                <input type="text" inputMode="decimal" data-my-digits-input={true} className="form-control" id="chickPriceInput" />
                <span className="input-group-text">ကျပ်</span>
              </div>
              <div className="section-hint mb-0" id="chickPriceEstimateHint"></div>
            </div>
          </div>

          <h3 className="h6 mt-4">အစာ (တစ်အိတ်ဈေး)</h3>
          <div className="row g-3">
            <div className="col-md-4">
              <label className="form-label" htmlFor="chickFeedPriceInput">ကြက်ပေါက်စ အစာ</label>
              <div className="input-group">
                <input type="text" inputMode="decimal" data-my-digits-input={true} className="form-control" id="chickFeedPriceInput" />
                <span className="input-group-text">ကျပ်</span>
              </div>
              <div className="section-hint mb-0" id="chickFeedPriceEstimateHint"></div>
            </div>
            <div className="col-md-4">
              <label className="form-label" htmlFor="growerFeedPriceInput">ကြက်လတ် အစာ</label>
              <div className="input-group">
                <input type="text" inputMode="decimal" data-my-digits-input={true} className="form-control" id="growerFeedPriceInput" />
                <span className="input-group-text">ကျပ်</span>
              </div>
              <div className="section-hint mb-0" id="growerFeedPriceEstimateHint"></div>
            </div>
            <div className="col-md-4">
              <label className="form-label" htmlFor="finisherFeedPriceInput">ကြက်ကြီး အစာ</label>
              <div className="input-group">
                <input type="text" inputMode="decimal" data-my-digits-input={true} className="form-control" id="finisherFeedPriceInput" />
                <span className="input-group-text">ကျပ်</span>
              </div>
              <div className="section-hint mb-0" id="finisherFeedPriceEstimateHint"></div>
            </div>
          </div>

          <h3 className="h6 mt-4">ဆေးဝါး (တစ်ပုလင်းဈေး)</h3>
          <div className="row g-3" id="medicinePriceGrid"></div>

          
          <div className="card mt-4" id="estimatePreviewCard" style={{ background: "var(--surface-2,#f8f9fa)", padding: "16px", display: "none" }}>
            <p className="section-title mb-2">ခန့်မှန်းချက် (နှိုင်းယှဉ်ရန်)</p>
            <div className="row g-2" style={{ fontSize: "13px" }}>
              <div className="col-6 col-md-3"><span className="text-muted">ကြက်ပေါက်စ ဖိုး</span><br  /><strong id="estimatePreviewChickCost">-</strong></div>
              <div className="col-6 col-md-3"><span className="text-muted">အစာ</span><br  /><strong id="estimatePreviewFeedCost">-</strong></div>
              <div className="col-6 col-md-3"><span className="text-muted">ဆေးဝါး</span><br  /><strong id="estimatePreviewMedicineCost">-</strong></div>
              <div className="col-6 col-md-3"><span className="text-muted">စုစုပေါင်း ခန့်မှန်းစရိတ်</span><br  /><strong id="estimatePreviewGrandTotal">-</strong></div>
            </div>
          </div>

          <div className="d-flex justify-content-end mt-4">
            <button type="button" className="btn btn-gold" id="savePricesBtn">
              <i className="bi bi-check-lg"></i> <span>ဈေးနှုန်းများ သိမ်းမည်</span>
            </button>
          </div>
        </div>
      </div>

      
      <div className="cost-section">
        <div className="card">
          <div className="d-flex justify-content-between align-items-start gap-2 flex-wrap">
            <div>
              <p className="section-title">၂။ အထွေထွေ ကုန်ကျစရိတ်များ</p>
              <p className="section-hint">
                လျှပ်စစ်မီတာ၊ လုပ်အားခ၊ သယ်ယူပို့ဆောင်ခ စသည့် အခြားကုန်ကျစရိတ်များကို
                အတန်းအလိုက် ထည့်သွင်းနိုင်ပါသည်။
              </p>
            </div>
            <button type="button" className="btn btn-gold btn-sm" id="addExpenseRowBtn">
              <i className="bi bi-plus-lg"></i> <span>အတန်းအသစ် ထည့်မည်</span>
            </button>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table className="expense-table">
              <thead>
                <tr>
                  <th style={{ minWidth: "180px" }}>ကုန်ကျစရိတ် အမည်</th>
                  <th style={{ minWidth: "140px" }}>ပမာဏ (ကျပ်)</th>
                  <th style={{ minWidth: "220px" }}>အကြောင်းအရာများ</th>
                  <th style={{ width: "96px" }}></th>
                </tr>
              </thead>
              <tbody id="expenseTableBody">
                <tr><td colSpan={4} className="text-center" style={{ padding: "24px", color: "var(--muted)" }}>တင်နေသည်...</td></tr>
              </tbody>
            </table>
          </div>

          <div className="expense-total-bar">
            <span style={{ fontSize: "13px", color: "var(--muted)" }}>စုစုပေါင်း အထွေထွေ ကုန်ကျစရိတ်</span>
            <span className="amount" id="expenseTotal">-</span>
          </div>
        </div>
      </div>

      
      <div className="cost-section">
        <div className="card">
          <p className="section-title">၃။ ရောင်းရငွေ မှတ်တမ်း</p>
          

          
          <div className="row row-cols-2 row-cols-md-3 row-cols-lg-5 g-3 mb-3" id="saleProgressRow">
            <div className="col">
              <div className="stat-tile"><div className="k">ဝယ်ယူခဲ့သည့် ကြက်ကောင်ရေ</div><div className="n" id="statInitialCount">-</div></div>
            </div>
            <div className="col">
              <div className="stat-tile"><div className="k">အွန်လိုင်း ရောင်းပြီး</div><div className="n" id="statOnlineCount">-</div></div>
            </div>
            <div className="col">
              <div className="stat-tile"><div className="k">ခြံမှ တိုက်ရိုက်</div><div className="n" id="statOfflineCount">-</div></div>
            </div>
            <div className="col">
              <div className="stat-tile"><div className="k">ကျန်ရှိ (ရောင်းရန်)</div><div className="n" id="statRemainingCount">-</div></div>
            </div>
            <div className="col">
              <div className="stat-tile"><div className="k">ကြက်သေဆုံးကောင်ရေ</div><div className="n" id="statMortalityCount" style={{ color: "#991b1b" }}>-</div></div>
            </div>
          </div>

          <h3 className="h6 mt-4">အွန်လိုင်း ရောင်းချမှုများ</h3>
          <div style={{ overflowX: "auto" }}>
            <table className="table table-sm align-middle mb-0">
              <thead>
                <tr>
                  <th>ရက်စွဲ</th>
                  <th>ဝယ်ယူသူ</th>
                  <th className="text-end">အကောင်ရေ</th>
                  <th className="text-end">ပျမ်းမျှပိဿာ</th>
                  <th className="text-end">ဈေးနှုန်း</th>
                  <th className="text-end">စုစုပေါင်း</th>
                </tr>
              </thead>
              <tbody id="onlineSaleBody">
                <tr><td colSpan={6} className="text-center" style={{ padding: "20px", color: "var(--muted)" }}>တင်နေသည်...</td></tr>
              </tbody>
            </table>
          </div>

          <hr className="my-4" />

          <h3 className="h6 mt-4">ခြံမှ တိုက်ရိုက် ရောင်းချမှုများ</h3>
          <div style={{ overflowX: "auto" }}>
            <table className="table table-sm align-middle mb-0">
              <thead>
                <tr>
                  <th>ရက်စွဲ</th>
                  <th>ဝယ်ယူသူ</th>
                  <th className="text-end">အကောင်ရေ</th>
                  <th className="text-end">ပျမ်းမျှပိဿာ</th>
                  <th className="text-end">ဈေးနှုန်း</th>
                  <th className="text-end">စုစုပေါင်း</th>
                  <th>မှတ်ချက်</th>
                  <th style={{ width: "52px" }}></th>
                </tr>
              </thead>
              <tbody id="offlineSaleBody">
                <tr><td colSpan={8} className="text-center" style={{ padding: "20px", color: "var(--muted)" }}>တင်နေသည်...</td></tr>
              </tbody>
            </table>
          </div>
          <div className="d-flex justify-content-end mt-3">
            <button type="button" className="btn btn-gold btn-sm" id="addOfflineSaleBtn">
              <i className="bi bi-plus-lg"></i> <span>ရောင်းချမှု ထည့်မည်</span>
            </button>
          </div>

          <hr className="my-4" />

          <h3 className="h6">ကြက်ချေး ရောင်းရငွေ <span className="text-muted" style={{ fontSize: "12px" }}>(ရွေးချယ်ခွင့်)</span></h3>
          <p className="section-hint">
            မရောင်းရသေးပါက ဗလာထားနိုင်ပါသည်။ ထည့်မထားပါက အမြတ်တွက်ချက်ရာတွင် ၀ အဖြစ် သတ်မှတ်ပါမည်။
          </p>
          <div className="row g-3 align-items-end">
            <div className="col-md-3">
              <label className="form-label" htmlFor="manureBagCountInput">ကြက်ချေးအိတ် အရေအတွက်</label>
              <input type="text" inputMode="numeric" data-my-digits-input={true} className="form-control" id="manureBagCountInput" placeholder="ဗလာထားနိုင်သည်" />
            </div>
            <div className="col-md-3">
              <label className="form-label" htmlFor="manurePricePerBagInput">တစ်အိတ်ဈေး</label>
              <div className="input-group">
                <input type="text" inputMode="decimal" data-my-digits-input={true} className="form-control" id="manurePricePerBagInput" placeholder="ဗလာထားနိုင်သည်" />
                <span className="input-group-text">ကျပ်</span>
              </div>
            </div>
            <div className="col-md-3">
              <label className="form-label" htmlFor="manureTotalPreview">စုစုပေါင်းငွေပမာဏ</label>
              <div className="input-group">
                <input type="text" className="form-control" id="manureTotalPreview" defaultValue="-" readOnly disabled />
                <span className="input-group-text">ကျပ်</span>
              </div>
            </div>
            <div className="col-md-3">
              <button type="button" className="btn btn-gold w-100" id="saveManureBtn">
                <i className="bi bi-check-lg"></i> <span>သိမ်းမည်</span>
              </button>
            </div>
          </div>
          <div className="mt-2" style={{ fontSize: "13px" }}>
            ကြက်ချေး ရောင်းရငွေ: <strong id="manureRevenueLine">-</strong>
          </div>
        </div>
      </div>

      
      <div className="cost-section">
        <div className="card d-flex flex-row justify-content-between align-items-center flex-wrap gap-3">
          <div>
            <p className="section-title mb-1">စာရင်းချုပ်ရန်</p>
            <p className="section-hint mb-0">
              ဈေးနှုန်း၊ ကုန်ကျစရိတ်နှင့် ရောင်းရငွေများ ပြင်ဆင်ပြီးပါက စာရင်းချုပ်နိုင်ပါသည်။
              စာရင်းချုပ်ပြီးလျှင် အမြတ်နှင့် နှိုင်းယှဉ်ချက်ကို မြင်ရမည်ဖြစ်ပြီး၊ အထက်ပါ
              အချက်အလက်များကို နောက်ထပ် ပြင်ဆင်၍ မရတော့ပါ။
            </p>
          </div>
          <button type="button" className="btn btn-gold" id="finalizeCostBtn">
            <i className="bi bi-lock-fill"></i> <span>စာရင်းချုပ်ရန်</span>
          </button>
          <div id="finalizedNotice" className="login-alert" style={{ display: "none", margin: "0" }}>
            <i className="bi bi-check-circle-fill"></i><span>ဤ Batch ၏ စာရင်းကို ချုပ်ပြီးဖြစ်ပါသည်။</span>
          </div>
        </div>
      </div>

      
      <div className="cost-section" id="profitSection" style={{ display: "none" }}>
        <div className="card">
          <p className="section-title">၄။ ကုန်ကျစရိတ်၊ ဝင်ငွေနှင့် အမြတ်</p>

          <div id="profitPendingNotes" className="login-alert" style={{ display: "none", marginBottom: "14px" }}>
            <i className="bi bi-info-circle-fill"></i><span></span>
          </div>

          
          <div id="profitLockedNotice" className="empty-state" style={{ display: "none" }}>
            <i className="bi bi-lock-fill"></i>
            <p className="mb-0"><span></span></p>
          </div>

          <div className="row g-3" id="profitBody">
            <div className="col-12 col-lg-6">
              <div className="summary-card">
                <h4 className="summary-title">ကုန်ကျစရိတ်</h4>
                <div className="summary-row"><span>ကြက်ပေါက်စ ဖိုး</span><span id="sumChickCost">-</span></div>
                <div className="summary-row"><span>အစာ</span><span id="sumFeedCost">-</span></div>
                <div className="summary-row"><span>ဆေးဝါး (ခန့်မှန်း)</span><span id="sumMedicineCost">-</span></div>
                <div className="summary-row"><span>အထွေထွေ ကုန်ကျစရိတ်</span><span id="sumGeneralExpense">-</span></div>
                <div className="summary-row summary-total"><span>စုစုပေါင်း ကုန်ကျစရိတ်</span><span id="sumTotalCost">-</span></div>
              </div>
            </div>

            <div className="col-12 col-lg-6">
              <div className="summary-card">
                <h4 className="summary-title">ဝင်ငွေ</h4>
                <div className="summary-row"><span>အွန်လိုင်း ရောင်းရငွေ</span><span id="sumOnlineRevenue">-</span></div>
                <div className="summary-row"><span>ခြံမှ တိုက်ရိုက် ရောင်းရငွေ</span><span id="sumOfflineRevenue">-</span></div>
                <div className="summary-row"><span>ကြက်ချေး ရောင်းရငွေ</span><span id="sumManureRevenue">-</span></div>
                <div className="summary-row summary-total"><span>စုစုပေါင်း ဝင်ငွေ</span><span id="sumTotalRevenue">-</span></div>
              </div>
            </div>

            <div className="col-12">
              <div className="profit-card" id="profitCard">
                <div>
                  <div className="k">အမြတ် (ဝင်ငွေ − ကုန်ကျစရိတ်)</div>
                  <div className="profit-amount" id="netProfitAmount">-</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      
      <div className="cost-section" id="varianceSection" style={{ display: "none" }}>
        <div className="card">
          <p className="section-title">၅။ ခန့်မှန်းချက်နှင့် အမှန်တကယ် ကုန်ကျစရိတ် နှိုင်းယှဉ်ချက်</p>

          <div id="varianceEmpty" style={{ display: "none", fontSize: "13px", color: "var(--muted)", padding: "16px 0" }}>
            ဤကြက်ခြံအတွက် သိမ်းဆည်းထားသော ခန့်မှန်းချက် မရှိသေးပါ။
            နှိုင်းယှဉ်ရန် ကုန်ကျစရိတ် ခန့်မှန်းစာမျက်နှာတွင် အရင် တွက်ချက်ပါ။
          </div>

          <div id="varianceTableWrap" style={{ display: "none", overflowX: "auto" }}>
            <table className="table table-sm align-middle mb-0 variance-table">
              <thead>
                <tr>
                  <th style={{ minWidth: "180px" }}>အမျိုးအစား</th>
                  <th className="text-end">ခန့်မှန်းချက် (ကျပ်)</th>
                  <th className="text-end">အမှန်တကယ် (ကျပ်)</th>
                  <th className="text-end">ကွာခြားချက် (ကျပ်)</th>
                </tr>
              </thead>
              <tbody id="varianceBody"></tbody>
              <tfoot>
                <tr>
                  <td>စုစုပေါင်း</td>
                  <td className="text-end" id="varianceTotalEstimated">-</td>
                  <td className="text-end" id="varianceTotalActual">-</td>
                  <td className="text-end" id="varianceTotalDiff">-</td>
                </tr>
              </tfoot>
            </table>
          </div>

          
        </div>
      </div>

    </main>
  </div>
</div>


<div className="modal fade" id="offlineSaleModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered">
    <div className="modal-content">
      <div className="modal-body p-4">
        <h3 className="h5 mb-3">ခြံမှ တိုက်ရိုက် ရောင်းချမှု</h3>
        <form id="offlineSaleForm">
          <div className="row g-3">
            <div className="col-md-7">
              <label className="form-label" htmlFor="saleBuyerNameInput">ဝယ်ယူသူ အမည်</label>
              <input type="text" className="form-control" id="saleBuyerNameInput" />
            </div>
            <div className="col-md-5">
              <label className="form-label" htmlFor="saleBuyerPhoneInput">ဖုန်းနံပါတ်</label>
              
              <input type="tel" inputMode="numeric" data-my-digits-input={true} className="form-control" id="saleBuyerPhoneInput" />
            </div>
            <div className="col-md-6">
              <label className="form-label" htmlFor="saleQuantityInput">အကောင်ရေ <span className="text-danger">*</span></label>
              <input type="text" inputMode="numeric" data-my-digits-input={true} className="form-control" id="saleQuantityInput" />
              <small className="text-muted" id="saleRemainingHint"></small>
            </div>
            <div className="col-md-6">
              <label className="form-label" htmlFor="saleDateInput">ရောင်းချသည့်ရက်</label>
              <input type="date" className="form-control" id="saleDateInput" />
            </div>
            <div className="col-7">
              <label className="form-label" htmlFor="saleWeightInput">ပျမ်းမျှပိဿာ</label>
              <input type="text" inputMode="decimal" data-my-digits-input={true} className="form-control" id="saleWeightInput" />
            </div>
            <div className="col-5">
              <label className="form-label" htmlFor="saleWeightUnitInput">ယူနစ်</label>
              <select className="form-control" id="saleWeightUnitInput">
                <option defaultValue="VISS">ပိဿာ</option>
                <option defaultValue="KG">ကီလို</option>
              </select>
            </div>
            <div className="col-7">
              <label className="form-label" htmlFor="salePriceInput">ဈေးနှုန်း <span className="text-danger">*</span></label>
              <input type="text" inputMode="decimal" data-my-digits-input={true} className="form-control" id="salePriceInput" />
            </div>
            <div className="col-5">
              <label className="form-label" htmlFor="salePriceUnitInput">ယူနစ်</label>
              <select className="form-control" id="salePriceUnitInput">
                <option defaultValue="PER_VISS">တစ်ပိဿာ</option>
                <option defaultValue="PER_BIRD">တစ်ကောင်</option>
              </select>
            </div>
            <div className="col-12">
              <label className="form-label" htmlFor="saleTotalInput">စုစုပေါင်း (ဗလာထားလျှင် အလိုအလျောက် တွက်ပါမည်)</label>
              <div className="input-group">
                <input type="text" inputMode="decimal" data-my-digits-input={true} className="form-control" id="saleTotalInput" />
                <span className="input-group-text">ကျပ်</span>
              </div>
              <small className="text-muted">တွက်ချက်မှု: <span id="saleComputedTotal">-</span></small>
            </div>
            <div className="col-12">
              <label className="form-label" htmlFor="saleNoteInput">မှတ်ချက်</label>
              <input type="text" className="form-control" id="saleNoteInput" />
            </div>
          </div>
        </form>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal"><span>မလုပ်တော့ပါ</span></button>
        <button type="button" className="btn btn-gold" id="saveOfflineSaleBtn">
          <i className="bi bi-check-lg"></i> <span>သိမ်းမည်</span>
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
  "/farmer/assets/js/batch-cost-page.js?v=20260913b"
]} />
    </>
  );
}
