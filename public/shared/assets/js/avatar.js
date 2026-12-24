/**shared page */
/* avatar.js -- the one way this app draws a user's profile photo.
 *
 * Every role had its own near-copy of this logic (admin-common.js,
 * farmer-common.js, guest-common.js, three profile-page.js files, users-page.js,
 * posts-page.js, both marketplace-page.js files, ...). They disagreed in ways
 * that showed: some escaped the URL and some interpolated it raw, and NONE of
 * them handled an <img> that fails to load.
 *
 * That last gap is what produced the broken-image icon users were seeing. A
 * profileImageUrl points at a file that may no longer exist -- the row survives
 * a deleted/rotated upload, and updatePhoto() deletes the previous file as soon
 * as a new one is stored. With no onerror handler the browser drew its own
 * broken-image glyph and there was nothing the page could do about it. The
 * `initials` fallback each file already had only ever ran when the URL was
 * absent, never when it was present but dead.
 *
 * (Server side, a missing /uploads/** file used to answer 302 -> /login -> a
 * 200 text/html login page, so the <img> received HTML as its payload. That is
 * fixed in SecurityConfig by permitting DispatcherType.ERROR; it now answers a
 * clean 404. Both halves are needed: the 404 makes the failure honest, this
 * file makes it look like something.)
 */
(function () {
  'use strict';

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Two letters is what every existing call site used, and what the .avatar
  // CSS is sized for. '?' rather than '' so an unnamed user still renders a
  // filled circle instead of an empty one.
  function initials(name) {
    var text = (name == null ? '' : String(name)).trim();
    return text ? text.slice(0, 2).toUpperCase() : '?';
  }

  var IMG_STYLE = 'width:100%;height:100%;object-fit:cover;border-radius:inherit;display:block;';

  /* ---------- Role-based default photos ----------
     Image files live under shared/assets/images/default-profile-photos/
     (bundled into the app the same way every other static asset is --
     resolveType()) -- one per account type: an admin, a farmer, a buyer.
     Deliberately NOT under uploads/**: that directory is runtime-only,
     user-generated content and is entirely gitignored, so anything placed
     there would vanish on a fresh clone or a git-based deploy. These are
     permanent application assets instead. They are never referenced by any
     user row's profileImageUrl in the database -- they are purely a
     display-time fallback used here, one level BELOW initials, only when the
     caller can say what kind of account this is. A call site that cannot
     supply `type` keeps behaving exactly as before (straight to initials),
     so this is additive, not a behavior change for existing callers. */
  var DEFAULT_PHOTO_BASE = '/shared/assets/images/default-profile-photos/';
  var DEFAULT_PHOTOS = {
    ADMIN: DEFAULT_PHOTO_BASE + 'admin.jpg',
    FARMER: DEFAULT_PHOTO_BASE + 'farmer.png',
    // GUEST is the account type stored in the database; BUYER is the
    // "ကြက်ဝယ်သူ" terminology the rest of the UI has since moved to. Both
    // names resolve to the same file so a caller can use whichever it has
    // on hand without translating first.
    GUEST: DEFAULT_PHOTO_BASE + 'Buyer.png',
    BUYER: DEFAULT_PHOTO_BASE + 'Buyer.png'
  };

  function defaultPhotoFor(type) {
    if (!type) return null;
    return DEFAULT_PHOTOS[String(type).toUpperCase()] || null;
  }

  /**
   * Derives the default-photo bucket from the two fields the backend
   * actually models (role, accountType) -- ADMIN wins when both are present,
   * same precedence roleBadge()/statusBadges() call sites already use
   * elsewhere, since a bootstrapped admin's accountType is FARMER.
   */
  function resolveType(role, accountType) {
    if (role === 'ADMIN') return 'ADMIN';
    if (accountType === 'FARMER') return 'FARMER';
    if (accountType === 'GUEST') return 'GUEST';
    return null;
  }

  /**
   * HTML for one avatar, for call sites that build markup as a string.
   * The caller is expected to drop this inside a sized container (.avatar,
   * .post-avatar) -- the img fills it, and the fallback replaces it in place.
   *
   * @param {string} [type] 'ADMIN'|'FARMER'|'GUEST'/'BUYER' (see resolveType) --
   *                        used ONLY when imageUrl is empty, to pick a
   *                        role-appropriate default photo instead of initials.
   */
  function html(imageUrl, name, type) {
    var fallbackText = initials(name);
    var effectiveUrl = imageUrl || defaultPhotoFor(type);
    if (!effectiveUrl) {
      return escapeHtml(fallbackText);
    }
    return '<img src="' + escapeHtml(effectiveUrl) + '" alt="" ' +
      'data-avatar-initials="' + escapeHtml(fallbackText) + '" ' +
      'onerror="window.Avatar.fallback(this)" ' +
      'style="' + IMG_STYLE + '">';
  }

  /**
   * Swaps a failed <img> for the initials it was carrying. Wired via the inline
   * onerror above rather than addEventListener because the markup is very often
   * assigned through innerHTML, where a listener attached beforehand would be
   * thrown away with the old nodes -- and error events on <img> do not bubble,
   * so a delegated listener on the container would not see them either.
   */
  function fallback(img) {
    if (!img) return;
    var text = img.getAttribute('data-avatar-initials') || '?';
    var parent = img.parentNode;
    if (parent) {
      parent.textContent = text;
    } else {
      img.removeAttribute('src');
    }
  }

  /** Same thing for call sites that hold an element rather than build a string. */
  function render(el, imageUrl, name, type) {
    if (!el) return;
    if (imageUrl || defaultPhotoFor(type)) {
      el.innerHTML = html(imageUrl, name, type);
    } else {
      el.textContent = initials(name);
    }
  }

  window.Avatar = {
    html: html,
    render: render,
    fallback: fallback,
    initials: initials,
    resolveType: resolveType
  };
})();
