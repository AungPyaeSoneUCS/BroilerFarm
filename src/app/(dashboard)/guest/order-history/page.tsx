/**
 * Ported from guest/order-history.jsp — exact legacy markup, styles, and script order.
 */
import type { Metadata } from "next";
import LegacyScripts from "@/components/LegacyScripts";

export const metadata: Metadata = {
  title: "ပိုစ့်နှင့်အော်ဒါများ | Broiler Farming System",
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
      <div className="brand-tag">ကြက်ဝယ်သူ</div>
    </div>
  </div>

  <nav className="sidebar-nav">
    <a className="nav-link " href="/guest">
      <i className="bi bi-speedometer2"></i>
      <span>ပင်မစာမျက်နှာ</span>
    </a>
    
    <a className="nav-link " href="/guest/learn">
      <i className="bi bi-mortarboard-fill"></i>
      <span>လေ့လာရန်</span>
    </a>
    <a className="nav-link " href="/guest/marketplace">
      <i className="bi bi-shop"></i>
      <span>စျေးကွက်</span>
    </a>
    
    <a className="nav-link active" href="/guest/order-history" style={{ position: "relative" }}>
      <i className="bi bi-receipt-cutoff"></i>
      <span>ပိုစ့်နှင့်အော်ဒါများ</span>
      
      <span id="orderHistoryNavBadge" title="ဖတ်ရှုရန် ကျန်ရှိသည်" style={{ display: "none", position: "absolute", top: "5px", right: "8px", background: "#f59e0b", color: "#fff", borderRadius: "50%", minWidth: "16px", height: "16px", padding: "0 4px", alignItems: "center", justifyContent: "center", fontSize: "9px", lineHeight: "1", boxShadow: "0 1px 3px rgba(0,0,0,0.3)" }}>
        <i className="bi bi-bell-fill"></i>
      </span>
    </a>
    <a className="nav-link " href="/guest/feedback">
      <i className="bi bi-chat-square-text-fill"></i>
      <span>အကြံပြုချက်</span>
    </a>
  </nav>

  <div className="sidebar-footer">
    <a className="nav-link " href="/guest/profile">
      <i className="bi bi-person-circle"></i>
      <span>ပရိုဖိုင်</span>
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
      <h1>ပိုစ့်နှင့်အော်ဒါများ</h1>
    </div>
  </div>
  <div className="topbar-actions">
    <div className="admin-profile">
      <div className="avatar">?</div>
      <div>
        <div className="name">-</div>
        <div className="role">ကြက်ဝယ်သူ</div>
      </div>
    </div>
  </div>
</header>


    <main className="content">
      
      <div className="toolbar">
        <div className="filter-tabs" id="orderHistoryTabs">
          <button type="button" data-tab="orders" className="active">
            <i className="bi bi-receipt"></i>
            <span>အော်ဒါများ</span>
          </button>
          <button type="button" data-tab="posts" style={{ position: "relative" }}>
            <i className="bi bi-clipboard2-check"></i>
            <span>ပိုစ့်များ</span>
            <span id="postsTabBadge" className="tab-badge" style={{ display: "none" }}></span>
          </button>
        </div>
      </div>

      <div className="order-history-pane" data-pane="orders">
        <div className="d-flex justify-content-between align-items-center mb-3 gap-2 flex-wrap">
          <select className="form-select" id="orderStatusFilter" style={{ maxWidth: "240px" }}>
            <option defaultValue="">အခြေအနေ အားလုံး</option>
            <option defaultValue="PENDING">စိစစ်ရန် စောင့်ဆိုင်းဆဲ</option>
            <option defaultValue="ACCEPTED">လက်ခံပြီး</option>
            <option defaultValue="REJECTED">ငြင်းပယ်ပြီး</option>
          </select>
        </div>

        <div className="card" style={{ padding: "0", overflow: "hidden" }}>
          <div style={{ overflowX: "auto", maxHeight: "70vh" }}>
            <table className="order-table">
              <thead>
                <tr>
                  <th>အော်ဒါတင်သည့်ရက်</th>
                  <th>ရောင်းရန်ပို့စ်</th>
                  <th>ရောင်းသူ</th>
                  <th>အရေအတွက်</th>
                  <th>ပျမ်းမျှ အလေးချိန်</th>
                  <th>တစ်ပိဿာဈေး</th>
                  <th>စုစုပေါင်း</th>
                  <th>ငွေလွှဲနံပါတ်</th>
                  <th>အခြေအနေ</th>
                  <th></th>
                </tr>
              </thead>
              <tbody id="orderHistoryBody">
                <tr><td colSpan={10} className="text-center" style={{ padding: "30px", color: "var(--muted)" }}>တင်နေသည်...</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="order-history-pane" data-pane="posts" style={{ display: "none" }}>
        



<div className="card mt-3" style={{ padding: "26px" }}>
  <div className="section-heading d-flex justify-content-between align-items-center flex-wrap gap-2">
    <h2 className="mb-0">အဝယ်ပိုစ့်များ</h2>
    <button type="button" id="addBuyRequestBtn" className="btn btn-gold btn-sm">
      <i className="bi bi-plus-lg"></i>
      <span>အဝယ်ပိုစ့် အသစ်တင်ရန်</span>
    </button>
  </div>
  <p style={{ fontSize: "12.5px", color: "var(--muted)", margin: "-4px 0 14px" }}>
    တင်သွင်းလိုက်သော ပို့စ်သည် အက်ဒမင် အတည်ပြုပြီးမှသာ စျေးကွက်စာမျက်နှာတွင် အများမြင်ရပါမည်။
  </p>

  
  <div className="row g-3" id="myPostsGrid" data-page-size="4" data-pager="#myPostsPagination">
    <div className="col-12 card text-center" style={{ padding: "30px", color: "var(--muted)" }}>
      <span>တင်နေသည်...</span>
    </div>
  </div>

  
  <div id="myPostsPagination"></div>
</div>


<div className="modal fade" id="buyRequestModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered">
    <div className="modal-content">
      <div className="modal-body p-4">
        <h3 className="h5 mb-3 modal-title">အဝယ်ပိုစ့် အသစ်တင်ရန်</h3>
        <form id="buyRequestForm">
          
          <div className="mb-3">
            <label className="form-label" htmlFor="buyRequestLocationInput">တည်နေရာ</label>
            <input type="text" className="form-control" id="buyRequestLocationInput" readOnly />
          </div>
          <div className="mb-3">
            <label className="form-label" htmlFor="buyRequestPhoneInput">ဆက်သွယ်ရန် ဖုန်းနံပါတ်</label>
            
            <input type="tel" inputMode="numeric" data-my-digits-input={true} className="form-control" id="buyRequestPhoneInput" readOnly />
          </div>

          
          <div className="mb-3">
            <label className="form-label" htmlFor="buyRequestQuantityInput">
              လိုချင်သော အကောင်အရေအတွက် <span className="text-danger">*</span>
            </label>
            <input type="text" inputMode="numeric" data-my-digits-input={true} className="form-control" id="buyRequestQuantityInput" />
          </div>
          <div className="mb-3">
            <label className="form-label" htmlFor="buyRequestTargetPriceInput">
              ခြံဖမ်းဈေး (တစ်ပိဿာ) <span className="text-danger">*</span>
            </label>
            <div className="input-group">
              <input type="text" inputMode="decimal" data-my-digits-input={true} className="form-control" id="buyRequestTargetPriceInput" />
              <span className="input-group-text">ကျပ်</span>
            </div>
          </div>

        </form>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal">
          <span>မလုပ်တော့ပါ</span>
        </button>
        <button type="button" className="btn btn-primary" id="saveBuyRequestBtn">
          <i className="bi bi-check-lg"></i>
          <span>တင်မည်</span>
        </button>
      </div>
    </div>
  </div>
</div>

      </div>
    </main>
  </div>
</div>






<div className="modal fade" id="offerCheckoutModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered modal-dialog-scrollable modal-lg">
    <div className="modal-content">
      <div className="modal-body p-4">
        <h3 className="h5 mb-1 modal-title">ကမ်းလှမ်းချက်ကို လက်ခံပြီး ငွေလွှဲရန်</h3>
        <p className="text-muted mb-3" id="checkoutOfferTitle" style={{ fontSize: "13px" }}></p>

        
        <form id="offerCheckoutForm">
          <input type="hidden" id="checkoutOfferId" />

          <div className="mb-3">
            <label className="form-label" htmlFor="checkoutQuantityInput">အရေအတွက် (ကောင်)</label>
            <input type="text" inputMode="numeric" data-my-digits-input={true} className="form-control" id="checkoutQuantityInput" readOnly />
            <small className="text-muted" id="checkoutQuantityHint"></small>
          </div>

          
          <div className="mb-3 p-3" style={{ background: "var(--surface-2,#f8f9fa)", borderRadius: "10px" }}>
            <div className="d-flex justify-content-between" style={{ fontSize: "13px", padding: "3px 0" }}>
              <span className="text-muted">ရောင်းသူ</span><strong id="checkoutSellerName"></strong>
            </div>
            <div className="d-flex justify-content-between" style={{ fontSize: "13px", padding: "3px 0" }}>
              <span className="text-muted">ဖုန်းနံပါတ်</span><strong id="checkoutSellerPhone"></strong>
            </div>
            <div className="d-flex justify-content-between" style={{ fontSize: "13px", padding: "3px 0" }}>
              <span className="text-muted">ကြက်ခြံ လိပ်စာ</span><strong id="checkoutFarmAddress" className="text-end"></strong>
            </div>
            <hr className="my-2" />
            <div className="d-flex justify-content-between" style={{ fontSize: "13px", padding: "3px 0" }}>
              <span className="text-muted">ပျမ်းမျှပိဿာ</span><strong id="checkoutWeight"></strong>
            </div>
            <div className="d-flex justify-content-between" style={{ fontSize: "13px", padding: "3px 0" }}>
              <span className="text-muted">တစ်ပိဿာဈေး</span><strong id="checkoutUnitPrice"></strong>
            </div>
            <hr className="my-2" />
            <div className="d-flex justify-content-between align-items-center">
              <span className="text-muted" style={{ fontSize: "13px" }}>စုစုပေါင်းကုန်ကျစရိတ်</span>
              <strong id="checkoutTotal" style={{ fontSize: "19px" }}></strong>
            </div>
          </div>

          
          <div id="checkoutMaxAmountNotice" className="mb-3 p-3" style={{ display: "none", background: "#fee2e2", border: "1px solid #f5a3a3", borderRadius: "8px" }}>
            <div style={{ fontWeight: "600" }}>
              <i className="bi bi-exclamation-triangle-fill"></i>
              အော်ဒါ တစ်ခုလျှင် အများဆုံး ၅၀ သိန်း (၅,၀၀၀,၀၀၀ ကျပ်) သာ ခွင့်ပြုပါသည်။ ဤကမ်းလှမ်းချက်ကို
              လက်ခံ၍ မရပါ၊ ကြက်ခြံ ပိုင်ရှင်ထံသို့ တိုက်ရိုက်ဆက်သွယ် ဝယ်ယူနိုင်ပါတယ်။
            </div>
          </div>

          <div id="checkoutFields">
            <div className="mb-3">
              <label className="form-label" htmlFor="checkoutPaymentMethodSelect">ငွေလွှဲနည်းလမ်း</label>
              <select className="form-select" id="checkoutPaymentMethodSelect">
                <option defaultValue="">ရွေးချယ်ပါ</option>
              </select>
              <div id="checkoutPaymentDetail" className="mt-2 p-2" style={{ display: "none", background: "#fff8e1", border: "1px dashed var(--gold-500,#f59e0b)", borderRadius: "8px" }}>
                <div style={{ fontSize: "12px", color: "var(--muted)" }}>လွှဲရမည့် ဖုန်းနံပါတ်</div>
                <div className="d-flex align-items-center gap-2">
                  <strong id="checkoutPaymentNumber" style={{ fontSize: "16px", letterSpacing: ".5px" }}></strong>
                  <button type="button" className="btn btn-sm btn-ghost py-0 px-2" id="checkoutPaymentCopyBtn" title="ကူးယူရန်">
                    <i className="bi bi-clipboard"></i>
                  </button>
                </div>
                <div id="checkoutPaymentAccountName" style={{ fontSize: "12px", color: "var(--muted)" }}></div>
              </div>
            </div>

            
            <div className="mb-3">
              <label className="form-label mb-0">ငွေလွှဲ ပြေစာများ (Payment Slips)</label>
              <small className="text-muted d-block mb-2" id="checkoutSlipCountHint"></small>
              <div style={{ overflowX: "auto" }}>
                <table className="table table-sm align-middle mb-0">
                  <thead>
                    <tr>
                      <th style={{ width: "32px" }}>#</th>
                      <th style={{ minWidth: "140px" }}>ပမာဏ (ကျပ်)</th>
                      <th style={{ minWidth: "190px" }}>ငွေလွှဲနံပါတ် (နောက်ဆုံး ဂဏန်း ၆ လုံး)</th>
                      <th style={{ minWidth: "160px" }}>ပြေစာပုံ</th>
                    </tr>
                  </thead>
                  <tbody id="checkoutSlipRows"></tbody>
                </table>
              </div>
            </div>

            
            <hr  />
            <p className="text-muted mb-2" style={{ fontSize: "12px" }}>
              ဆက်သွယ်ရန် အချက်အလက် (ပရိုဖိုင်မှ အလိုအလျောက် ဖြည့်ထားပါသည်)
            </p>
            <div className="mb-3">
              <label className="form-label" htmlFor="checkoutBuyerNameInput">အမည်</label>
              <input type="text" className="form-control" id="checkoutBuyerNameInput" />
            </div>
            <div className="mb-3">
              <label className="form-label" htmlFor="checkoutBuyerPhoneInput">ဖုန်းနံပါတ်</label>
              
              <input type="tel" inputMode="numeric" data-my-digits-input={true} className="form-control" id="checkoutBuyerPhoneInput" />
            </div>
            <div className="mb-3">
              <label className="form-label" htmlFor="checkoutBuyerLocationInput">တည်နေရာ</label>
              <input type="text" className="form-control" id="checkoutBuyerLocationInput" />
            </div>
          </div>
        </form>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal"><span>မလုပ်တော့ပါ</span></button>
        <button type="button" className="btn btn-primary" id="submitOfferOrderBtn">
          <i className="bi bi-send"></i> <span>အော်ဒါတင်မည်</span>
        </button>
      </div>
    </div>
  </div>
</div>



<div className="modal fade" id="slipModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered">
    <div className="modal-content">
      <div className="modal-body p-3 text-center">
        <h3 className="h6 mb-2">ငွေလွှဲ ပြေစာ</h3>
        <p className="text-muted mb-2" id="slipModalCaption" style={{ fontSize: "12px" }}></p>
        <a id="slipModalLink" href="#" target="_blank" rel="noopener">
          <img id="slipModalImage" src="" alt="Payment slip" className="img-fluid rounded" style={{ maxHeight: "70vh", objectFit: "contain" }} />
        </a>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal"><span>ပိတ်မည်</span></button>
        <a className="btn btn-primary" id="slipModalDownload" href="#" download={true}>
          <i className="bi bi-download"></i> <span>ပုံ ဒေါင်းလုပ်ဆွဲမည်</span>
        </a>
      </div>
    </div>
  </div>
</div>


<div id="orderPrintSheet"></div>


<div className="modal fade" id="orderDetailModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable">
    <div className="modal-content">
      <div className="modal-body p-4">
        <div className="d-flex justify-content-between align-items-start gap-2 mb-3 flex-wrap">
          <div>
            <h3 className="h5 mb-1" id="detailPostTitle"></h3>
            <div style={{ fontSize: "12px", color: "var(--muted)" }}>
              အော်ဒါနံပါတ် <span id="detailOrderId"></span>
            </div>
          </div>
          <span className="order-status" id="detailStatus"></span>
        </div>

        <div className="detail-split">
          <div className="split-main">
            <div className="detail-group">
              <h4 className="detail-heading">ရောင်းသူ</h4>
              <div className="order-field"><span className="lbl">ရောင်းသူအမည်</span><span className="val" id="detailSellerName"></span></div>
              <div className="order-field"><span className="lbl">ဖုန်းနံပါတ်</span><span className="val" id="detailSellerPhone"></span></div>
              <div className="order-field"><span className="lbl">ကြက်ခြံအမည်</span><span className="val" id="detailFarmName"></span></div>
            </div>

            <div className="detail-group">
              <h4 className="detail-heading">အော်ဒါ အချက်အလက်</h4>
              <div className="order-field"><span className="lbl">အော်ဒါတင်သည့်ရက်</span><span className="val" id="detailOrderedAt"></span></div>
              <div className="order-field"><span className="lbl">အရေအတွက်</span><span className="val" id="detailQuantity"></span></div>
              <div className="order-field"><span className="lbl">ပျမ်းမျှ အလေးချိန်</span><span className="val" id="detailWeight"></span></div>
              <div className="order-field"><span className="lbl">တစ်ပိဿာဈေး</span><span className="val" id="detailUnitPrice"></span></div>
            </div>

            <div className="detail-group">
              <h4 className="detail-heading">ငွေပေးချေမှု</h4>
              <div className="order-field"><span className="lbl">ငွေလွှဲထားသည့် ပမာဏ</span><span className="val order-total" id="detailTotal"></span></div>
              <div className="order-field"><span className="lbl">ငွေလွှဲနည်းလမ်း</span><span className="val" id="detailPaymentMethod"></span></div>
              <div className="order-field"><span className="lbl">ရောင်းသူ အတည်ပြုသည့်ရက်</span><span className="val" id="detailRespondedAt"></span></div>
            </div>

            <div id="detailReasonWrap" className="mt-2 p-2" style={{ display: "none", background: "#fee2e2", borderRadius: "8px", fontSize: "12px", color: "#991b1b" }}>
              ငြင်းပယ်ရသည့် အကြောင်းရင်း: <span id="detailReason"></span>
            </div>
          </div>

          
          <div className="split-side" id="detailSlipWrap">
            <h4 className="detail-heading">ငွေလွှဲ ပြေစာများ</h4>
            <div id="detailSlipList"></div>
          </div>
        </div>
      </div>
      <div className="modal-footer flex-wrap gap-2">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal"><span>ပိတ်မည်</span></button>
        
        <span id="detailOutputWrap" className="d-inline-flex gap-2 flex-wrap">
          <button type="button" className="voucher-btn" id="detailDownloadBtn">
            <i className="bi bi-file-earmark-pdf"></i> <span>PDF ဒေါင်းလုဒ်ဆွဲမည်</span>
          </button>
          <button type="button" className="voucher-btn ghost" id="detailPrintBtn">
            <i className="bi bi-printer"></i> <span>ပရင့်ထုတ်မည်</span>
          </button>
        </span>
      </div>
    </div>
  </div>
</div>
      <LegacyScripts urls={[
  "https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js",
  "/shared/assets/js/api.js",
  "/shared/assets/js/phone-validation.js",
  "/shared/assets/js/image-file-validation.js",
  "/shared/assets/js/avatar.js",
  "/guest/assets/js/guest-common.js",
  "/shared/assets/js/burmese-numerals.js",
  "/admin/assets/js/admin-pagination.js",
  "/shared/assets/js/myanmar-numeral-display.js",
  "/shared/assets/js/post-date.js",
  "https://cdn.jsdelivr.net/npm/sockjs-client@1.6.1/dist/sockjs.min.js",
  "https://cdn.jsdelivr.net/npm/@stomp/stompjs@7.0.0/bundles/stomp.umd.min.js",
  "/guest/assets/js/sidebar-notifications.js",
  "/shared/assets/js/warning-banner.js",
  "https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js",
  "https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js",
  "/shared/assets/js/voucher-output.js",
  "/guest/assets/js/order-history-page.js",
  "/guest/assets/js/buy-posts-section.js"
]} />
    </>
  );
}
