/**
 * Reproduces the legacy `onsubmit="return false;"` attribute on forms that
 * React Server Components cannot carry as an event handler. Capturing phase
 * prevents only the browser's native form submission; page scripts listening
 * on `submit` still receive the event untouched.
 */
document.addEventListener("submit", function (e) {
  var form = e.target;
  if (form && form.hasAttribute && form.hasAttribute("data-no-native-submit")) {
    e.preventDefault();
  }
}, true);
