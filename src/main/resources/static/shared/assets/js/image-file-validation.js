/**shared page */
/* ==========================================================================
   Broiler Farming System — Strict Image File Validation

   One place to decide whether a File the user just picked is an allowed
   image, so every upload flow that ends up in FileStorageService.store()
   (licence photo, sales/buy post photo, payment slip, premium payment
   screenshot, profile avatar) can reject a bad file with the same clear
   message BEFORE spending a round trip on it, instead of only relying on:

     - accept="" on the <input> -- a filter, not a validator. Most OS file
       pickers let the user switch to "All Files" and pick anything anyway.
     - The server's 400 from FileStorageServiceImpl.store(), which is still
       the authoritative check (this one can never replace it, only run
       earlier and friendlier).

   Deliberately extension + MIME type, not a magic-byte sniff: MIME sniffing
   needs to read into the file (async, and still spoofable), while the
   extension is what a user actually sees and picked, and the MIME type is
   what the browser itself already determined from the OS. Agreeing on both
   is enough to catch the common mistake (a screenshot saved as .webp/.heic,
   a PDF renamed to .jpg) without adding a FileReader round trip to every
   upload.
   ========================================================================== */
(function () {
  var ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png'];
  var ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png'];

  function extensionOf(filename) {
    if (!filename) return '';
    var dot = filename.lastIndexOf('.');
    return dot === -1 ? '' : filename.slice(dot + 1).toLowerCase();
  }

  /**
   * True if `file` (a File from an <input type="file"> or a drop/paste
   * event) is a .jpg/.jpeg/.png whose reported MIME type (when the browser
   * supplies one) agrees. A blank file.type -- some OS/browser
   * combinations never fill it in -- does not fail the check on its own;
   * the extension is what carries the decision in that case.
   */
  function isAllowedImage(file) {
    if (!file) return false;
    if (ALLOWED_EXTENSIONS.indexOf(extensionOf(file.name)) === -1) return false;
    if (file.type && ALLOWED_MIME_TYPES.indexOf(file.type) === -1) return false;
    return true;
  }

  window.ImageFileValidation = {
    isAllowedImage: isAllowedImage,
    // Extensions AND MIME types together: some mobile browsers only honor
    // one form or the other when filtering the native file picker.
    ACCEPT_ATTR: '.jpg,.jpeg,.png,image/jpeg,image/png',
    MY_ERROR: 'ဓာတ်ပုံဖိုင် (.jpg, .jpeg, .png) မျိုးသာ တင်နိုင်ပါသည်။',
    EN_ERROR: 'Only .jpg, .jpeg, and .png image files are allowed.'
  };
})();
