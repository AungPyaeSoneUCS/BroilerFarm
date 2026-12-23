/**shared page */
/* ==========================================================================
   Broiler Farming System — Burmese Numeral Input Helper
   Lets a farmer type Burmese-script digits (၀-၉) into a form field and
   still send a valid Latin-digit number to the backend. Deliberately
   client-side only: the DTOs/entities stay Integer/BigDecimal, so no
   backend change is needed as long as every numeric input's value passes
   through toLatinDigits() before being placed into a JSON body or
   FormData. See README notes in the project chat for why this is safer
   than changing every numeric column to a String.

   USAGE PATTERN for any numeric <input>:
     1. In the JSP, change type="number" to type="text" inputmode="numeric"
        (native <input type="number"> silently rejects non-ASCII digits in
        most browsers, so Burmese numerals can never even be typed into
        one -- inputmode="numeric" still brings up the numeric keyboard on
        mobile without that restriction).
     2. In the page's JS, right before building the request payload:
          var raw = document.getElementById('someInput').value;
          var normalized = BurmeseNumerals.toLatinDigits(raw);
          if (!BurmeseNumerals.isValidNumber(normalized)) { ...show error...; return; }
          payload.someField = Number(normalized);
   ========================================================================== */
(function () {
  var MY_TO_LATIN = {
    '\u1040': '0', '\u1041': '1', '\u1042': '2', '\u1043': '3', '\u1044': '4',
    '\u1045': '5', '\u1046': '6', '\u1047': '7', '\u1048': '8', '\u1049': '9'
  };
  var LATIN_TO_MY = {
    '0': '\u1040', '1': '\u1041', '2': '\u1042', '3': '\u1043', '4': '\u1044',
    '5': '\u1045', '6': '\u1046', '7': '\u1047', '8': '\u1048', '9': '\u1049'
  };
  // Burmese digits, ASCII digits, one optional decimal point ('.' or the
  // full-width variant some IMEs insert), optional leading '-'.
  var MY_DIGIT_RE = /[\u1040-\u1049]/g;
  var VALID_NUMBER_RE = /^-?\d+(\.\d+)?$/;

  /** Converts any Burmese digits in a string to their Latin equivalents. Leaves everything else untouched. */
  function toLatinDigits(value) {
    if (value == null) return '';
    return String(value).replace(MY_DIGIT_RE, function (d) { return MY_TO_LATIN[d]; });
  }

  /** Converts Latin digits in a string/number to Burmese digits, for display. */
  function toBurmeseDigits(value) {
    if (value == null) return '';
    return String(value).replace(/[0-9]/g, function (d) { return LATIN_TO_MY[d]; });
  }

  /** True if, after normalizing Burmese digits, the string is a plain valid number (optionally decimal/negative). */
  function isValidNumber(value) {
    var normalized = toLatinDigits(value).trim();
    return normalized !== '' && VALID_NUMBER_RE.test(normalized);
  }

  /** Normalizes + parses to a JS Number in one step. Returns null if not a valid number. */
  function parseNumber(value) {
    var normalized = toLatinDigits(value).trim();
    if (!VALID_NUMBER_RE.test(normalized)) return null;
    return Number(normalized);
  }

  /**
   * Wires an <input> so that as the user types, any Burmese digits they
   * enter are left visible (not auto-converted while typing -- that would
   * fight the IME), but attaches a `data-normalized` attribute on blur for
   * convenience. Purely optional sugar; most pages just call
   * toLatinDigits()/parseNumber() directly at submit time instead.
   */
  function attachNumericInput(inputEl) {
    inputEl.setAttribute('inputmode', 'numeric');
    inputEl.addEventListener('blur', function () {
      inputEl.setAttribute('data-normalized', toLatinDigits(inputEl.value));
    });
  }

  window.BurmeseNumerals = {
    toLatinDigits: toLatinDigits,
    toBurmeseDigits: toBurmeseDigits,
    isValidNumber: isValidNumber,
    parseNumber: parseNumber,
    attachNumericInput: attachNumericInput
  };
})();
