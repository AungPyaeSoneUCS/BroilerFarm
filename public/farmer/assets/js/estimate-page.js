/**farmer page */
/**
 * estimate-page.js
 * Destination: src/main/resources/static/farmer/assets/js/estimate-page.js
 *
 * (NOTE: there is a second, unrelated file with the same name at
 *  src/main/resources/static/admin/assets/js/estimate-page.js -- that one is
 *  the admin config screen. Overwriting the WRONG one leaves this page running
 *  its old script against the new JSP, which is one way to produce the
 *  "selecting a farm does nothing" fault this file now guards against.)
 *
 * No jQuery on this page. The dropdown uses a native
 * addEventListener('change', ...) and window.DashboardUI.authFetch (fetch +
 * JWT), so there is no $.ajax or onchange="" attribute to look for.
 *
 * ---------------------------------------------------------------------------
 * WHY SELECTING A BATCH USED TO DO NOTHING
 * ---------------------------------------------------------------------------
 * The change handler runs inside promise callbacks. A TypeError thrown in one
 * of those does not reach window.onerror as a page-breaking error -- it becomes
 * an unhandled rejection, which logs to the console and otherwise vanishes. So
 * a single missing DOM node produced a page that looked completely inert: the
 * dropdown worked, the request may even have been sent, and nothing appeared.
 *
 * Two defences, both below:
 *
 *   1. Every DOM access goes through setText() / setDisplay() / el(), which
 *      no-op on a missing node and warn once naming the id. One stale id can
 *      now cost one label, not the whole feature.
 *   2. checkRequiredElements() runs at startup and states plainly, in the
 *      console, which ids the JSP is missing -- the fastest possible signal
 *      that the two files are out of sync.
 *
 * Neither hides a real problem: the warnings are loud and specific. They stop
 * a cosmetic mismatch from masquerading as a broken backend.
 * ---------------------------------------------------------------------------
 *
 * ONE LAYOUT, TWO STATES
 * #estimateCalcCard renders both the live calculator and a saved estimate.
 * There is no separate locked card and no saved-confirmation banner. The only
 * differences in the locked state are:
 *   1. prices come from the batch's SAVED estimate rather than the admin's
 *      current config (resolveChickPrice / resolveFeedPrice /
 *      resolveMedicinePrice);
 *   2. the three price notes change wording.
 * #estimateLockedActionRow (voucher download) is NOT one of those
 * differences -- it shows in both states. See "PRE-START BATCHES" below for
 * why that matters.
 *
 * NO MORE MANUAL SAVE / MANAGE BUTTONS
 * Batch cost snapshots are taken automatically the moment a batch is
 * Started (BatchEstimationPriceServiceImpl.snapshotPriceConfigForBatch,
 * called from BatchServiceImpl.startBatch()) -- NOT at batch creation. The
 * manual "save estimate" button and the "manage costs" link have been
 * removed: there is nothing left for a farmer to lock or adjust from this
 * page, since starting the batch does that automatically.
 *
 * PRE-START BATCHES
 * A batch that exists but has not been Started yet is unlocked (no snapshot
 * rows exist for it), so selecting one here runs showCalculator(), pricing
 * it off the live admin config -- exactly like any other unlocked batch.
 * This is deliberate and expected, not a fallback for a broken state: it is
 * how a farmer checks costs and shops for feed/medicine BEFORE committing to
 * Start. The voucher download must therefore work here too -- see
 * renderBreakdown()'s handling of #estimateLockedActionRow and
 * EstimationVoucherService's class javadoc on the backend side.
 *
 * Chick-count input accepts Burmese numerals; all displayed figures render in
 * Burmese digits. Requires shared/assets/js/burmese-numerals.js first.
 */
