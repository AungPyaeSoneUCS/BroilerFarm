/**shared page */
/* ==========================================================================
   Broiler Farming System — Shared Myanmar Location List
   Static reference data (regions/states + major cities), not something an
   admin edits, so it's a plain JS constant rather than a new DB table --
   same rationale as BatchTier's hardcoded level names. Used by every
   Location <select> across guest/farmer marketplace forms and anywhere
   else a location needs to be chosen from a fixed list rather than typed
   freely (registration's location field can stay free-text/existing
   behavior unless you want it swapped too -- this file doesn't touch that).
   ========================================================================== */
(function () {
  var MYANMAR_LOCATIONS = [
    'ရန်ကုန်', 'မန္တလေး', 'နေပြည်တော်',
    'စစ်ကိုင်း', 'တနင်္သာရီ', 'ပဲခူး', 'မကွေး', 'ရခိုင်', 'ရှမ်း',
    'ကချင်', 'ကယား', 'ကရင်', 'ချင်း', 'မွန်', 'ပဲခူးတိုင်း',
    'ဧရာဝတီ',

  ];

  /**
   * Populates a <select> element with the standard location list.
   * @param {HTMLSelectElement} selectEl
   * @param {Object} [opts]
   * @param {string} [opts.placeholder] first, disabled/blank option text
   * @param {string} [opts.selected] pre-select this location if present
   */
  function populateLocationSelect(selectEl, opts) {
    opts = opts || {};
    var placeholder = opts.placeholder != null ? opts.placeholder : '-- ဒေသ ရွေးချယ်ပါ --';
    var html = '<option value="">' + placeholder + '</option>';
    MYANMAR_LOCATIONS.forEach(function (loc) {
      var isSelected = opts.selected && opts.selected === loc ? ' selected' : '';
      html += '<option value="' + loc + '"' + isSelected + '>' + loc + '</option>';
    });
    selectEl.innerHTML = html;
  }

  window.MyanmarLocations = {
    LIST: MYANMAR_LOCATIONS,
    populateSelect: populateLocationSelect
  };
})();
