/**
 * Ported from admin/content-library.jsp — exact legacy markup, styles, and script order.
 */
import type { Metadata } from "next";
import LegacyScripts from "@/components/LegacyScripts";

export const metadata: Metadata = {
  title: "အကြောင်းအရာ စီမံမှု | Broiler Admin",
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

    
    <a className="nav-link active" href="/admin/content-library">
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
      
      <h1 className="i18n" data-my="အကြောင်းအရာ စီမံမှု" data-en="အကြောင်းအရာ စီမံမှု">အကြောင်းအရာ စီမံမှု</h1>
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
        <div className="filter-tabs" id="contentLibraryTabs">
          <button type="button" data-panel="breeds" className="active">
            <i className="bi bi-egg-fried"></i>
            <span>ကြက်မျိုးစိတ်များ</span>
          </button>
          <button type="button" data-panel="faqs">
            <i className="bi bi-question-circle-fill"></i>
            <span>မေးလေ့ရှိသောမေးခွန်းများ</span>
          </button>
          <button type="button" data-panel="articles">
            <i className="bi bi-journal-richtext"></i>
            <span>ဗဟုသုတဆောင်းပါးများ</span>
          </button>
        </div>
      </div>

      
      <section id="breedsPanel">
        <div className="page-header">
          <div className="page-header-actions">
            <button className="btn btn-outline" id="manageFamiliesBtn">
              <i className="bi bi-tags"></i>
              <span>မျိုးရင်းများ စီမံရန်</span>
            </button>
            <button className="btn btn-gold" id="addBreedBtn">
              <i className="bi bi-plus-lg"></i>
              <span>မျိုးစိတ်အသစ်ထည့်ရန်</span>
            </button>
          </div>
        </div>

        <div className="toolbar">
          
          <div className="filter-tabs" id="breedFamilyTabs"></div>
          <span className="results-count" id="breedResultsCount"></span>
        </div>

        <section className="breed-grid" id="breedGrid">
          <p className="text-center" style={{ gridColumn: "1/-1", padding: "30px", color: "var(--muted)" }}>တင်နေသည်...</p>
        </section>

        
        <div id="breedsPagination"></div>
      </section>

      
      <section id="faqsPanel" hidden>
        <div className="page-header">
          <button className="btn btn-gold" id="addFaqBtn">
            <i className="bi bi-plus-lg"></i>
            <span>မေးခွန်းအသစ်ထည့်ရန်</span>
          </button>
        </div>

        <div className="accordion" id="faqAccordion">
          <div className="card text-center" style={{ padding: "30px", color: "var(--muted)" }}>
            <span>တင်နေသည်...</span>
          </div>
        </div>

        
        <div id="faqsPagination"></div>
      </section>

      
      <section id="articlesPanel" hidden>
        <div className="page-header">
          <div className="page-header-actions">
            <button className="btn btn-outline" id="manageCategoriesBtn">
              <i className="bi bi-tags"></i>
              <span>အမျိုးအစားများ စီမံရန်</span>
            </button>
            <button className="btn btn-gold" id="addArticleBtn">
              <i className="bi bi-plus-lg"></i>
              <span>ဆောင်းပါးအသစ်ရေးရန်</span>
            </button>
          </div>
        </div>

        <div className="toolbar">
          
          <div className="filter-tabs" id="articleCategoryTabs"></div>
          <span className="results-count" id="articleResultsCount"></span>
        </div>

        <section className="article-grid" id="articleGrid">
          <p className="text-center" style={{ gridColumn: "1/-1", padding: "30px", color: "var(--muted)" }}>တင်နေသည်...</p>
        </section>

        
        <div id="articlesPagination"></div>
      </section>
    </main>
  </div>
</div>




<div className="modal fade" id="familyManagerModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered">
    <div className="modal-content modal-accent-gold">
      <div className="modal-body p-4">
        <h3 className="h5 mb-1">ကြက်မျိုးရင်းများ</h3>

        <form id="familyAddForm" className="d-flex gap-2 mb-3">
          <input type="text" className="form-control" id="familyNameInput" placeholder="မျိုးရင်းအမည် (ဥပမာ - ကြက်မဲ)" maxLength={100} required />
          <button type="submit" className="btn btn-gold flex-shrink-0" id="familyAddBtn">
            <i className="bi bi-plus-lg"></i>
            <span>ထည့်မည်</span>
          </button>
        </form>

        <ul className="family-manager-list" id="familyManagerList"></ul>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal">
          <span>ပိတ်မည်</span>
        </button>
      </div>
    </div>
  </div>
</div>


<div className="modal fade" id="breedModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered modal-lg">
    <div className="modal-content modal-accent-gold">
      <div className="modal-body p-4">
        <h3 className="h5 mb-3" id="breedModalTitle">မျိုးစိတ်အသစ်ထည့်ရန်</h3>
        <form id="breedForm">
          <input type="hidden" id="breedIdInput" />
          <div className="row g-3">
            <div className="col-md-7">
              <label className="form-label">မျိုးစိတ်အမည်</label>
              <input type="text" className="form-control" id="breedNameInput" required />
            </div>
            <div className="col-md-5">
              
              <label className="form-label" htmlFor="breedFamilyInput">မျိုးရင်း</label>
              <select className="form-select" id="breedFamilyInput"></select>
            </div>
            <div className="col-md-6">
              <label className="form-label">ပျမ်းမျှစျေးကွက်အလေးချိန် (ကီလို)</label>
              
              <input type="text" inputMode="decimal" data-my-digits-input={true} className="form-control" id="breedWeightInput" />
            </div>
            <div className="col-md-6">
              <label className="form-label">ကြီးထွားကာလ (ရက်)</label>
              <input type="text" inputMode="numeric" data-my-digits-input={true} className="form-control" id="breedGrowthInput" />
            </div>
            <div className="col-md-12">
              <label className="form-label">အကြောင်းအရာ / အသေးစိတ်ဖော်ပြချက်</label>
              <textarea className="form-control" id="breedDescriptionInput" rows={3}></textarea>
            </div>
            <div className="col-md-12">
              <label className="form-label">ဓာတ်ပုံ</label>
              <input type="file" accept=".jpg,.jpeg,.png" className="form-control" id="breedImageInput" />
              <div id="breedImagePreviewWrap" className="mt-2" style={{ display: "none" }}>
                <img id="breedImagePreview" src="" alt="" style={{ maxWidth: "120px", maxHeight: "90px", objectFit: "cover", borderRadius: "8px", border: "1px solid var(--line)" }} />
              </div>
            </div>
          </div>
        </form>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal">
          <span>မလုပ်တော့ပါ</span>
        </button>
        <button type="button" className="btn btn-gold" id="saveBreedBtn">
          <i className="bi bi-check-lg"></i>
          <span>သိမ်းမည်</span>
        </button>
      </div>
    </div>
  </div>
</div>


<div className="modal fade" id="deleteBreedModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered">
    <div className="modal-content">
      <div className="modal-body p-4">
        <div className="modal-icon"><i className="bi bi-exclamation-triangle-fill"></i></div>
        <h3 className="h5 mb-2 modal-title">ဤမျိုးစိတ်ကို ဖျက်သိမ်းမှာ သေချာပါသလား?</h3>
        <p className="mb-0" style={{ fontSize: "13.5px", color: "var(--muted)" }}>ဤလုပ်ဆောင်ချက်ကို ပြန်လည်ပြင်ဆင်၍ မရပါ။</p>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal">
          <span>မဖျက်ပါ</span>
        </button>
        <button type="button" className="btn btn-danger" id="confirmDeleteBreed">
          <i className="bi bi-trash-fill"></i>
          <span>ဖျက်သိမ်းမည်</span>
        </button>
      </div>
    </div>
  </div>
</div>


<div className="modal fade" id="breedDetailsModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered modal-lg">
    <div className="modal-content modal-accent-gold">
      <div className="modal-body p-4">
        <div className="d-flex align-items-center gap-3 mb-3">
          
          <img id="breedDetailsImage" src="" alt="" style={{ width: "64px", height: "64px", objectFit: "cover", borderRadius: "10px", display: "none" }} />
          <div>
            <h3 className="h5 mb-1" id="breedDetailsName"></h3>
            <p className="mb-0" style={{ fontSize: "12.5px", color: "var(--muted)" }} id="breedDetailsMeta"></p>
          </div>
        </div>
        <div style={{ whiteSpace: "pre-wrap", fontSize: "13.5px", lineHeight: "1.6" }} id="breedDetailsDescription"></div>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal">
          <span>ပိတ်မည်</span>
        </button>
      </div>
    </div>
  </div>
</div>




<div className="modal fade" id="faqModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered modal-lg">
    <div className="modal-content modal-accent-gold">
      <div className="modal-body p-4">
        <h3 className="h5 mb-3" id="faqModalTitle">မေးခွန်းအသစ်ထည့်ရန်</h3>
        <form id="faqForm">
          <input type="hidden" id="faqIdInput" />
          <div className="row g-3">
            <div className="col-md-12">
              <label className="form-label">မေးခွန်း</label>
              <input type="text" className="form-control" id="faqQuestionInput" required />
            </div>
            <div className="col-md-12">
              <label className="form-label">အဖြေ</label>
              <textarea className="form-control" id="faqAnswerInput" rows={4}></textarea>
            </div>
          </div>
        </form>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal">
          <span>မလုပ်တော့ပါ</span>
        </button>
        <button type="button" className="btn btn-gold" id="saveFaqBtn">
          <i className="bi bi-check-lg"></i>
          <span>သိမ်းမည်</span>
        </button>
      </div>
    </div>
  </div>
</div>


<div className="modal fade" id="deleteFaqModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered">
    <div className="modal-content">
      <div className="modal-body p-4">
        <div className="modal-icon"><i className="bi bi-exclamation-triangle-fill"></i></div>
        <h3 className="h5 mb-2 modal-title">ဤမေးခွန်းကို ဖျက်သိမ်းမှာ သေချက်ပါသလား?</h3>
        <p className="mb-0" style={{ fontSize: "13.5px", color: "var(--muted)" }}>ဤလုပ်ဆောင်ချက်ကို ပြန်လည်ပြင်ဆင်၍ မရပါ။</p>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal">
          <span>မဖျက်ပါ</span>
        </button>
        <button type="button" className="btn btn-danger" id="confirmDeleteFaq">
          <i className="bi bi-trash-fill"></i>
          <span>ဖျက်သိမ်းမည်</span>
        </button>
      </div>
    </div>
  </div>
</div>




<div className="modal fade" id="categoryManagerModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered">
    <div className="modal-content modal-accent-gold">
      <div className="modal-body p-4">
        <h3 className="h5 mb-1">ဆောင်းပါး အမျိုးအစားများ</h3>

        <form id="categoryAddForm" className="d-flex gap-2 mb-3">
          <input type="text" className="form-control" id="categoryNameInput" placeholder="အမျိုးအစားအမည် (ဥပမာ - အစာကျွေးမွေးနည်း)" maxLength={100} required />
          <button type="submit" className="btn btn-gold flex-shrink-0" id="categoryAddBtn">
            <i className="bi bi-plus-lg"></i>
            <span>ထည့်မည်</span>
          </button>
        </form>

        <ul className="family-manager-list" id="categoryManagerList"></ul>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal">
          <span>ပိတ်မည်</span>
        </button>
      </div>
    </div>
  </div>
</div>


<div className="modal fade" id="articleModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered modal-lg">
    <div className="modal-content modal-accent-gold">
      <div className="modal-body p-4">
        <h3 className="h5 mb-3" id="articleModalTitle">ဆောင်းပါးအသစ်ရေးရန်</h3>
        <form id="articleForm">
          <input type="hidden" id="articleIdInput" />
          <div className="row g-3">
            <div className="col-md-7">
              <label className="form-label" htmlFor="articleTitleMyInput">ခေါင်းစဉ်</label>
              <input type="text" className="form-control" id="articleTitleMyInput" required />
            </div>
            <div className="col-md-5">
              
              <label className="form-label" htmlFor="articleCategoryInput">အမျိုးအစား</label>
              <select className="form-select" id="articleCategoryInput"></select>
            </div>
            <div className="col-md-12">
              <label className="form-label" htmlFor="articleContentMyInput">အကြောင်းအရာ</label>
              <textarea className="form-control" id="articleContentMyInput" rows={6} required></textarea>
            </div>
            <div className="col-md-6">
              <label className="form-label" htmlFor="articleImageInput">ဓာတ်ပုံ</label>
              <input type="file" accept=".jpg,.jpeg,.png" className="form-control" id="articleImageInput" />
              <div id="articleImagePreviewWrap" className="mt-2" style={{ display: "none" }}>
                <img id="articleImagePreview" src="" alt="" style={{ maxWidth: "120px", maxHeight: "90px", objectFit: "cover", borderRadius: "8px", border: "1px solid var(--line)" }} />
              </div>
            </div>
            <div className="col-md-6">
              <label className="form-label" htmlFor="articleDocumentInput">PDF ဖိုင်</label>
              <input type="file" accept=".pdf" className="form-control" id="articleDocumentInput" />
              <div id="articleDocumentCurrentWrap" className="mt-2" style={{ display: "none" }}>
                <a id="articleDocumentCurrentLink" href="#" target="_blank" rel="noopener">
                  <i className="bi bi-file-earmark-pdf-fill"></i>
                  <span>လက်ရှိ ဖိုင်ကို ကြည့်ရန်</span>
                </a>
              </div>
            </div>
          </div>
        </form>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal">
          <span>မလုပ်တော့ပါ</span>
        </button>
        <button type="button" className="btn btn-gold" id="saveArticleBtn">
          <i className="bi bi-check-lg"></i>
          <span>သိမ်းမည်</span>
        </button>
      </div>
    </div>
  </div>
</div>


<div className="modal fade" id="deleteArticleModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered">
    <div className="modal-content">
      <div className="modal-body p-4">
        <div className="modal-icon"><i className="bi bi-exclamation-triangle-fill"></i></div>
        <h3 className="h5 mb-2 modal-title">ဤဆောင်းပါးကို ဖျက်သိမ်းမှာ သေချာပါသလား?</h3>
        <p className="mb-0" style={{ fontSize: "13.5px", color: "var(--muted)" }}>ဤလုပ်ဆောင်ချက်ကို ပြန်လည်ပြင်ဆင်၍ မရပါ။</p>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal">
          <span>မဖျက်ပါ</span>
        </button>
        <button type="button" className="btn btn-danger" id="confirmDeleteArticle">
          <i className="bi bi-trash-fill"></i>
          <span>ဖျက်သိမ်းမည်</span>
        </button>
      </div>
    </div>
  </div>
</div>


<div className="modal fade" id="articleDetailsModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered modal-lg">
    <div className="modal-content modal-accent-gold">
      <div className="modal-body p-4">
        <img id="articleDetailsImage" src="" alt="" style={{ display: "none", width: "100%", maxHeight: "220px", objectFit: "cover", borderRadius: "10px", marginBottom: "14px" }} />
        <h3 className="h5 mb-1" id="articleDetailsTitle"></h3>
        <p className="mb-3" style={{ fontSize: "12.5px", color: "var(--muted)" }} id="articleDetailsMeta"></p>
        <div style={{ whiteSpace: "pre-wrap", fontSize: "13.5px", lineHeight: "1.6" }} id="articleDetailsContent"></div>
      </div>
      <div className="modal-footer">
        <a id="articleDetailsDocumentLink" href="#" target="_blank" rel="noopener" className="btn btn-outline me-auto" style={{ display: "none" }}>
          <i className="bi bi-file-earmark-pdf-fill"></i>
          <span>PDF ဒေါင်းလုဒ်</span>
        </a>
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal">
          <span>ပိတ်မည်</span>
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
  "/admin/assets/js/breeds-page.js",
  "/admin/assets/js/faqs-page.js",
  "/admin/assets/js/articles-page.js",
  "/admin/assets/js/content-library-page.js"
]} />
    </>
  );
}