(function () {
  var LOG = 'estimate-page.js:';

  var activeBatches = [];
  var baseConfig = null;

  // Non-null ONLY while a saved estimate is on screen. Doubles as the read-only
  // flag, so there is no second boolean that could drift out of step with the
  // data it describes.
  var lockedPrices = null;
  var lockedMedicinePriceMap = {};

  // ---- DOM access, failure-tolerant --------------------------------------

  var warnedIds = {};

  /**
   * getElementById that complains instead of returning a silent null.
   *
   * Callers still have to handle null, which is why setText/setDisplay exist --
   * use those wherever possible so a missing node degrades one label rather
   * than aborting a whole render.
   */
  function el(id) {
    var node = document.getElementById(id);
    if (!node && !warnedIds[id]) {
      warnedIds[id] = true;
      console.warn(LOG + ' missing element #' + id +
        ' -- estimate.jsp and estimate-page.js are out of sync.');
    }
    return node;
  }

  function setText(id, text) {
    var node = el(id);
    if (node) node.textContent = text;
  }

  function setHtml(id, html) {
    var node = el(id);
    if (node) node.innerHTML = html;
  }

  function setDisplay(id, visible) {
    var node = el(id);
    if (node) node.style.display = visible ? '' : 'none';
  }

  /**
   * Every id this script needs. Checked once at startup purely so a mismatch
   * announces itself immediately, rather than at the moment a farmer clicks
   * something.
   */
  var REQUIRED_IDS = [
    'estimateFormAlert', 'estimateBatchSelect', 'estimateNoBatchNotice',
    'estimateCalcCard', 'estimateChickCount', 'estimateChickPriceNote',
    'estimatePricePerChickDisplay', 'estimateChickCostDisplay',
    'estimateFeedPriceNote', 'estimateFeedTableBody', 'estimateFeedTotalDisplay',
    'estimateMedicinePriceNote', 'estimateMedicineTableBody',
    'estimateMedicineTotalDisplay', 'estimateGrandTotalDisplay',
    'estimateLockedActionRow', 'lockedVoucherBtn'
  ];

  function checkRequiredElements() {
    var missing = REQUIRED_IDS.filter(function (id) {
      return !document.getElementById(id);
    });
    if (missing.length) {
      console.error(LOG + ' estimate.jsp is missing ' + missing.length +
        ' element(s) this script expects: ' + missing.join(', ') +
        '. Replace the JSP with the matching version, then hard-reload' +
        ' (Ctrl+Shift+R). If the JSP looks correct on disk, Jasper may be' +
        ' serving a cached compile -- restart with mvn clean.');
    }
    return missing.length === 0;
  }

  /** Turns a swallowed promise rejection into something visible. */
  function reportError(context) {
    return function (error) {
      console.error(LOG + ' ' + context + ' failed:', error);
      showFormError('စာမျက်နှာ ပြသရာတွင် အမှားရှိပါသည်။ ပြန်လည် ကြိုးစားပါ။');
    };
  }

  // ---- formatting --------------------------------------------------------

  function escapeHtml(value) {
    var div = document.createElement('div');
    div.textContent = value == null ? '' : String(value);
    return div.innerHTML;
  }

  function toMya(value) {
    return window.BurmeseNumerals ? window.BurmeseNumerals.toBurmeseDigits(value) : String(value);
  }

  function money(value) {
    if (value == null) return '-';
    var n = Number(value);
    if (isNaN(n)) return '-';
    var formatted = n.toLocaleString('en-US', { maximumFractionDigits: 2 });
    return window.BurmeseNumerals ? window.BurmeseNumerals.toBurmeseDigits(formatted) : formatted;
  }

  function showFormError(message) {
    var box = el('estimateFormAlert');
    if (!box) return;
    var span = box.querySelector('span');
    if (span) span.textContent = message;
    box.style.display = '';
  }

  function hideFormError() {
    setDisplay('estimateFormAlert', false);
  }

  // ---- batch list --------------------------------------------------------

  // Only ACTIVE batches ever need feed/medicine/cost management -- a batch
  // that hasn't ended is the only kind still buying feed and medicine, so
  // this filter is what keeps the dropdown to "batches you actually need to
  // check" rather than the farmer's whole history.
  function loadActiveBatches() {
    return window.DashboardUI.authFetch('/api/v1/batches')
      .then(function (response) { return response.json(); })
      .then(function (data) {
        activeBatches = (data || []).filter(function (b) { return b.status === 'ACTIVE'; });
        populateBatchSelect();
      })
      .catch(function (error) {
        console.error(LOG + ' could not load batches:', error);
        window.DashboardUI.toast('Batch စာရင်း ရယူ၍မရပါ။', '', 'bi-exclamation-triangle-fill');
      });
  }

  function checkBatchLocked(batchId) {
    return window.DashboardUI.authFetch('/api/v1/batches/' + batchId + '/estimation-prices')
      .then(function (response) { return response.json(); })
      .then(function (data) { return !!(data && data.locked); })
      .catch(function () { return false; });
  }

  function populateBatchSelect() {
    var select = el('estimateBatchSelect');
    if (!select) return;

    if (activeBatches.length === 0) {
      select.style.display = 'none';
      setDisplay('estimateNoBatchNotice', true);
      return;
    }
    select.style.display = '';
    setDisplay('estimateNoBatchNotice', false);

    // Batch name plus its number -- a farm accumulates several batches under
    // the same name over time, so the number is what actually tells two
    // entries in this list apart. No "already estimated" suffix any more:
    // every batch is auto-snapshotted at creation now, so it would apply to
    // all of them and say nothing useful. Locked batches stay selectable
    // regardless: the rule is "no second estimate", not "no looking at the
    // first one".
    select.innerHTML = '<option value="">-- ရွေးချယ်ပါ --</option>' +
      activeBatches.map(function (b) {
        var name = escapeHtml(b.batchName || ('Batch #' + b.id));
        var number = b.batchNumber != null ? toMya(b.batchNumber) : '-';
        var label = name + ' (အသုတ်နံပါတ် ' + number + ')';
        return '<option value="' + b.id + '">' + label + '</option>';
      }).join('');
  }

  function loadBaseConfig() {
    return window.DashboardUI.authFetch('/api/v1/estimation-config')
      .then(function (res) {
        if (!res.ok) throw new Error('estimation-config returned ' + res.status);
        return res.json();
      })
      .then(function (cfg) { baseConfig = cfg; })
      .catch(function (error) {
        console.error(LOG + ' could not load estimation config:', error);
        window.DashboardUI.toast('စျေးနှုန်း ဆက်တင်များ ရယူ၍မရပါ။', '', 'bi-exclamation-triangle-fill');
      });
  }

  // ---- selection ---------------------------------------------------------

  function onBatchSelected() {
    hideFormError();
    var select = el('estimateBatchSelect');
    if (!select) return;
    var batchId = select.value ? Number(select.value) : null;

    resetView();
    if (!batchId) return;

    // Every continuation below re-checks this before touching lockedPrices
    // or the DOM. Two batches' requests can resolve in either order -- a
    // farmer picking batch A then quickly batch B must never end up with
    // A's response landing last and rendering A's numbers over a screen
    // that still shows B selected in the dropdown.
    function isStillSelected() {
      return select.value === String(batchId);
    }

    // The .catch is what stops a render fault from becoming an invisible
    // unhandled rejection -- the exact failure mode that made this dropdown
    // look inert.
    checkBatchLocked(batchId)
      .then(function (locked) {
        if (!isStillSelected()) return;
        if (locked) {
          // Not an error: viewing a saved estimate is a normal action.
          return showLockedEstimate(batchId, isStillSelected);
        }
        showCalculator(batchId);
      })
      .catch(reportError('opening batch ' + batchId));
  }

  function resetView() {
    lockedPrices = null;
    lockedMedicinePriceMap = {};
    setDisplay('estimateCalcCard', false);
    setDisplay('estimateLockedActionRow', false);
  }

  // ---- price resolution: the ONLY difference between the two states -------

  /**
   * adminPriceKey and lockedPriceKey differ for the third row on purpose:
   * EstimationBaseConfig calls it broilerLayerFeedPricePerBag while
   * BatchEstimationResponse calls the same feed finisherFeedPricePerBag.
   */
  var FEED_ROWS = [
    {
      label: 'ကြက်ငယ်အစာ',
      bagsKey: 'chickFeedBagsPer1000',
      adminPriceKey: 'chickFeedPricePerBag',
      lockedPriceKey: 'chickFeedPricePerBag'
    },
    {
      label: 'ကြီးထွားအစာ',
      bagsKey: 'growerFeedBagsPer1000',
      adminPriceKey: 'growerFeedPricePerBag',
      lockedPriceKey: 'growerFeedPricePerBag'
    },
    {
      label: 'ကြက်ကြီးအစာ',
      bagsKey: 'broilerLayerFeedBagsPer1000',
      adminPriceKey: 'broilerLayerFeedPricePerBag',
      lockedPriceKey: 'finisherFeedPricePerBag'
    }
  ];

  function resolveFeedPrice(row) {
    if (lockedPrices) {
      var saved = lockedPrices[row.lockedPriceKey];
      // Fall back to the admin price only when the saved estimate genuinely has
      // no value for this feed -- a batch locked before that column existed.
      // Never substitute for a saved zero.
      if (saved != null) return Number(saved) || 0;
    }
    return Number(baseConfig[row.adminPriceKey]) || 0;
  }

  function resolveMedicinePrice(medicine) {
    if (lockedPrices) {
      var saved = lockedMedicinePriceMap[medicine.id];
      // A medicine the admin added AFTER this batch was locked has no saved
      // price. It still shows at the current admin figure rather than being
      // dropped from a list the farmer checks against real invoices.
      if (saved != null) return Number(saved) || 0;
    }
    return Number(medicine.pricePerUnit) || 0;
  }

  /**
   * Per-chick price, by the same frozen-then-live rule as the prices above.
   * BatchEstimationResponse.pricePerChick carries
   * EstimationBatchFeedPrice.estimatedPricePerChick; null for batches locked
   * before that column existed, and those fall back to the admin's current
   * price. EstimationVoucherService applies the identical rule, so screen and
   * printed voucher agree for the same batch.
   */
  function resolveChickPrice() {
    if (lockedPrices && lockedPrices.pricePerChick != null) {
      return Number(lockedPrices.pricePerChick) || 0;
    }
    return Number(baseConfig.pricePerChick) || 0;
  }

  // ---- rendering ---------------------------------------------------------

  function bagsNeeded(bagsPer1000, chickCount) {
    var rate = Number(bagsPer1000) || 0;
    return (chickCount * rate) / 1000;
  }

  function renderFeedTable(chickCount) {
    var feedTotal = 0;

    var rows = FEED_ROWS.map(function (row) {
      var bags = bagsNeeded(baseConfig[row.bagsKey], chickCount);
      var price = resolveFeedPrice(row);
      var lineCost = bags * price;
      feedTotal += lineCost;
      return '<tr>' +
        '<td>' + row.label + '</td>' +
        '<td class="text-end num-cell">' + toMya(bags.toFixed(2)) + '</td>' +
        '<td class="text-end num-cell">' + money(price) + '</td>' +
        '<td class="text-end num-cell">' + money(lineCost) + '</td>' +
        '</tr>';
    }).join('');

    setHtml('estimateFeedTableBody', rows);
    return feedTotal;
  }

  function renderMedicineTable(chickCount) {
    var medicines = (baseConfig && baseConfig.medicines) || [];
    var benchmark = baseConfig.benchmarkBatchSize && baseConfig.benchmarkBatchSize > 0
      ? baseConfig.benchmarkBatchSize : 1000;

    if (!medicines.length) {
      setHtml('estimateMedicineTableBody',
        '<tr><td colspan="5" class="text-center text-muted py-4">ဆေးဝါး မရှိသေးပါ</td></tr>');
      return 0;
    }

    var medicineTotal = 0;
    var rows = medicines.map(function (m) {
      var baseline = m.adminBaselineVolume || 0;
      var volumePerBottle = m.volumePerBottle || 0;
      var price = resolveMedicinePrice(m);

      var requiredVolume = (baseline / benchmark) * chickCount;
      var bottles = volumePerBottle > 0 ? Math.ceil(requiredVolume / volumePerBottle) : 0;
      var lineCost = bottles * price;
      medicineTotal += lineCost;

      // gram, cc စသည့် Unit ကို လိုအပ်သည့် ပမာဏ တန်ဖိုးအနောက်တွင် ပေါင်းစပ်ပေးထားပါသည်
      var reqVolStr = (requiredVolume ? toMya(requiredVolume.toFixed(2)) : toMya('0')) +
        (m.unit ? ' ' + escapeHtml(m.unit) : '');

      return '<tr>' +
        '<td>' + escapeHtml(m.medicineName) + '</td>' +
        '<td class="text-end num-cell">' + reqVolStr + '</td>' +
        '<td class="text-end num-cell">' + toMya(bottles) + '</td>' +
        '<td class="text-end num-cell">' + money(price) + '</td>' +
        '<td class="text-end num-cell">' + money(lineCost) + '</td>' +
        '</tr>';
    }).join('');

    setHtml('estimateMedicineTableBody', rows);
    return medicineTotal;
  }

  function recalculate() {
    if (!baseConfig) return;

    var input = el('estimateChickCount');
    var chickCountRaw = input ? input.value : '';
    var chickCount = (window.BurmeseNumerals
      ? window.BurmeseNumerals.parseNumber(chickCountRaw)
      : Number(chickCountRaw)) || 0;

    // Unit price and total come from the SAME number, so the figures on screen
    // always multiply out: price x count = cost.
    var pricePerChick = resolveChickPrice();
    setText('estimatePricePerChickDisplay', money(pricePerChick));
    var chickCost = chickCount * pricePerChick;
    setText('estimateChickCostDisplay', money(chickCost));

    var feedTotal = renderFeedTable(chickCount);
    setText('estimateFeedTotalDisplay', money(feedTotal));

    var medicineTotal = renderMedicineTable(chickCount);
    setText('estimateMedicineTotalDisplay', money(medicineTotal));

    setText('estimateGrandTotalDisplay', money(chickCost + feedTotal + medicineTotal));
  }

  /**
   * Fills the shared breakdown card for a batch and reveals it.
   *
   * `readOnly` decides only which footer row shows and how the three price
   * notes read -- never what markup exists.
   */
  function renderBreakdown(batchId, readOnly) {
    if (!baseConfig) {
      // Without the config there are no bag ratios or baseline volumes, so
      // every quantity would render as zero. Say so instead of showing a card
      // full of zeroes that looks like a priced-at-nothing estimate.
      showFormError('စျေးနှုန်း ဆက်တင်များ ရယူ၍ မရသဖြင့် ခန့်မှန်းချက် မပြသနိုင်ပါ။');
      return;
    }

    var batch = activeBatches.find(function (b) { return b.id === batchId; });

    var chickCountInput = el('estimateChickCount');
    if (chickCountInput) {
      chickCountInput.value = (batch && batch.initialChickenCount != null)
        ? batch.initialChickenCount : '';
      // ကြက်ကောင်ရေကို ပြင်ခွင့်မပြုဘဲ Readonly အဖြစ် သတ်မှတ်ပေးထားပါသည်
      chickCountInput.readOnly = true;
    }

    setText('estimateChickPriceNote', readOnly
      ? 'ဤကြက်ခြံအတွက် သိမ်းဆည်းထားသည့် တစ်ကောင်ဈေးနှုန်း ဖြစ်ပါသည်'
      : 'အက်ဒမင်သတ်မှတ်ထားသော တစ်ကောင်ဈေးနှုန်းကို အလိုအလျောက်အသုံးပြုပါသည်');

    setText('estimateFeedPriceNote', readOnly
      ? 'ဤကြက်ခြံအတွက် သိမ်းဆည်းထားသည့် တစ်အိတ်ဈေးနှုန်းများ ဖြစ်ပါသည်'
      : 'အက်ဒမင်သတ်မှတ်ထားသော တစ်အိတ်ဈေးနှုန်းများကို အလိုအလျောက်အသုံးပြုပါသည်');

    setText('estimateMedicinePriceNote', readOnly
      ? 'ဤကြက်ခြံအတွက် သိမ်းဆည်းထားသည့် တစ်ဘူးဈေးနှုန်းများ ဖြစ်ပါသည်'
      : 'အက်ဒမင်သတ်မှတ်ထားသော တစ်ဘူးဈေးနှုန်းများကို အလိုအလျောက်အသုံးပြုပါသည်');

    // Voucher download works for a pre-start (unlocked) batch too -- the
    // whole point of checking this tab before Start is to know what to buy
    // beforehand, and EstimationVoucherService now prices an unlocked batch
    // off the live config to match. So this row is no longer conditional on
    // readOnly; only the id's "locked" name is a holdover from when it was.
    var voucherBtn = el('lockedVoucherBtn');
    if (voucherBtn) voucherBtn.href = voucherUrl(batchId);
    setDisplay('estimateLockedActionRow', true);

    // Reveal LAST, so a fault above leaves the card hidden rather than
    // half-populated.
    setDisplay('estimateCalcCard', true);

    recalculate();
  }

  function showCalculator(batchId) {
    lockedPrices = null;
    lockedMedicinePriceMap = {};
    renderBreakdown(batchId, false);
  }

  /**
   * The printable voucher route.
   *
   * MUST stay a view route (/farmer/**), not an API one: the tab opens with
   * target="_blank" and carries no JWT from DashboardUI, so it authenticates the
   * way any /farmer/** page does. The old
   * /api/v1/batches/{id}/estimation-prices/voucher endpoint no longer exists and
   * produced a Whitelabel 404.
   */
  function voucherUrl(batchId) {
    return '/farmer/estimation-voucher?batchId=' + encodeURIComponent(batchId);
  }

  /**
   * isStillSelected is the same closure onBatchSelected built for this
   * batchId -- re-checked after this fetch resolves so a slow response for
   * a batch the farmer has since navigated away from gets dropped instead
   * of overwriting lockedPrices (and the on-screen card) with the wrong
   * batch's frozen snapshot.
   */
  function showLockedEstimate(batchId, isStillSelected) {
    return window.DashboardUI.authFetch('/api/v1/batches/' + batchId + '/estimation-prices')
      .then(function (res) {
        if (!res.ok) throw new Error('estimation-prices returned ' + res.status);
        return res.json();
      })
      .then(function (data) {
        if (!data) throw new Error('estimation-prices returned an empty body');
        if (!isStillSelected()) return;

        lockedPrices = data;
        lockedMedicinePriceMap = {};
        (data.medicinePrices || []).forEach(function (p) {
          if (p && p.medicineConfigId != null) {
            lockedMedicinePriceMap[p.medicineConfigId] = p.retailPricePerBottle;
          }
        });

        renderBreakdown(batchId, true);
      })
      .catch(function (error) {
        if (!isStillSelected()) return;
        console.error(LOG + ' could not load the saved estimate:', error);
        window.DashboardUI.toast('ခန့်မှန်းချက် ရယူ၍ မရပါ။', 'Could not load the saved estimate.',
          'bi-exclamation-triangle-fill');
      });
  }

  // ---- init --------------------------------------------------------------

  document.addEventListener('DOMContentLoaded', function () {
    checkRequiredElements();

    // Listeners are attached FIRST, before the two fetches. Previously they
    // were inside the .then(), so a slow or failed request left the dropdown
    // with no handler at all -- clicks did nothing and nothing explained why.
    var select = el('estimateBatchSelect');
    if (select) select.addEventListener('change', onBatchSelected);

    var chickCountInput = el('estimateChickCount');
    if (chickCountInput) {
      if (window.BurmeseNumerals) window.BurmeseNumerals.attachNumericInput(chickCountInput);
      chickCountInput.addEventListener('input', recalculate);
    }

    Promise.all([loadBaseConfig(), loadActiveBatches()])
      .catch(reportError('page initialisation'));
  });
})();
