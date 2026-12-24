/**
 * Ported from farmer/profile.jsp — exact legacy markup, styles, and script order.
 */
import type { Metadata } from "next";
import LegacyScripts from "@/components/LegacyScripts";

export const metadata: Metadata = {
  title: "ကျွန်ုပ်၏ပရိုဖိုင် | Broiler Farming System",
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
    
    <a className="nav-link active" href="/farmer/profile" style={{ position: "relative" }}>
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
      <h1>ပရိုဖိုင်</h1>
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
      <div className="row g-3">
        <div className="col-lg-4">
          <div className="card text-center" style={{ padding: "30px 22px" }}>
            <div id="profileAvatar" className="mx-auto mb-3" style={{ width: "96px", height: "96px", borderRadius: "50%", background: "linear-gradient(135deg,var(--emerald-600),var(--emerald-900))", color: "var(--gold-300,var(--gold-400))", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "34px", fontWeight: "700", border: "3px solid var(--gold-500)", overflow: "hidden" }}>?</div>
            <h3 id="profileFullName" className="h5 mb-0">-</h3>
            <p id="profileEmail" style={{ fontSize: "12.5px", color: "var(--muted)" }} className="mb-3">-</p>
            <span id="profileRole" className="badge badge-emerald mx-auto" style={{ width: "fit-content" }}>-</span>
            <p id="profileUserId" style={{ fontSize: "11px", color: "var(--muted)", margin: "8px 0 0" }}>
              <span>User ID</span>: <span id="profileUserIdValue">-</span>
            </p>
            <input type="file" id="photoInput" accept=".jpg,.jpeg,.png,image/jpeg,image/png" style={{ display: "none" }} />
            <button type="button" id="changePhotoBtn" className="btn btn-outline mt-4">
              <i className="bi bi-image"></i>
              <span>ပုံပြောင်းရန်</span>
            </button>
          </div>
        </div>

        <div className="col-lg-8">
          <div className="card" style={{ padding: "26px" }}>
            <div className="section-heading">
              <h2>အကောင့်အချက်အလက်များ</h2>
            </div>
            <form id="profileForm">
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">အမည်အပြည့်အစုံ</label>
                  <input type="text" className="form-control" id="fullNameInput" />
                </div>
                <div className="col-md-6">
                  <label className="form-label">အသုံးပြုသူအမည်</label>
                  <input type="text" className="form-control" id="usernameInput" readOnly />
                </div>
                <div className="col-md-6">
                  <label className="form-label">အီးမေးလ်</label>
                  <input type="email" className="form-control" id="emailInput" readOnly />
                </div>
                <div className="col-md-6">
                  <label className="form-label">ဖုန်းနံပါတ်</label>
                  
                  <input type="text" inputMode="numeric" data-my-digits-input={true} className="form-control" id="phoneInput" />
                </div>
                
                <div className="col-md-6">
                  <label className="form-label">တည်နေရာ</label>
                  <input type="text" className="form-control" id="locationInput" readOnly style={{ backgroundColor: "#e9ecef" }} />
                </div>
              </div>

              <hr style={{ borderColor: "var(--line)", margin: "26px 0" }} />

              <div className="section-heading">
                <h2>စကားဝှက် ပြောင်းလဲရန်</h2>
              </div>
              <div className="row g-3">
                <div className="col-md-4">
                  <label className="form-label">လက်ရှိစကားဝှက်</label>
                  <input type="password" className="form-control" id="currentPasswordInput" placeholder="••••••••" />
                </div>
                <div className="col-md-4">
                  <label className="form-label">စကားဝှက်အသစ်</label>
                  <input type="password" className="form-control" id="newPasswordInput" placeholder="••••••••" />
                </div>
                <div className="col-md-4">
                  <label className="form-label">အတည်ပြုပါ</label>
                  <input type="password" className="form-control" id="confirmPasswordInput" placeholder="••••••••" />
                </div>
              </div>

              <div className="mt-4 d-flex justify-content-end gap-2">
                <button type="button" id="cancelBtn" className="btn btn-ghost">မလုပ်တော့ပါ</button>
                <button type="submit" id="saveChangesBtn" className="btn btn-gold">
                  <i className="bi bi-check-lg"></i>
                  <span>အပြောင်းအလဲများ သိမ်းမည်</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      
      <div className="toolbar">
        <div className="filter-tabs" id="profileTabs">
          <button type="button" data-tab="payments" className="active">
            <i className="bi bi-wallet2"></i>
            <span>ငွေလွှဲနည်းလမ်း</span>
          </button>
          <button type="button" data-tab="warnings">
            <i className="bi bi-bell-fill"></i>
            <span>သတိပေးချက်များ</span>
          </button>
          <button type="button" data-tab="licenses">
            <i className="bi bi-file-earmark-text"></i>
            <span>လိုင်စင်များ</span>
          </button>
          <button type="button" data-tab="posts">
            <i className="bi bi-tag-fill"></i>
            <span>ပိုစ့်များ</span>
          </button>
        </div>
      </div>

      
      <div className="card mt-3 profile-tab-pane" id="paymentMethodsCard" data-pane="payments" style={{ padding: "26px" }}>
        <div id="paymentMethodsContent" style={{ display: "none" }}>
          <div className="section-heading">
            <h2 className="mb-0">ငွေလွှဲနည်းလမ်း</h2>
          </div>

          
          <div style={{ overflowX: "auto" }}>
            <table className="table table-sm align-middle mb-0">
              <thead>
                <tr>
                  <th style={{ minWidth: "200px" }}>ငွေလွှဲနည်းလမ်း</th>
                  <th style={{ minWidth: "160px" }}>နံပါတ်</th>
                  <th style={{ minWidth: "160px" }}>အကောင့် နာမည်</th>
                  <th></th>
                </tr>
              </thead>
              <tbody id="paymentMethodsBody"></tbody>
            </table>
          </div>
        </div>

        
        <p id="paymentMethodsLockedNote" style={{ display: "none", color: "var(--muted)", fontSize: "13px", margin: "0" }}>
          <i className="bi bi-lock-fill"></i>
          ဤအင်္ဂါရပ်သည် ပရီမီယံ (ငွေပေးဝယ်ယူသူ) အကောင့်များအတွက်သာ ဖြစ်ပါသည်။
        </p>
      </div>

      
      



<div className="card mt-3 profile-tab-pane" id="warningsSection" data-pane="warnings" style={{ padding: "26px", display: "none" }}>
  <div className="section-heading">
    <h2>သတိပေးချက်များနှင့် အယူခံများ</h2>
  </div>
  <p style={{ fontSize: "12.5px", color: "var(--muted)", margin: "-4px 0 14px" }}>
    အက်ဒမင်ထံမှ ရရှိထားသည့် သတိပေးချက်များနှင့် တင်သွင်းထားသည့် အယူခံများကို
    ဤနေရာတွင် ကြည့်ရှုနိုင်ပါသည်။
  </p>
  <div id="warningsList">
    <span style={{ fontSize: "12.5px", color: "var(--muted)" }}>တင်နေသည်...</span>
  </div>
</div>


      
      



<div className="card mt-3 profile-tab-pane" id="licenseCard" data-pane="licenses" style={{ padding: "26px", display: "none" }}>

  <div className="section-heading d-flex justify-content-between align-items-center">
    <h2 className="i18n" data-my="မွေးမြူရေး လိုင်စင်" data-en="Farming Licence">မွေးမြူရေး လိုင်စင်</h2>
    <button type="button" id="addLicenseBtn" className="btn btn-primary btn-sm">
      <i className="bi bi-plus-lg"></i>
      <span className="i18n" data-my="လိုင်စင် ထည့်ရန်" data-en="Add licence">လိုင်စင် ထည့်ရန်</span>
    </button>
  </div>

  <p style={{ fontSize: "12.5px", color: "var(--muted)", margin: "-4px 0 14px" }}>
    တင်သွင်းပြီးသည့် လိုင်စင်ကို အက်ဒမင်မှ စစ်ဆေးအတည်ပြုပါမည်။ အတည်ပြုပြီးပါက
    သက်တမ်းနှင့် ကန့်သတ်ချက်ကို လျှောက်လွှာဖြင့်သာ ပြောင်းလဲနိုင်ပါသည်။
  </p>

  <div className="table-responsive">
    <table className="table align-middle" id="licenseTable">
      <thead>
        <tr>
          <th>လိုင်စင်နံပါတ်</th>
          <th>ဒေသ / လိပ်စာ</th>
          <th className="text-end">ကန့်သတ်ချက်</th>
          <th>သက်တမ်းကုန်ဆုံးရက်</th>
          <th>အခြေအနေ</th>
          <th className="text-end">လုပ်ဆောင်ချက်</th>
        </tr>
      </thead>
      
      <tbody id="licenseTableBody">
        <tr><td colSpan={6} className="text-center" style={{ color: "var(--muted)" }}>တင်နေသည်...</td></tr>
      </tbody>
    </table>
  </div>
</div>



<div className="modal fade" id="addLicenseModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered modal-lg">
    <div className="modal-content">
      <div className="modal-header">
        <h5 className="modal-title">လိုင်စင် အသစ် တင်သွင်းရန်</h5>
        <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="ပိတ်ရန်"></button>
      </div>

      <form id="addLicenseForm" encType="multipart/form-data" data-no-native-submit={true}>
        <div className="modal-body">

          <div className="mb-3">
            <label className="form-label" htmlFor="licenseNoInput">လိုင်စင်နံပါတ် <span className="text-danger">*</span></label>
            <input type="text" className="form-control" id="licenseNoInput" name="licenseNo" maxLength={80} autoComplete="off" />
            <div className="form-text">
              စာရွက်ပေါ်တွင် ရိုက်နှိပ်ထားသည့်အတိုင်း အတိအကျ ထည့်ပါ။
              <strong>တစ်ကြိမ် သိမ်းပြီးပါက ပြောင်း၍ မရပါ။</strong>
            </div>
          </div>

          <div className="row g-3 mb-3">
            <div className="col-md-5">
              <label className="form-label" htmlFor="licenseRegionSelect">တိုင်းဒေသကြီး / ပြည်နယ် <span className="text-danger">*</span></label>
              
              <select className="form-select" id="licenseRegionSelect" name="region"></select>
            </div>
            <div className="col-md-7">
              <label className="form-label" htmlFor="licenseAddressInput">အသေးစိတ် လိပ်စာ</label>
              <textarea className="form-control" id="licenseAddressInput" name="address" rows={2} maxLength={255} placeholder="ကျေးရွာ / ရပ်ကွက်၊ မြို့နယ်၊ လမ်း"></textarea>
            </div>
          </div>

          <div className="row g-3 mb-3">
            <div className="col-md-4">
              <label className="form-label" htmlFor="licenseIssueDateInput">ထုတ်ပေးသည့်ရက် <span className="text-danger">*</span></label>
              <input type="date" className="form-control" id="licenseIssueDateInput" name="issueDate" />
            </div>
            <div className="col-md-4">
              <label className="form-label" htmlFor="licenseExpiryDateInput">သက်တမ်းကုန်ဆုံးရက် <span className="text-danger">*</span></label>
              <input type="date" className="form-control" id="licenseExpiryDateInput" name="expiryDate" />
            </div>
            <div className="col-md-4">
              <label className="form-label" htmlFor="licenseCapacityInput">ခွင့်ပြု ကြက်အရေအတွက် <span className="text-danger">*</span></label>
              
              <input type="text" className="form-control" id="licenseCapacityInput" name="capacity" inputMode="numeric" data-my-digits-input={true} maxLength={7} autoComplete="off" />
            </div>
          </div>

          <div className="mb-2">
            <label className="form-label" htmlFor="documentFile">လိုင်စင် ဓာတ်ပုံ (JPG/PNG)</label>
            
            <input type="file" className="form-control" id="documentFile" name="document" accept=".jpg,.jpeg,.png,image/jpeg,image/png" />
            <div className="form-text">JPG/PNG ဓာတ်ပုံဖိုင်သာ လက်ခံပါသည်။ ဓာတ်ပုံ မပါဘဲ တင်သွင်းပါက အက်ဒမင်မှ အတည်ပြုရန် ခက်ခဲနိုင်ပါသည်။</div>
          </div>

          <div id="addLicenseError" className="alert alert-danger py-2 px-3 mb-0" style={{ display: "none", fontSize: "13px" }}></div>
        </div>
      </form>

      <div className="modal-footer">
        <button type="button" className="btn btn-outline" data-bs-dismiss="modal">မလုပ်တော့ပါ</button>
        <button type="button" className="btn btn-primary" id="saveLicenseBtn">တင်သွင်းမည်</button>
      </div>
    </div>
  </div>
</div>



<div className="modal fade" id="editDraftModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered modal-lg">
    <div className="modal-content">
      <div className="modal-header">
        <h5 className="modal-title">လိုင်စင် အချက်အလက် ပြင်ဆင်ရန်</h5>
        <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="ပိတ်ရန်"></button>
      </div>

      <form id="editDraftForm" encType="multipart/form-data" data-no-native-submit={true}>
        <div className="modal-body">

          <div className="alert alert-info py-2 px-3" style={{ fontSize: "12.5px" }}>
            အက်ဒမင် မစစ်ဆေးမီ အမှားပြင်ရန်သာ ဖြစ်ပါသည်။ အတည်ပြုပြီးပါက
            ဤနေရာမှ ပြင်၍ ရတော့မည် မဟုတ်ပါ။
          </div>

          <div className="mb-3">
            <label className="form-label" htmlFor="editLicenseNoInput">လိုင်စင်နံပါတ်</label>
            
            <input type="text" className="form-control" id="editLicenseNoInput" readOnly disabled />
          </div>

          <div className="row g-3 mb-3">
            <div className="col-md-5">
              <label className="form-label" htmlFor="editRegionSelect">တိုင်းဒေသကြီး / ပြည်နယ် <span className="text-danger">*</span></label>
              <select className="form-select" id="editRegionSelect" name="region"></select>
            </div>
            <div className="col-md-7">
              <label className="form-label" htmlFor="editAddressInput">အသေးစိတ် လိပ်စာ</label>
              <textarea className="form-control" id="editAddressInput" name="address" rows={2} maxLength={255}></textarea>
            </div>
          </div>

          <div className="row g-3 mb-3">
            <div className="col-md-4">
              <label className="form-label" htmlFor="editIssueDateInput">ထုတ်ပေးသည့်ရက် <span className="text-danger">*</span></label>
              <input type="date" className="form-control" id="editIssueDateInput" name="issueDate" />
            </div>
            <div className="col-md-4">
              <label className="form-label" htmlFor="editExpiryDateInput">သက်တမ်းကုန်ဆုံးရက် <span className="text-danger">*</span></label>
              <input type="date" className="form-control" id="editExpiryDateInput" name="expiryDate" />
            </div>
            <div className="col-md-4">
              <label className="form-label" htmlFor="editCapacityInput">ခွင့်ပြု ကြက်အရေအတွက် <span className="text-danger">*</span></label>
              <input type="text" className="form-control" id="editCapacityInput" name="capacity" inputMode="numeric" data-my-digits-input={true} maxLength={7} autoComplete="off" />
            </div>
          </div>

          <div className="mb-2">
            <label className="form-label" htmlFor="editDocumentFile">လိုင်စင် ဓာတ်ပုံ အသစ် (JPG/PNG)</label>
            <input type="file" className="form-control" id="editDocumentFile" name="document" accept=".jpg,.jpeg,.png,image/jpeg,image/png" />
            <div className="form-text" id="editCurrentDocHint"></div>
          </div>

          <div id="editDraftError" className="alert alert-danger py-2 px-3 mb-0" style={{ display: "none", fontSize: "13px" }}></div>
        </div>
      </form>

      <div className="modal-footer">
        <button type="button" className="btn btn-outline" data-bs-dismiss="modal">မလုပ်တော့ပါ</button>
        <button type="button" className="btn btn-primary" id="saveDraftBtn">သိမ်းမည်</button>
      </div>
    </div>
  </div>
</div>



<div className="modal fade" id="resubmitModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered modal-lg">
    <div className="modal-content">
      <div className="modal-header">
        <h5 className="modal-title">လိုင်စင် ပြန်လည် တင်သွင်းရန်</h5>
        <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="ပိတ်ရန်"></button>
      </div>

      <form id="resubmitForm" encType="multipart/form-data" data-no-native-submit={true}>
        <div className="modal-body">

          <div className="alert alert-danger py-2 px-3" style={{ fontSize: "12.5px" }}>
            <strong><i className="bi bi-x-octagon-fill"></i> ငြင်းပယ်ရသည့် အကြောင်းရင်း</strong>
            <div id="resubmitReasonText" style={{ marginTop: "4px" }}>-</div>
          </div>

          <div className="mb-3">
            <label className="form-label" htmlFor="resubmitLicenseNoInput">လိုင်စင်နံပါတ်</label>
            <input type="text" className="form-control" id="resubmitLicenseNoInput" readOnly disabled />
            <div className="form-text">
              လိုင်စင်နံပါတ် အမှားဖြစ်ပါက ဤနေရာမှ ပြင်၍ မရပါ — အက်ဒမင်ထံ ဆက်သွယ်ပါ။
            </div>
          </div>

          <div className="row g-3 mb-3">
            <div className="col-md-5">
              <label className="form-label" htmlFor="resubmitRegionSelect">တိုင်းဒေသကြီး / ပြည်နယ် <span className="text-danger">*</span></label>
              <select className="form-select" id="resubmitRegionSelect" name="region"></select>
            </div>
            <div className="col-md-7">
              <label className="form-label" htmlFor="resubmitAddressInput">အသေးစိတ် လိပ်စာ</label>
              <textarea className="form-control" id="resubmitAddressInput" name="address" rows={2} maxLength={255}></textarea>
            </div>
          </div>

          <div className="row g-3 mb-3">
            <div className="col-md-4">
              <label className="form-label" htmlFor="resubmitIssueDateInput">ထုတ်ပေးသည့်ရက် <span className="text-danger">*</span></label>
              <input type="date" className="form-control" id="resubmitIssueDateInput" name="issueDate" />
            </div>
            <div className="col-md-4">
              <label className="form-label" htmlFor="resubmitExpiryDateInput">သက်တမ်းကုန်ဆုံးရက် <span className="text-danger">*</span></label>
              <input type="date" className="form-control" id="resubmitExpiryDateInput" name="expiryDate" />
            </div>
            <div className="col-md-4">
              <label className="form-label" htmlFor="resubmitCapacityInput">ခွင့်ပြု ကြက်အရေအတွက် <span className="text-danger">*</span></label>
              <input type="text" className="form-control" id="resubmitCapacityInput" name="capacity" inputMode="numeric" data-my-digits-input={true} maxLength={7} autoComplete="off" />
            </div>
          </div>

          <div className="mb-2">
            <label className="form-label" htmlFor="resubmitDocumentFile">လိုင်စင် ဓာတ်ပုံ (JPG/PNG) <span className="text-danger">*</span></label>
            
            <input type="file" className="form-control" id="resubmitDocumentFile" name="document" accept=".jpg,.jpeg,.png,image/jpeg,image/png" />
            <div className="form-text">ပြန်လည်တင်သွင်းရာတွင် ဓာတ်ပုံ အသစ် ထည့်ရန် လိုအပ်ပါသည်။</div>
          </div>

          <div id="resubmitError" className="alert alert-danger py-2 px-3 mb-0" style={{ display: "none", fontSize: "13px" }}></div>
        </div>
      </form>

      <div className="modal-footer">
        <button type="button" className="btn btn-outline" data-bs-dismiss="modal">မလုပ်တော့ပါ</button>
        <button type="button" className="btn btn-primary" id="submitResubmitBtn">ပြန်လည် တင်သွင်းမည်</button>
      </div>
    </div>
  </div>
</div>



<div className="modal fade" id="renewLicenseModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered">
    <div className="modal-content">
      <div className="modal-header">
        <h5 className="modal-title">သက်တမ်းတိုး လျှောက်ထားရန်</h5>
        <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="ပိတ်ရန်"></button>
      </div>

      <form id="renewLicenseForm" encType="multipart/form-data" data-no-native-submit={true}>
        <div className="modal-body">

          <div className="mb-3" style={{ background: "var(--surface-2,#f6f7f9)", borderRadius: "8px", padding: "12px 14px", fontSize: "13px" }}>
            <div className="d-flex justify-content-between"><span style={{ color: "var(--muted)" }}>လိုင်စင်နံပါတ်</span>
              <strong id="renewLicenseNoLabel">-</strong></div>
            <div className="d-flex justify-content-between"><span style={{ color: "var(--muted)" }}>ဒေသ</span>
              <strong id="renewRegionLabel">-</strong></div>
            <div className="d-flex justify-content-between"><span style={{ color: "var(--muted)" }}>ထုတ်ပေးသည့်ရက်</span>
              <strong id="renewIssueDateLabel">-</strong></div>
            <div className="d-flex justify-content-between"><span style={{ color: "var(--muted)" }}>လက်ရှိ သက်တမ်းကုန်ဆုံးရက်</span>
              <strong id="renewCurrentExpiryLabel">-</strong></div>
            <div style={{ fontSize: "11.5px", color: "var(--muted)", marginTop: "6px" }}>
              <i className="bi bi-lock-fill"></i> အထက်ပါ အချက်အလက်များကို ပြောင်းလဲ၍ မရပါ။
            </div>
          </div>

          <div className="mb-3">
            <label className="form-label" htmlFor="renewExpiryInput">တောင်းဆိုသည့် သက်တမ်းကုန်ဆုံးရက် <span className="text-danger">*</span></label>
            <input type="date" className="form-control" id="renewExpiryInput" name="requestedExpiry" />
          </div>

          <div className="mb-3">
            <label className="form-label" htmlFor="renewDocumentFile">သက်တမ်းတိုးထားသည့် ဓာတ်ပုံ (JPG/PNG) <span className="text-danger">*</span></label>
            <input type="file" className="form-control" id="renewDocumentFile" name="document" accept=".jpg,.jpeg,.png,image/jpeg,image/png" />
            <div className="form-text">ဓာတ်ပုံ အသစ် မပါဘဲ အက်ဒမင်မှ အတည်ပြု၍ မရပါ။</div>
          </div>

          <div className="alert alert-warning py-2 px-3 mb-0" style={{ fontSize: "12.5px" }}>
            သက်တမ်းတိုးခြင်းဖြင့် ကန့်သတ်ချက် မတိုးပါ။ ကြက်အရေအတွက် တိုးလိုပါက သီးခြား လျှောက်လွှာ တင်ရပါမည်။
          </div>

          <div id="renewLicenseError" className="alert alert-danger py-2 px-3 mt-2 mb-0" style={{ display: "none", fontSize: "13px" }}></div>
        </div>
      </form>

      <div className="modal-footer">
        <button type="button" className="btn btn-outline" data-bs-dismiss="modal">မလုပ်တော့ပါ</button>
        <button type="button" className="btn btn-primary" id="submitRenewalBtn">လျှောက်လွှာ တင်မည်</button>
      </div>
    </div>
  </div>
</div>



<div className="modal fade" id="capacityChangeModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered">
    <div className="modal-content">
      <div className="modal-header">
        <h5 className="modal-title">ကန့်သတ်ချက် ပြင်ဆင်ရန် လျှောက်ထားခြင်း</h5>
        <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="ပိတ်ရန်"></button>
      </div>
      <div className="modal-body">

        <div className="mb-3" style={{ background: "var(--surface-2,#f6f7f9)", borderRadius: "8px", padding: "12px 14px", fontSize: "13px" }}>
          <div className="d-flex justify-content-between"><span style={{ color: "var(--muted)" }}>လိုင်စင်နံပါတ်</span>
            <strong id="capacityLicenseNoLabel">-</strong></div>
          <div className="d-flex justify-content-between"><span style={{ color: "var(--muted)" }}>လက်ရှိ ကန့်သတ်ချက်</span>
            <strong id="capacityCurrentLabel">-</strong></div>
          <div className="d-flex justify-content-between"><span style={{ color: "var(--muted)" }}>ကြက်ခြံများတွင် သုံးပြီး</span>
            <strong id="capacityAllocatedLabel">-</strong></div>
        </div>

        <div className="mb-3">
          <label className="form-label" htmlFor="capacityRequestedInput">တောင်းဆိုသည့် ကန့်သတ်ချက် <span className="text-danger">*</span></label>
          <input type="number" className="form-control" id="capacityRequestedInput" min={1} step={1} inputMode="numeric" />
          <div className="form-text">သုံးပြီးသား အရေအတွက်ထက် နည်း၍ မရပါ။</div>
        </div>

        <div className="mb-2">
          <label className="form-label" htmlFor="capacityReasonInput">အကြောင်းပြချက် <span className="text-danger">*</span></label>
          <textarea className="form-control" id="capacityReasonInput" rows={2} maxLength={500}></textarea>
        </div>

        <div id="capacityChangeError" className="alert alert-danger py-2 px-3 mb-0" style={{ display: "none", fontSize: "13px" }}></div>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-outline" data-bs-dismiss="modal">မလုပ်တော့ပါ</button>
        <button type="button" className="btn btn-primary" id="submitCapacityChangeBtn">လျှောက်လွှာ တင်မည်</button>
      </div>
    </div>
  </div>
</div>



<div className="modal fade" id="licenseHistoryModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-lg modal-dialog-centered">
    <div className="modal-content">
      <div className="modal-header">
        <h5 className="modal-title">လိုင်စင် မှတ်တမ်း</h5>
        <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="ပိတ်ရန်"></button>
      </div>
      <div className="modal-body">
        <div className="table-responsive">
          <table className="table table-sm align-middle">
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
            <tbody id="licenseHistoryBody"></tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</div>


      
      



<div className="card mt-3 profile-tab-pane" id="myPostsSection" data-pane="posts" style={{ padding: "26px", display: "none" }}>
  <div className="section-heading d-flex justify-content-between align-items-center flex-wrap gap-2">
    <h2 className="mb-0">ပို့စ်များ</h2>
    <button type="button" id="addSalesPostBtn" className="btn btn-gold btn-sm">
      <i className="bi bi-plus-lg"></i>
      <span>ရောင်းရန် ပို့စ်အသစ်</span>
    </button>
  </div>
  <p style={{ fontSize: "12.5px", color: "var(--muted)", margin: "-4px 0 14px" }}>
    တင်သွင်းလိုက်သော ပို့စ်သည် အက်ဒမင် အတည်ပြုပြီးမှသာ စျေးကွက်စာမျက်နှာတွင် အများမြင်ရပါမည်။
  </p>

  
  <div className="row g-3" id="myPostsGrid">
    <div className="col-12 card text-center" style={{ padding: "30px", color: "var(--muted)" }}>
      <span>တင်နေသည်...</span>
    </div>
  </div>
</div>


<div className="modal fade" id="salesPostModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered">
    <div className="modal-content">
      <div className="modal-body p-4">
        <h3 className="h5 mb-3 modal-title">ရောင်းရန်ပို့စ်အသစ်</h3>
        <form id="salesPostForm">
          
          <div className="mb-3">
            <label className="form-label" htmlFor="salesPostLocationInput">တည်နေရာ (Location)</label>
            <select className="form-control" id="salesPostLocationInput">
              <option defaultValue="">-- ဒေသ ရွေးချယ်ပါ --</option>
            </select>
            <small className="text-muted" id="salesPostLocationHint"></small>
          </div>
          <div className="mb-3">
            <label className="form-label" htmlFor="salesPostPhoneInput">ဆက်သွယ်ရန် ဖုန်းနံပါတ်</label>
            
            <input type="tel" data-my-digits-input={true} className="form-control" id="salesPostPhoneInput" readOnly />
          </div>
          <div className="mb-3">
            <label className="form-label">ငွေလွှဲနည်းလမ်းများ (Payment Methods)</label>
            <div id="salesPostPaymentMethods" className="form-control" style={{ minHeight: "44px", height: "auto", background: "var(--surface-2,#f8f9fa)" }}></div>
          </div>
          
          <div className="mb-3">
            <label className="form-label" htmlFor="salesPostBatchInput">ကြက်ခြံ / Batch</label>
            <select className="form-control" id="salesPostBatchInput" disabled>
              <option defaultValue="">အရင်ဆုံး ဒေသ ရွေးချယ်ပါ</option>
            </select>
            <small className="text-muted" id="salesPostBatchHint"></small>
          </div>
          
          <div className="mb-3">
            <label className="form-label" htmlFor="salesPostFarmAddressInput">ကြက်ခြံ၏ နေရပ်လိပ်စာ အတိအကျ</label>
            <input type="text" className="form-control" id="salesPostFarmAddressInput" placeholder="ဥပမာ - အမှတ်(၁၂၃)၊ ..." />
          </div>
          <div className="mb-3">
            <label className="form-label" htmlFor="salesPostDescriptionInput">အသေးစိတ်အချက်အလက်</label>
            <textarea className="form-control" id="salesPostDescriptionInput" rows={3}></textarea>
          </div>
          <div className="mb-3">
            <label className="form-label" htmlFor="salesPostQuantityInput">အရေအတွက် (ကောင်)</label>
            
            <input type="text" inputMode="numeric" data-my-digits-input={true} className="form-control" id="salesPostQuantityInput" placeholder="ဥပမာ - ၁၀၀" />
            <small className="text-muted">အနည်းဆုံး ၁၀၀ ကောင်မှ စတင် ပို့စ်တင်နိုင်ပါသည်။</small>
          </div>
          <div className="row g-2 mb-3">
            <div className="col-7">
              <label className="form-label" htmlFor="salesPostWeightInput">ပျမ်းမျှ အလေးချိန်</label>
              <input type="text" inputMode="decimal" data-my-digits-input={true} className="form-control" id="salesPostWeightInput" placeholder="ဥပမာ - ၂" />
            </div>
            <div className="col-5">
              <label className="form-label" htmlFor="salesPostWeightUnitInput">ယူနစ်</label>
              <select className="form-control" id="salesPostWeightUnitInput">
                <option defaultValue="VISS">ပိဿာ</option>
                <option defaultValue="KG">ကီလို</option>
              </select>
            </div>
          </div>
          <div className="row g-2 mb-3">
            <div className="col-7">
              <label className="form-label" htmlFor="salesPostPriceInput">ဈေးနှုန်း</label>
              <input type="text" inputMode="decimal" data-my-digits-input={true} className="form-control" id="salesPostPriceInput" placeholder="ဥပမာ - ၁၂၀၀၀" />
            </div>
            <div className="col-5">
              <label className="form-label" htmlFor="salesPostPriceUnitInput">ယူနစ်</label>
              <select className="form-control" id="salesPostPriceUnitInput">
                <option defaultValue="PER_VISS">တစ်ပိဿာ</option>
                <option defaultValue="PER_BIRD">တစ်ကောင်</option>
              </select>
            </div>
          </div>
          <div className="mb-3">
            <label className="form-label" htmlFor="salesPostPhotoInput">ပုံတင်ရန် (ခြံနှင့် ကြက်များ)</label>
            <input type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" className="form-control" id="salesPostPhotoInput" />
            <div className="form-text">JPG/PNG ဓာတ်ပုံဖိုင်သာ လက်ခံပါသည်။</div>
          </div>
        </form>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal"><span>မလုပ်တော့ပါ</span></button>
        <button type="button" className="btn btn-gold" id="saveSalesPostBtn"><i className="bi bi-check-lg"></i> <span>တင်မည်</span></button>
      </div>
    </div>
  </div>
</div>


<div className="modal fade" id="myPostDetailModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered">
    <div className="modal-content">
      <div className="modal-body p-4">
        <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
          <h3 className="h6 mb-0" id="myPostDetailTitle" style={{ flex: "1" }}></h3>
          <span className="badge" id="myPostDetailStatus"></span>
        </div>
        <p className="text-muted mb-2" id="myPostDetailRejectionReason" style={{ fontSize: "12.5px", display: "none" }}></p>
        <img id="myPostDetailPhoto" src="" alt="" style={{ display: "none", width: "100%", maxHeight: "280px", objectFit: "cover", borderRadius: "8px", marginBottom: "12px" }} />
        <p id="myPostDetailDescription" style={{ whiteSpace: "pre-wrap" }}></p>
        <div className="d-flex flex-wrap gap-2 mt-3" id="myPostDetailChips"></div>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal"><span>ပိတ်မည်</span></button>
      </div>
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
  "/shared/assets/js/myanmar-locations.js",
  "/farmer/assets/js/profile-page.js",
  "/farmer/assets/js/license-section.js",
  "/farmer/assets/js/warning-section.js",
  "/farmer/assets/js/posts-section.js"
]} />
    </>
  );
}
