/**
 * Ported from admin/feed-medicine-config.jsp — exact legacy markup, styles, and script order.
 */
import type { Metadata } from "next";
import LegacyScripts from "@/components/LegacyScripts";

export const metadata: Metadata = {
  title: "အစာနှင့်ဆေးဝါး စီမံမှု | Broiler Admin",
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
    <a className="nav-link active" href="/admin/feed-medicine-config">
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
      
      <h1 className="i18n" data-my="အစာနှင့်ဆေးဝါး စီမံမှု" data-en="အစာနှင့်ဆေးဝါး စီမံမှု">အစာနှင့်ဆေးဝါး စီမံမှု</h1>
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
      
      <div className="filter-tabs" id="feedMedicineConfigTabs">
        <button type="button" data-panel="base-pricing" className="active">
          <i className="bi bi-cash-coin"></i> အစာနှင့် ဈေးနှုန်း
        </button>
        <button type="button" data-panel="medicine-dosage">
          <i className="bi bi-capsule-pill"></i> ဆေးဝါး ပမာဏ
        </button>
      </div>

      
      <section id="base-pricingPanel">
        <div className="page-header">
          <div>
            <h2>အစာနှင့် ကြက်ငယ်ဈေးနှုန်း</h2>
          </div>
          <span className="badge badge-gold rounded-pill" id="lastUpdatedBadge">တင်နေသည်...</span>
        </div>

        <div className="alert alert-danger" id="baseFormAlert" style={{ display: "none" }}>
          <i className="bi bi-exclamation-triangle-fill"></i>
          <span></span>
        </div>

        <div className="card estimate-base-card">
          <form id="baseConfigForm">
            <div className="row g-3">
              <div className="col-md-4">
                <div className="feed-price-group">
                  <h4 className="feed-price-group-title">ကြက်ငယ်အစာ</h4>
                  <label className="form-label">တစ်အိတ်ဈေးနှုန်း</label>
                  <input type="text" inputMode="decimal" data-my-digits-input={true} className="form-control myanmar-num-input" id="chickFeedPricePerBag" required />
                  <label className="form-label mt-2">အိတ်ရေ (တစ်ထောင်လျှင်)</label>
                  <input type="text" inputMode="numeric" data-my-digits-input={true} className="form-control myanmar-num-input" id="chickFeedBagsPer1000" required />
                </div>
              </div>
              <div className="col-md-4">
                <div className="feed-price-group">
                  <h4 className="feed-price-group-title">ကြီးထွားအစာ</h4>
                  <label className="form-label">တစ်အိတ်ဈေးနှုန်း</label>
                  <input type="text" inputMode="decimal" data-my-digits-input={true} className="form-control myanmar-num-input" id="growerFeedPricePerBag" required />
                  <label className="form-label mt-2">အိတ်ရေ (တစ်ထောင်လျှင်)</label>
                  <input type="text" inputMode="numeric" data-my-digits-input={true} className="form-control myanmar-num-input" id="growerFeedBagsPer1000" required />
                </div>
              </div>
              <div className="col-md-4">
                <div className="feed-price-group">
                  <h4 className="feed-price-group-title">ကြက်ကြီးအစာ</h4>
                  <label className="form-label">တစ်အိတ်ဈေးနှုန်း</label>
                  <input type="text" inputMode="decimal" data-my-digits-input={true} className="form-control myanmar-num-input" id="broilerLayerFeedPricePerBag" required />
                  <label className="form-label mt-2">အိတ်ရေ (တစ်ထောင်လျှင်)</label>
                  <input type="text" inputMode="numeric" data-my-digits-input={true} className="form-control myanmar-num-input" id="broilerLayerFeedBagsPer1000" required />
                </div>
              </div>
            </div>

            <div className="row g-3 mt-1">
              <div className="col-md-4">
                <label className="form-label">ကြက်ငယ်တစ်ကောင် ဈေးနှုန်း</label>
                <input type="text" inputMode="decimal" data-my-digits-input={true} className="form-control myanmar-num-input" id="pricePerChick" />
              </div>
              <div className="col-md-4">
                <label className="form-label">တွက်ချက်မှုအခြေခံမည့် ကြက်ကောင်ရေ </label>
                <input type="text" inputMode="numeric" data-my-digits-input={true} className="form-control myanmar-num-input" id="benchmarkBatchSize" placeholder="၁၀၀၀" required />
              </div>
            </div>
            <div className="d-flex justify-content-end mt-4">
              <button type="submit" className="btn btn-gold" id="baseConfigSaveBtn">
                <i className="bi bi-check-lg"></i>
                <span>သိမ်းမည်</span>
              </button>
            </div>
          </form>
        </div>

        <div className="section-heading d-flex justify-content-between align-items-center">
          <h2>ဆေးဝါးဈေးနှုန်းများ</h2>
          <div className="d-flex gap-2">
            <button type="button" className="btn btn-gold" id="addMedicineBtn">
              <i className="bi bi-plus-lg"></i>
              <span>ဆေးဝါးအသစ်ထည့်ရန်</span>
            </button>
          </div>
        </div>

        <div className="card" style={{ padding: "6px 4px", overflowX: "auto" }}>
          <table className="table table-hover align-middle mb-0 table-responsive-stack">
            <thead>
              <tr>
                <th>ဆေးဝါးအမည်</th>
                <th className="text-end">လိုအပ်သည့် ပမာဏ</th>
                <th className="text-end">တစ်ဘူးတွင်ပါရှိသော ပမာဏ</th>
                <th>ယူနစ်</th>
                <th className="text-end">တစ်ဘူးဈေးနှုန်း</th>
                <th className="text-end">လုပ်ဆောင်ချက်</th>
              </tr>
            </thead>
            <tbody id="medicineTableBody">
              <tr>
                <td colSpan={6} className="text-center" style={{ padding: "30px", color: "var(--muted)" }}>
                  <span>တင်နေသည်...</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      
      <section id="medicine-dosagePanel" hidden>
        <div className="page-header">
          <div>
            <h2>ဆေးဝါး ရက်အကွာအဝေးအလိုက် ပမာဏ သတ်မှတ်ချက်များ</h2>
          </div>
          <button type="button" className="btn btn-gold" id="addDoseConfigBtn">
            <i className="bi bi-plus-lg"></i> ရက်အကွာအဝေး အသစ်ထည့်ရန်
          </button>
        </div>

        <div className="card">
          <div className="table-responsive">
            <table className="table admin-table">
              <thead>
                <tr>
                  <th>ဆေးဝါးအမည်</th>
                  <th className="text-center">ကြက်အသက် (ရက်)</th>
                  <th className="text-end">ကြက်ခြံအတွက် တစ်ရက်စာပမာဏ </th>
                  <th>ယူနစ်</th>
                  <th className="text-end">ဖျော်ရန် ရေ (လီတာ)</th>
                  <th className="text-end">လုပ်ဆောင်ချက်</th>
                </tr>
              </thead>
              <tbody id="doseConfigTableBody">
                <tr><td colSpan={6} className="text-center" style={{ padding: "30px", color: "var(--muted)" }}>တင်နေသည်...</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </main>
  </div>
</div>




<div className="modal fade" id="medicineModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered modal-lg">
    <div className="modal-content modal-accent-gold">
      <div className="modal-body p-4">
        <h3 className="h5 mb-3" id="medicineModalTitle">ဆေးဝါးအသစ်ထည့်ရန်</h3>
        <div className="alert alert-danger" id="medicineFormAlert" style={{ display: "none" }}>
          <span></span>
        </div>
        <form id="medicineForm">
          <input type="hidden" id="medicineIdInput" />
          <div className="row g-3">
            <div className="col-md-12">
              <label className="form-label">ဆေးဝါးအမည်</label>
              <input type="text" className="form-control" id="medicineNameInput" required />
            </div>
            <div className="col-md-6">
              <label className="form-label">လိုအပ်သည့် ပမာဏ (Baseline Volume)</label>
              <input type="text" inputMode="decimal" data-my-digits-input={true} className="form-control myanmar-num-input" id="medicineBaselineVolumeInput" />
            </div>
            <div className="col-md-6">
              <label className="form-label">တစ်ဘူးတွင်ပါရှိသော ပမာဏ (Volume per Bottle)</label>
              <input type="text" inputMode="decimal" data-my-digits-input={true} className="form-control myanmar-num-input" id="medicineVolumePerBottleInput" />
            </div>
            <div className="col-md-6">
              <label className="form-label">ယူနစ် (Unit)</label>
              <select className="form-select" id="medicineUnitInput" required>
                <option defaultValue="cc">cc</option>
                <option defaultValue="gram">gram</option>
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label">တစ်ဘူး ဈေးနှုန်း (Price per Unit)</label>
              <input type="text" inputMode="decimal" data-my-digits-input={true} className="form-control myanmar-num-input" id="medicinePriceInput" required />
            </div>
          </div>
        </form>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal">
          <span>မလုပ်တော့ပါ</span>
        </button>
        <button type="button" className="btn btn-gold" id="saveMedicineBtn">
          <i className="bi bi-check-lg"></i>
          <span>သိမ်းမည်</span>
        </button>
      </div>
    </div>
  </div>
</div>


<div className="modal fade" id="deleteMedicineModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered">
    <div className="modal-content">
      <div className="modal-body p-4">
        <div className="modal-icon"><i className="bi bi-exclamation-triangle-fill"></i></div>
        <h3 className="h5 mb-2 modal-title">ဤဆေးဝါးကို ဖျက်သိမ်းမှာ သေချာပါသလား?</h3>
        <p className="mb-0" style={{ fontSize: "13.5px", color: "var(--muted)" }}>ဤလုပ်ဆောင်ချက်ကို ပြန်လည်ပြင်ဆင်၍ မရပါ။</p>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal">
          <span>မဖျက်ပါ</span>
        </button>
        <button type="button" className="btn btn-danger" id="confirmDeleteMedicine">
          <i className="bi bi-trash-fill"></i>
          <span>ဖျက်သိမ်းမည်</span>
        </button>
      </div>
    </div>
  </div>
</div>


<div className="modal fade" id="doseConfigModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered modal-lg">
    <div className="modal-content dose-config-modal">
      <div className="modal-body">
        <h3 className="h5 mb-1 dose-modal-title" id="doseConfigModalTitle">ဆေးဝါးအသစ်ထည့်ရန်</h3>

        <div className="alert alert-danger" id="doseConfigFormAlert" style={{ display: "none" }}>
          <i className="bi bi-exclamation-triangle-fill"></i> <span></span>
        </div>

        <form id="doseConfigForm">
          <input type="hidden" id="doseConfigNormKeyInput" />

          <div className="dose-section">
            <div className="dose-section-heading">
              <i className="bi bi-capsule-pill"></i> ဆေးဝါး
            </div>
            <div className="mb-2">
              <label className="form-label" htmlFor="doseConfigNameSelect">ဆေးဝါးအမည်</label>
              <select className="form-select" id="doseConfigNameSelect" required>
                <option defaultValue="">-- ဆေးဝါး ရွေးချယ်ပါ --</option>
              </select>
            </div>
            <div>
              <label className="form-label" htmlFor="doseConfigUnitDisplay">ယူနစ် </label>
              <input type="text" className="form-control dose-readonly-field" id="doseConfigUnitDisplay" readOnly />
            </div>
          </div>

          <div className="dose-section">
            <div className="dose-section-heading">
              <i className="bi bi-calendar-week"></i> အချိန်ဇယား
            </div>
            <div className="row g-2 mb-2">
              <div className="col-6">
                <label className="form-label" htmlFor="doseConfigStartDayInput">စတင်မည့်ရက်</label>
                <input type="text" inputMode="numeric" data-my-digits-input={true} className="form-control myanmar-num-input" id="doseConfigStartDayInput" required />
              </div>
              <div className="col-6">
                <label className="form-label" htmlFor="doseConfigEndDayInput">ပြီးဆုံးမည့်ရက်</label>
                <input type="text" inputMode="numeric" data-my-digits-input={true} className="form-control myanmar-num-input" id="doseConfigEndDayInput" />
              </div>
            </div>
          </div>

          <div className="dose-section">
            <div className="dose-section-heading">
              <i className="bi bi-droplet-half"></i> ပမာဏ
            </div>
            <label className="form-label" htmlFor="doseConfigDosageInput">တစ်ရက်စာ စုစုပေါင်း ဆေးပမာဏ </label>
            <div className="dose-amount-field">
              <input type="text" inputMode="decimal" data-my-digits-input={true} className="form-control myanmar-num-input" id="doseConfigDosageInput" required />
              <span className="dose-amount-unit-badge" id="doseConfigAmountUnitBadge">—</span>
            </div>

            <label className="form-label mt-3" htmlFor="doseConfigWaterInput">
              ဖျော်ရန် ရေပမာဏ <span style={{ color: "var(--muted)", fontWeight: "400" }}>(မဖြည့်လည်းရပါသည်)</span>
            </label>
            <div className="dose-amount-field">
              <input type="text" inputMode="decimal" data-my-digits-input={true} className="form-control myanmar-num-input" id="doseConfigWaterInput" />
              <span className="dose-amount-unit-badge">လီတာ</span>
            </div>
          </div>

          <div className="dose-section dose-section-last">
            <div className="dose-section-heading">
              <i className="bi bi-journal-text"></i> ညွှန်ကြားချက်
            </div>
            <div className="dose-note-field">
              <i className="bi bi-sticky-fill dose-note-field-icon"></i>
              <textarea className="form-control" id="doseConfigNoteInput" rows={2} maxLength={500}></textarea>
            </div>
          </div>
        </form>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-outline" data-bs-dismiss="modal">မလုပ်တော့ပါ</button>
        <button type="button" className="btn btn-gold" id="saveDoseConfigBtn">
          <i className="bi bi-check-lg"></i> သိမ်းမည်
        </button>
      </div>
    </div>
  </div>
</div>


<div className="modal fade" id="deleteDoseConfigModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered">
    <div className="modal-content">
      <div className="modal-body">
        <h3 className="h5 mb-2">ဆေးဝါးဖျက်ရန်</h3>
        <p style={{ color: "var(--muted)", fontSize: "13.5px" }}>
          ဤဆေးဝါး၏ သတ်မှတ်ချက်များကို ဖျက်ပစ်မည်ဖြစ်သည်။
        </p>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-outline" data-bs-dismiss="modal">မလုပ်တော့ပါ</button>
        <button type="button" className="btn btn-danger" id="confirmDeleteDoseConfig">
          <i className="bi bi-trash-fill"></i> ဖျက်မည်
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
  "/admin/assets/js/estimate-settings-page.js",
  "/admin/assets/js/medicine-dosage-config-page.js"
]} />
      <script dangerouslySetInnerHTML={{ __html: "\n  (function () {\n    var PANELS = ['base-pricing', 'medicine-dosage'];\n    function activate(panel) {\n      PANELS.forEach(function (name) {\n        document.getElementById(name + 'Panel').hidden = name !== panel;\n      });\n      document.querySelectorAll('#feedMedicineConfigTabs button').forEach(function (btn) {\n        btn.classList.toggle('active', btn.dataset.panel === panel);\n      });\n    }\n    document.addEventListener('DOMContentLoaded', function () {\n      document.getElementById('feedMedicineConfigTabs').addEventListener('click', function (e) {\n        var btn = e.target.closest('button[data-panel]');\n        if (btn) activate(btn.dataset.panel);\n      });\n    });\n  })();\n\n" }} />
    </>
  );
}
