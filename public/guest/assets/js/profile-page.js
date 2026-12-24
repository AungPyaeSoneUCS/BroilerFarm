/**guest page */
/* ==========================================================================
   Broiler Farming System — Farmer/Guest Profile
   ========================================================================== */

(function () {
  var currentProfile = null;

  var ROLE_BADGE_CLASS = {
    FREE: 'badge-muted',
    PAID: 'badge-emerald',
    ADMIN: 'badge-gold'
  };

  function lang() {
    return document.documentElement.getAttribute('data-lang') || 'my';
  }

  // Delegates to window.Avatar (shared/assets/js/avatar.js): the URL is escaped
  // (it was interpolated raw here) and a photo that 404s now falls back to
  // initials instead of the browser's broken-image icon.
  //
  // resolveType(role, 'GUEST') -- previously missing -- is what lets an
  // account with no uploaded photo fall back to the default GUEST/Buyer
  // photo instead of bare initials, matching the topbar avatar right next
  // to it (guest-common.js already passes resolveType there) instead of
  // looking like a different, broken avatar on the same page.
  function renderAvatar(profileImageUrl, fullName, role) {
    window.Avatar.render(document.getElementById('profileAvatar'), profileImageUrl, fullName,
        window.Avatar.resolveType(role, 'GUEST'));
  }

  function renderProfile(profile) {
    currentProfile = profile;
    document.getElementById('profileFullName').textContent = profile.fullName;
    document.getElementById('profileEmail').textContent = profile.email;
    var roleEl = document.getElementById('profileRole');
    roleEl.textContent = profile.role;
    roleEl.className = 'badge mx-auto ' + (ROLE_BADGE_CLASS[profile.role] || 'badge-muted');
    roleEl.style.width = 'fit-content';
    document.getElementById('profileUserIdValue').textContent = profile.id;

    document.getElementById('fullNameInput').value = profile.fullName;
    document.getElementById('usernameInput').value = profile.username;
    document.getElementById('emailInput').value = profile.email;
    document.getElementById('phoneInput').value = profile.phoneNumber || '';

    // တည်နေရာ (Location) ထည့်သွင်းခြင်း
    var locationInput = document.getElementById('locationInput');
    if (locationInput) {
      locationInput.value = profile.location || '';
    }

    renderAvatar(profile.profileImageUrl, profile.fullName, profile.role);
  }

  function clearPasswordFields() {
    document.getElementById('currentPasswordInput').value = '';
    document.getElementById('newPasswordInput').value = '';
    document.getElementById('confirmPasswordInput').value = '';
  }

  function errorMessage(status, serverMessage, fallbackEn, fallbackMy) {
    if (serverMessage) return serverMessage;
    return lang() === 'en' ? fallbackEn : fallbackMy;
  }

  function loadProfile() {
    window.GuestUI.authFetch('/api/v1/users/me')
      .then(function (response) { return response.json(); })
      .then(renderProfile)
      .catch(function () {
        window.GuestUI.toast('ပရိုဖိုင်တင်ရန် မအောင်မြင်ပါ။', 'Failed to load profile.', 'bi-exclamation-triangle-fill');
      });
  }

  function initChangePhoto() {
    var btn = document.getElementById('changePhotoBtn');
    var input = document.getElementById('photoInput');

    btn.addEventListener('click', function () {
      input.click();
    });

    input.addEventListener('change', function () {
      var file = input.files[0];
      if (!file) return;

      if (window.ImageFileValidation && !window.ImageFileValidation.isAllowedImage(file)) {
        window.GuestUI.toast(window.ImageFileValidation.MY_ERROR, window.ImageFileValidation.EN_ERROR, 'bi-exclamation-triangle-fill');
        input.value = '';
        return;
      }

      var formData = new FormData();
      formData.append('photo', file);

      window.GuestUI.authFetch('/api/v1/users/me/photo', { method: 'POST', body: formData })
        .then(function (response) {
          return response.json().catch(function () { return {}; }).then(function (body) {
            return { ok: response.ok, status: response.status, body: body };
          });
        })
        .then(function (result) {
          if (!result.ok) {
            window.GuestUI.toast(
              errorMessage(result.status, result.body && result.body.message, 'Could not upload photo.', 'ပုံတင်၍ မရပါ။'),
              errorMessage(result.status, result.body && result.body.message, 'Could not upload photo.', 'ပုံတင်၍ မရပါ။'),
              'bi-exclamation-triangle-fill'
            );
            return;
          }
          renderProfile(result.body);
          window.GuestUI.toast('ပရိုဖိုင်ပုံ ပြောင်းလဲပြီးပါပြီ။', 'Profile photo updated.');
        })
        .catch(function () {
          window.GuestUI.toast('ပုံတင်၍ မရပါ။', 'Could not upload photo.', 'bi-exclamation-triangle-fill');
        })
        .finally(function () {
          input.value = '';
        });
    });
  }

  function initCancel() {
    document.getElementById('cancelBtn').addEventListener('click', function () {
      if (currentProfile) renderProfile(currentProfile);
      clearPasswordFields();
    });
  }

  function initSave() {
    var form = document.getElementById('profileForm');
    window.PhoneValidation.attachById('phoneInput');
    var saveBtn = document.getElementById('saveChangesBtn');

    form.addEventListener('submit', function (event) {
      event.preventDefault();

      // ဖုန်းနံပါတ် စစ်ဆေးခြင်း -- ၀၉ ဖြင့်စတင်ရမည်၊ ဆက်တိုက်ဂဏန်းစဉ် မဖြစ်ရ။
      // check() shows the reason under the field and focuses it, so this
      // return is the whole "block the submit and send them back" behaviour.
      // It runs before the value is read below because it also rewrites the
      // box to the canonical digits.
      if (!window.PhoneValidation.check(document.getElementById('phoneInput'))) {
        return;
      }

      var fullName = document.getElementById('fullNameInput').value.trim();
      var phoneNumber = document.getElementById('phoneInput').value.trim();
      var location = document.getElementById('locationInput') ? document.getElementById('locationInput').value.trim() : '';
      var currentPassword = document.getElementById('currentPasswordInput').value;
      var newPassword = document.getElementById('newPasswordInput').value;
      var confirmPassword = document.getElementById('confirmPasswordInput').value;
      var wantsPasswordChange = currentPassword || newPassword || confirmPassword;

      if (!fullName || !phoneNumber) {
        window.GuestUI.toast('အမည်နှင့် ဖုန်းနံပါတ် ဖြည့်စွက်ပါ။', 'Full name and phone number are required.', 'bi-exclamation-triangle-fill');
        return;
      }
      if (wantsPasswordChange) {
        if (!currentPassword || !newPassword || !confirmPassword) {
          window.GuestUI.toast('စကားဝှက်ပြောင်းရန် ကွက်လပ်များအားလုံး ဖြည့်စွက်ပါ။', 'Fill in all password fields to change your password.', 'bi-exclamation-triangle-fill');
          return;
        }
        if (newPassword !== confirmPassword) {
          window.GuestUI.toast('စကားဝှက်အသစ်နှင့် အတည်ပြုစကားဝှက် မကိုက်ညီပါ။', 'New password and confirmation do not match.', 'bi-exclamation-triangle-fill');
          return;
        }
        if (newPassword.length < 8) {
          window.GuestUI.toast('စကားဝှက်အသစ်သည် အနည်းဆုံး စာလုံး ၈ လုံး ရှိရပါမည်။', 'New password must be at least 8 characters.', 'bi-exclamation-triangle-fill');
          return;
        }
      }

      saveBtn.disabled = true;

      window.GuestUI.authFetch('/api/v1/users/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            fullName: fullName,
            phoneNumber: phoneNumber,
            location: location
        })
      })
        .then(function (response) {
          return response.json().catch(function () { return {}; }).then(function (body) {
            return { ok: response.ok, status: response.status, body: body };
          });
        })
        .then(function (result) {
          if (!result.ok) {
            throw new Error(errorMessage(result.status, result.body && result.body.message, 'Could not save profile.', 'ပရိုဖိုင် သိမ်းဆည်း၍ မရပါ။'));
          }
          renderProfile(result.body);

          if (!wantsPasswordChange) return null;

          return window.GuestUI.authFetch('/api/v1/users/me/password', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ currentPassword: currentPassword, newPassword: newPassword })
          }).then(function (response) {
            if (response.status === 204) return null;
            return response.json().catch(function () { return {}; }).then(function (body) {
              throw new Error(errorMessage(response.status, body && body.message, 'Could not change password.', 'စကားဝှက် ပြောင်းလဲ၍ မရပါ။'));
            });
          });
        })
        .then(function () {
          clearPasswordFields();
          window.GuestUI.toast('အပြောင်းအလဲများ သိမ်းဆည်းပြီးပါပြီ။', 'Changes saved.');
        })
        .catch(function (err) {
          window.GuestUI.toast(err.message, err.message, 'bi-exclamation-triangle-fill');
        })
        .finally(function () {
          saveBtn.disabled = false;
        });
    });
  }

  // REMOVED: the Buyer -> Farmer account-upgrade request panel (status
  // badge + submit form) that used to live here, calling
  // /api/v1/account-upgrade-requests/**. An account's type is fixed at
  // registration now -- see db/migration/remove_account_upgrade_feature.sql.
  // The guest/profile.jsp markup this drove (#upgradeRequestForm etc.) is
  // already gone; this file just hadn't caught up.

  document.addEventListener('DOMContentLoaded', function () {
    loadProfile();
    initChangePhoto();
    initCancel();
    initSave();
  });
})();