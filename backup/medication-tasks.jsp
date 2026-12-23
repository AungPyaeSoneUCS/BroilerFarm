<!-- farmer Page -->
<%@ page contentType="text/html;charset=UTF-8" pageEncoding="UTF-8" language="java" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<c:set var="pageTitle" value="Medication Notifications | Broiler Farming System" />
<c:set var="currentPage" value="medication-tasks" />
<c:set var="topbarTitleMy" value="ဆေးဝါး/ကာကွယ်ဆေး သတိပေးချက်" />
<c:set var="topbarSubMy" value="ယနေ့အတွက် ဆေးဝါးပေးရန်အစီအစဉ်ကို ကြည့်ရှုပြီး ညနေပိုင်းတွင် အတည်ပြုပါ" />
<!DOCTYPE html>
<html lang="my" data-lang="my">
<head>
<%@ include file="fragments/head.jspf" %>
</head>
<body>
<div class="admin-shell">
  <%@ include file="fragments/sidebar.jspf" %>

  <div class="main">
    <%@ include file="fragments/topbar.jspf" %>

    <main class="content" id="medicationNotificationsContent">

      <!-- ============== Push permission banner ============== -->
      <div id="pushPermissionBanner" class="push-permission-banner" style="display:none;">
        <i class="bi bi-bell-fill"></i>
        <span class="push-banner-text i18n" data-my="ဆေးဝါးအချိန်ကျရောက်ချိန် Push Notification ရရှိရန် ခွင့်ပြုပါ။"></span>
        <div class="push-banner-actions">
          <button type="button" class="btn btn-gold btn-sm push-banner-action">
            <i class="bi bi-bell"></i> <span class="i18n" data-my="ဖွင့်မည်"></span>
          </button>
          <button type="button" class="btn btn-ghost btn-sm push-banner-dismiss">
            <i class="bi bi-x-lg"></i>
          </button>
        </div>
      </div>

      <!-- ============== Batch selector ============== -->
      <div class="card" style="padding:20px;margin-bottom:16px;">
        <label class="form-label">ကြက်ခြံ ရွေးပါ</label>
        <select id="medicationTaskBatchSelect" class="form-select" style="max-width:360px;"></select>
        <p id="medicationTasksNoBatchNotice" class="i18n" data-my="စတင်ထားသော ကြက်ခြံ မရှိသေးပါ။" style="display:none;color:var(--muted);margin-top:10px;"></p>
      </div>

      <div id="medicationTasksBody" style="display:none;">
        <!-- Requirement 5 -- shown when any of today's tasks was computed
             without today's own daily log (Day-1 arrival-count fallback, or
             "last known data" from an earlier day the farmer forgot to
             log). The dose/bird-count figures below are never blocked or
             hidden in this case -- only flagged, per fail-open design. -->
        <div id="dailyLogMissingWarning" class="card" style="display:none;padding:14px 16px;margin-bottom:16px;border-left:4px solid var(--gold-500);">
          <div style="display:flex;align-items:center;gap:12px;">
            <i class="bi bi-exclamation-triangle-fill" style="font-size:20px;color:var(--gold-700);"></i>
            <span id="dailyLogMissingWarningText" style="font-weight:600;color:var(--gold-700);"></span>
          </div>
        </div>

        <!-- 1. Morning task display -- read-only, admin-table styled to match
             admin/medicine-config.jsp. No edit/insert controls: the only
             per-row action is "snooze"; the only page-level action is the
             evening confirmation button below. -->
        <div class="card">
          <div class="table-responsive">
            <table class="table admin-table">
              <thead>
                <tr>
                  <th class="i18n" data-my="ဆေးဝါးအမည်"></th>
                  <th class="text-end i18n" data-my="ပမာဏ"></th>
                  <th class="text-end i18n" data-my="ကြက်အရေအတွက်"></th>
                  <th class="i18n" data-my="မှတ်ချက်"></th>
                  <th class="text-center i18n" data-my="အခြေအနေ"></th>
                  <th class="text-end i18n" data-my="လုပ်ဆောင်ချက်"></th>
                </tr>
              </thead>
              <tbody id="medicationTaskTableBody">
                <tr><td colspan="6" class="text-center" style="padding:30px;color:var(--muted);">တင်နေသည်...</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Trigger for the evening combined form -->
        <button id="openEveningFormBtn" type="button" class="btn btn-gold" style="display:none;margin-top:16px;">
          <i class="bi bi-clipboard2-check"></i>
          <span class="i18n" data-my="ညနေပိုင်းအတည်ပြုချက် ပြုလုပ်မည်"></span>
        </button>
      </div>

    </main>
  </div>
</div>

<!-- ============== 2. Evening confirmation modal (combined form) ============== -->
<div class="modal fade" id="eveningConfirmationModal" tabindex="-1" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content">
      <div class="modal-header">
        <h5 class="modal-title i18n" data-my="ညနေပိုင်း အတည်ပြုချက်"></h5>
        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
      </div>
      <div class="modal-body">
        <div id="eveningFormAlert" class="alert alert-danger" style="display:none;">
          <i class="bi bi-exclamation-triangle-fill"></i> <span></span>
        </div>

        <label class="form-label i18n" data-my="ပေးပြီးသော ဆေးဝါးများ"></label>
        <span id="eveningTaskChecklistCount" class="evening-task-count-badge"></span>
        <div id="eveningTaskChecklist" class="evening-task-checklist"></div>

        <label class="form-label i18n" data-my="ယနေ့ သေဆုံးအရေအတွက်" style="margin-top:14px;"></label>
        <%-- data-my-digits-input: shows Myanmar digits, keeps .value ASCII.
             The same attribute is on the other two places a mortality count is
             entered (daily-log.jsp, medicine-schedule.jsp) so all three behave
             identically whichever keyboard the farmer uses. --%>
        <input type="text" inputmode="numeric" data-my-digits-input id="eveningMortalityInput" class="form-control" value="0">

        <label class="form-label i18n" data-my="မှတ်ချက် (ရွေးချယ်ခွင့်)" style="margin-top:14px;"></label>
        <textarea id="eveningNotesInput" class="form-control" rows="2"></textarea>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-outline" data-bs-dismiss="modal">
          <span class="i18n" data-my="ပယ်ဖျက်မည်"></span>
        </button>
        <button type="button" id="submitEveningFormBtn" class="btn btn-gold">
          <i class="bi bi-check-lg"></i> <span class="i18n" data-my="အတည်ပြုတင်သွင်းမည်"></span>
        </button>
      </div>
    </div>
  </div>
</div>

<%@ include file="fragments/scripts.jspf" %>
<link rel="stylesheet" href="<c:url value='/farmer/assets/css/medication-tasks.css'/>">
<script>
  window.APP_CONFIG = window.APP_CONFIG || {};
  window.APP_CONFIG.vapidPublicKey = "<c:out value='${vapidPublicKey}'/>";
</script>
<script src="<c:url value='/farmer/assets/js/medication-push.js'/>" type="module"></script>
<script src="<c:url value='/farmer/assets/js/push-permission-banner.js'/>"></script>
<script src="<c:url value='/farmer/assets/js/medication-tasks-page.js'/>"></script>
</body>
</html>
