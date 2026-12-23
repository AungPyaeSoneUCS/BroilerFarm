/**shared page */
/**
 * How a post's date is written wherever one is shown.
 *
 *   ယနေ့ / Today        -- posted on today's calendar date
 *   မနေ့က / Yesterday   -- posted on yesterday's calendar date
 *   ၂၈/၀၇/၂၀၂၆          -- anything older, DD/MM/YYYY
 *
 * This replaces five separately-maintained timeAgo() copies (farmer and guest
 * marketplace, guest my-buy-posts, admin dashboard and posts) that had already
 * drifted apart -- the two admin ones were Burmese-only and had no "just now"
 * case, and they rounded elapsed time where the others floored it. All five now
 * call format() so a post reads the same date on every page it appears on.
 *
 * Depends on nothing. window.BurmeseNumerals is used when present and skipped
 * when absent, so the admin pages -- which do not load it, and render Latin
 * digits everywhere else -- keep their existing look rather than being the one
 * place a half-loaded dependency shows up.
 */
window.PostDate = (function () {
  'use strict';

  var MS_PER_DAY = 86400000;

  function isEnglish() {
    // Same source of truth every page-level lang() helper reads.
    return (document.documentElement.getAttribute('data-lang') || 'my') === 'en';
  }

  function digits(text) {
    return window.BurmeseNumerals ? window.BurmeseNumerals.toBurmeseDigits(text) : text;
  }

  /**
   * Whole CALENDAR days from `then` to `now`, in the viewer's local zone --
   * not elapsed milliseconds / 24h. The distinction is the entire point of
   * this function: a post made at 23:50 is "yesterday" once the clock passes
   * midnight, twenty minutes later, and the old elapsed-time code called that
   * "0 နာရီခန့်က" until nearly midnight the following night.
   *
   * Both sides are collapsed to local midnight first, so the subtraction only
   * ever measures date boundaries. Math.round, not floor: across a DST change
   * the gap between two midnights is 23 or 25 hours, and flooring 23/24 would
   * report yesterday as today.
   */
  function calendarDaysAgo(then, now) {
    var thenMidnight = new Date(then.getFullYear(), then.getMonth(), then.getDate());
    var nowMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((nowMidnight - thenMidnight) / MS_PER_DAY);
  }

  function absoluteDate(d) {
    return digits(
      String(d.getDate()).padStart(2, '0') + '/' +
      String(d.getMonth() + 1).padStart(2, '0') + '/' +
      d.getFullYear());
  }

  /**
   * @param value    ISO string, Date, or epoch millis. Anything unparseable
   *                 yields `fallback` rather than "Invalid Date".
   * @param fallback What to show when there is no usable date. Callers differ
   *                 on purpose -- the feed cards render '-' in a dedicated
   *                 time slot, the admin lists render '' so an empty slot
   *                 collapses instead of showing a lone dash.
   */
  function format(value, fallback) {
    var blank = fallback == null ? '-' : fallback;
    if (!value) return blank;

    var d = value instanceof Date ? value : new Date(value);
    if (isNaN(d.getTime())) return blank;

    var daysAgo = calendarDaysAgo(d, new Date());
    if (daysAgo === 0) return isEnglish() ? 'Today' : 'ယနေ့';
    if (daysAgo === 1) return isEnglish() ? 'Yesterday' : 'မနေ့က';

    // Negative daysAgo means the post is dated a future day -- clock skew
    // between the server and this browser, most likely. Fall through to the
    // absolute date deliberately: "Tomorrow" would be a claim about a post
    // that already exists, and calling it "Today" would hide the skew.
    return absoluteDate(d);
  }

  return {
    format: format,
    // Exposed for callers that want the plain DD/MM/YYYY with no relative
    // wording at all (e.g. a detail row where "Today" reads oddly next to a
    // full timestamp).
    absolute: function (value) {
      var d = value instanceof Date ? value : new Date(value);
      return isNaN(d.getTime()) ? '-' : absoluteDate(d);
    }
  };
})();
