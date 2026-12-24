/**
 * Ported from farmer/my-sales-orders.jsp — exact legacy markup, styles, and script order.
 */
import type { Metadata } from "next";
import LegacyScripts from "@/components/LegacyScripts";

export const metadata: Metadata = {
  title: "အော်ဒါများနှင့် ကမ်းလှမ်းချက်များ | Broiler Farming System",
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
    <a className="nav-link active" href="/farmer/my-sales-orders" style={{ position: "relative" }}>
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
      <h1>အော်ဒါများနှင့် ကမ်းလှမ်းချက်များ</h1>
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
        <div className="filter-tabs" id="salesOrdersTabs">
          <button type="button" data-tab="orders" className="active">
            <i className="bi bi-receipt"></i>
            <span>အော်ဒါများ</span>
            <span className="tab-count" id="ordersTabCount" style={{ display: "none" }}></span>
          </button>
          <button type="button" data-tab="offers">
            <i className="bi bi-send"></i>
            <span>ကမ်းလှမ်းချက်များ</span>
          </button>
        </div>
      </div>

      <div className="sales-orders-pane" data-pane="orders">
        <div className="d-flex justify-content-between align-items-center mb-3 gap-2 flex-wrap">
          <select className="form-control" id="orderStatusFilter" style={{ maxWidth: "240px" }}>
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
                  <th>ကြက်ခြံ</th>
                  <th>ဝယ်သူအမည်</th>
                  <th>အရေအတွက်</th>
                  <th>စုစုပေါင်း</th>
                  <th>အခြေအနေ</th>
                  <th></th>
                </tr>
              </thead>
              <tbody id="ordersList">
                <tr><td colSpan={8} className="text-center" style={{ padding: "30px", color: "var(--muted)" }}>တင်နေသည်...</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      
      <div className="sales-orders-pane" data-pane="offers" style={{ display: "none" }}>
        <div className="card" style={{ padding: "0", overflow: "hidden" }}>
          <div style={{ overflowX: "auto", maxHeight: "70vh" }}>
            <table className="order-table">
              <thead>
                <tr>
                  <th>ပေးပို့သည့်ရက်</th>
                  <th>ဝယ်လိုမှု</th>
                  <th>ကြက်ခြံ</th>
                  <th>အရေအတွက်</th>
                  <th>စုစုပေါင်း</th>
                  <th>အခြေအနေ</th>
                  <th></th>
                </tr>
              </thead>
              <tbody id="offersList">
                <tr><td colSpan={7} className="text-center" style={{ padding: "30px", color: "var(--muted)" }}>တင်နေသည်...</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  </div>
</div>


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
              <h4 className="detail-heading">အော်ဒါတင်သူ</h4>
              <div className="order-field"><span className="lbl">အော်ဒါတင်သည့်ရက်</span><span className="val" id="detailOrderedAt"></span></div>
              <div className="order-field"><span className="lbl">နာမည်</span><span className="val" id="detailBuyerName"></span></div>
              <div className="order-field"><span className="lbl">ဖုန်းနံပါတ်</span><span className="val" id="detailBuyerPhone"></span></div>
              <div className="order-field"><span className="lbl">တည်နေရာ</span><span className="val" id="detailBuyerLocation"></span></div>
            </div>

            <div className="detail-group">
              <h4 className="detail-heading">အော်ဒါ အချက်အလက်</h4>
              <div className="order-field"><span className="lbl">ကြက်ခြံအမည်</span><span className="val" id="detailFarmName"></span></div>
              <div className="order-field"><span className="lbl">လိုချင်သော အကောင်ရေ</span><span className="val" id="detailQuantity"></span></div>
              <div className="order-field"><span className="lbl">ပျမ်းမျှ ပိဿာ</span><span className="val" id="detailWeight"></span></div>
              <div className="order-field"><span className="lbl">တစ်ပိဿာဈေး</span><span className="val" id="detailUnitPrice"></span></div>
            </div>

            <div className="detail-group">
              <h4 className="detail-heading">ငွေပေးချေမှု</h4>
              <div className="order-field"><span className="lbl">ငွေလွှဲထားသည့် ပမာဏ</span><span className="val order-total" id="detailTotal"></span></div>
              <div className="order-field"><span className="lbl">ငွေလွှဲနည်းလမ်း</span><span className="val" id="detailPaymentMethod"></span></div>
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
        <button type="button" className="btn btn-sm btn-danger" id="detailRejectBtn">
          <i className="bi bi-x-lg"></i> <span>ငြင်းပယ်မည်</span>
        </button>
        <button type="button" className="btn btn-sm btn-primary" id="detailAcceptBtn">
          <i className="bi bi-check-lg"></i> <span>လက်ခံမည်</span>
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


<div className="modal fade" id="rejectOrderModal" tabIndex={-1} aria-hidden="true">
  <div className="modal-dialog modal-dialog-centered">
    <div className="modal-content">
      <div className="modal-body p-4">
        <h3 className="h5 mb-3">အော်ဒါ ငြင်းပယ်ရန်</h3>
        <input type="hidden" id="rejectOrderId" />
        <label className="form-label" htmlFor="rejectOrderReason">အကြောင်းရင်း (မဖြစ်မနေ မဟုတ်)</label>
        <textarea className="form-control" id="rejectOrderReason" rows={3} placeholder="ဥပမာ - ကြက်အရေအတွက် မလုံလောက်ပါ"></textarea>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-ghost" data-bs-dismiss="modal"><span>မလုပ်တော့ပါ</span></button>
        <button type="button" className="btn btn-danger" id="confirmRejectOrderBtn">
          <i className="bi bi-x-lg"></i> <span>ငြင်းပယ်မည်</span>
        </button>
      </div>
    </div>
  </div>
</div>


<div id="orderPrintSheet"></div>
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
  "https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js",
  "https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js",
  "/shared/assets/js/voucher-output.js",
  "/farmer/assets/js/my-sales-orders-page.js"
]} />
    </>
  );
}
