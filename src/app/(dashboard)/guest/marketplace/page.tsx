/**
 * Ported from guest/marketplace.jsp — exact legacy markup, styles, and script order.
 */
import type { Metadata } from "next";
import LegacyScripts from "@/components/LegacyScripts";

export const metadata: Metadata = {
  title: "Marketplace | Broiler Farming System",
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
    <a className="nav-link active" href="/guest/marketplace">
      <i className="bi bi-shop"></i>
      <span>စျေးကွက်</span>
    </a>
    
    <a className="nav-link " href="/guest/order-history" style={{ position: "relative" }}>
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
      <h1>စျေးကွက်</h1>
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
        <div className="filter-tabs" id="marketplaceTabs">
          <button type="button" data-tab="sale" className="active">
            <i className="bi bi-tag-fill"></i>
            <span>ရောင်းရန်ပို့စ်များ</span>
          </button>
          <button type="button" data-tab="buy">
            <i className="bi bi-boxes"></i>
            <span>အဝယ်ပိုစ့်များ</span>
          </button>
        </div>
      </div>

      
      <div className="marketplace-pane" data-pane="sale">
        <div className="mb-3">
          <select className="form-control" id="salesLocationFilter" style={{ maxWidth: "260px" }}>
            <option defaultValue="">တိုင်းဒေသကြီး/ပြည်နယ် အားလုံး</option>
          </select>
        </div>
        <div className="row g-3" id="salesPostsGrid" data-page-size="4" data-pager="#salesPostsPagination">
          <div className="col-12 card text-center" style={{ padding: "30px", color: "var(--muted)" }}>
            <span>တင်နေသည်...</span>
          </div>
        </div>

      
      <div id="salesPostsPagination"></div>
      </div>

      
      <div className="marketplace-pane" data-pane="buy" style={{ display: "none" }}>
        <div className="row g-3" id="buyRequestsGrid" data-page-size="4" data-pager="#buyRequestsPagination">
          <div className="col-12 card text-center" style={{ padding: "30px", color: "var(--muted)" }}>
            <span>တင်နေသည်...</span>
          </div>
        </div>

      
      <div id="buyRequestsPagination"></div>
      </div>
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
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal">
          <span>ပိတ်မည်</span>
        </button>
        
        <button type="button" className="btn btn-primary" id="postDetailOrderBtn" style={{ display: "none" }}>
          <i className="bi bi-bag-check"></i>
          <span>အော်ဒါတင်မည်</span>
        </button>
      </div>
    </div>
  </div>
</div>


<div className="modal fade" id="orderModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered modal-lg">
    <div className="modal-content">
      <div className="modal-body p-4">
        <h3 className="h5 mb-1 modal-title">အော်ဒါတင်ရန်</h3>
        <p className="text-muted mb-3" id="orderTargetTitle" style={{ fontSize: "13px" }}></p>
        <form id="orderForm">
          <input type="hidden" id="orderSalesPostId" />

          <div className="mb-3">
            <label className="form-label" htmlFor="orderQuantityInput">အရေအတွက် (ကောင်)</label>
            
            <input type="text" inputMode="numeric" data-my-digits-input={true} className="form-control" id="orderQuantityInput" placeholder="ဥပမာ - ၁၀၀" />
            <small className="text-muted">အနည်းဆုံး ၁၀၀ ကောင်မှ စတင် မှာယူနိုင်ပါသည်။</small>
            <small className="text-muted d-block" id="orderStockHint"></small>
          </div>

          
          <div className="mb-3 p-3" style={{ background: "var(--surface-2,#f8f9fa)", borderRadius: "8px" }}>
            <div style={{ fontSize: "13px", color: "var(--muted)" }} id="orderPriceLine">-</div>
            <div style={{ fontSize: "18px", fontWeight: "700" }} id="orderTotalLine">-</div>
          </div>

          
          <div id="orderMaxAmountNotice" className="mb-3 p-3" style={{ display: "none", background: "#fee2e2", border: "1px solid #f5a3a3", borderRadius: "8px" }}>
            <div style={{ fontWeight: "600" }}>
              <i className="bi bi-exclamation-triangle-fill"></i>
              အော်ဒါ တစ်ခုလျှင် အများဆုံး ၅၀ သိန်း (၅,၀၀၀,၀၀၀ ကျပ်) သာ ခွင့်ပြုပါသည်။ ကျေးဇူးပြု၍ အရေအတွက် လျှော့ချပါ။
            </div>
          </div>

          <div id="orderCheckoutFields">
            <div className="mb-3">
              <label className="form-label" htmlFor="orderPaymentMethodSelect">ငွေလွှဲရမည့် နည်းလမ်း</label>
              <select className="form-select" id="orderPaymentMethodSelect">
                <option defaultValue="">ရွေးချယ်ပါ</option>
              </select>
              
              <div id="orderPaymentDetail" className="mt-2 p-2" style={{ display: "none", background: "#fff8e1", border: "1px dashed var(--gold-500,#f59e0b)", borderRadius: "8px" }}>
                <div style={{ fontSize: "12px", color: "var(--muted)" }}>လွှဲရမည့် ဖုန်းနံပါတ်/အကောင့်နံပါတ်</div>
                <div className="d-flex align-items-center gap-2">
                  <strong id="orderPaymentNumber" style={{ fontSize: "16px", letterSpacing: ".5px" }}></strong>
                  <button type="button" className="btn btn-sm btn-ghost py-0 px-2" id="orderPaymentCopyBtn" title="ကူးယူရန်">
                    <i className="bi bi-clipboard"></i>
                  </button>
                </div>
                <div id="orderPaymentAccountName" style={{ fontSize: "12px", color: "var(--muted)" }}></div>
              </div>
            </div>

            
            <div className="mb-3">
              <label className="form-label mb-0">ငွေလွှဲ ပြေစာများ (Payment Slips)</label>
              <small className="text-muted d-block mb-2" id="orderSlipCountHint"></small>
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
                  <tbody id="orderSlipRows"></tbody>
                </table>
              </div>
            </div>

            <hr  />
            <p className="text-muted mb-2" style={{ fontSize: "12px" }}>
              ဆက်သွယ်ရန် အချက်အလက် (ပရိုဖိုင်မှ အလိုအလျောက် ဖြည့်ထားပါသည်)
            </p>
            <div className="mb-3">
              <label className="form-label" htmlFor="orderBuyerNameInput">အမည်</label>
              <input type="text" className="form-control" id="orderBuyerNameInput" />
            </div>
            <div className="mb-3">
              <label className="form-label" htmlFor="orderBuyerPhoneInput">ဖုန်းနံပါတ်</label>
              
              <input type="tel" inputMode="numeric" data-my-digits-input={true} className="form-control" id="orderBuyerPhoneInput" />
            </div>
            <div className="mb-3">
              <label className="form-label" htmlFor="orderBuyerLocationInput">တည်နေရာ</label>
              <input type="text" className="form-control" id="orderBuyerLocationInput" />
            </div>
          </div>
        </form>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal"><span>မလုပ်တော့ပါ</span></button>
        <button type="button" className="btn btn-primary" id="saveOrderBtn">
          <i className="bi bi-send"></i> <span>အော်ဒါတင်မည်</span>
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
  "/shared/assets/js/myanmar-locations.js",
  "/guest/assets/js/marketplace-page.js"
]} />
    </>
  );
}
