/**admin page *//* ==========================================================================
   Broiler Farming System — Admin Profile
   Loads the current admin's real profile from /api/v1/users/me and wires
   Change Photo / Cancel / Save Changes to the real backend (profile info,
   password change, photo upload) via AdminUI.authFetch.
   ========================================================================== */

(function () {
  var currentProfile = null;

  function lang() {
    return document.documentElement.getAttribute('data-lang') || 'my';
  }

  // Delegates to window.Avatar (shared/assets/js/avatar.js): the URL is escaped
  // (it was interpolated raw here), a photo that 404s falls back instead of
  // the browser's broken-image icon, and no photo at all falls back to the
  // role-appropriate default photo before bare initials.
  function renderAvatar(profileImageUrl, fullName, role) {
    window.Avatar.render(document.getElementById('profileAvatar'),
        profileImageUrl, fullName || 'AD', window.Avatar.resolveType(role, null));
  }

  function renderProfile(profile) {
    currentProfile = profile;
    document.getElementById('profileFullName').textContent = profile.fullName;
    document.getElementById('profileEmail').textContent = profile.email;
    document.getElementById('profileRole').textContent = profile.role;
    document.getElementById('fullNameInput').value = profile.fullName;
    document.getElementById('usernameInput').value = profile.username;
    document.getElementById('emailInput').value = profile.email;
    document.getElementById('phoneInput').value = profile.phoneNumber || '';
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
    window.AdminUI.authFetch('/api/v1/users/me')
      .then(function (response) { return response.json(); })
      .then(renderProfile)
      .catch(function () {
        window.AdminUI.toast('ပရိုဖိုင်တင်ရန် မအောင်မြင်ပါ။', 'Failed to load profile.', 'bi-exclamation-triangle-fill');
      });
  }

  function initChangePhoto() {
    var btn = document.getElementById('changePhotoBtn');
    var input = document.getElementById('photoInput');

    btn.addEventListener('click', function () {
      input.click();
    });

    input.addEventListener('change', function () {
      if (!window.AdminUI.validateFileInput(input, ['.jpg', '.jpeg', '.png'],
          'ဓာတ်ပုံဖိုင် အမျိုးအစား မှားနေပါသည်။ .jpg, .jpeg, .png ဖိုင်များသာ တင်နိုင်ပါသည်။')) {
        return;
      }
      var file = input.files[0];
      if (!file) return;

      var formData = new FormData();
      formData.append('photo', file);

      window.AdminUI.authFetch('/api/v1/users/me/photo', { method: 'POST', body: formData })
        .then(function (response) {
          return response.json().catch(function () { return {}; }).then(function (body) {
            return { ok: response.ok, status: response.status, body: body };
          });
        })
        .then(function (result) {
          if (!result.ok) {
            window.AdminUI.toast(
              errorMessage(result.status, result.body && result.body.message, 'Could not upload photo.', 'ပုံတင်၍ မရပါ။'),
              errorMessage(result.status, result.body && result.body.message, 'Could not upload photo.', 'ပုံတင်၍ မရပါ။'),
              'bi-exclamation-triangle-fill'
            );
            return;
          }
          renderProfile(result.body);
          window.AdminUI.toast('ပရိုဖိုင်ပုံ ပြောင်းလဲပြီးပါပြီ။', 'Profile photo updated.');
        })
        .catch(function () {
          window.AdminUI.toast('ပုံတင်၍ မရပါ။', 'Could not upload photo.', 'bi-exclamation-triangle-fill');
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
      var currentPassword = document.getElementById('currentPasswordInput').value;
      var newPassword = document.getElementById('newPasswordInput').value;
      var confirmPassword = document.getElementById('confirmPasswordInput').value;
      var wantsPasswordChange = currentPassword || newPassword || confirmPassword;

      if (!fullName || !phoneNumber) {
        window.AdminUI.toast('အမည်နှင့် ဖုန်းနံပါတ် ဖြည့်စွက်ပါ။', 'Full name and phone number are required.', 'bi-exclamation-triangle-fill');
        return;
      }
      if (wantsPasswordChange) {
        if (!currentPassword || !newPassword || !confirmPassword) {
          window.AdminUI.toast('စကားဝှက်ပြောင်းရန် ကွက်လပ်များအားလုံး ဖြည့်စွက်ပါ။', 'Fill in all password fields to change your password.', 'bi-exclamation-triangle-fill');
          return;
        }
        if (newPassword !== confirmPassword) {
          window.AdminUI.toast('စကားဝှက်အသစ် နှစ်ခု မတူညီပါ။', 'New password and confirmation do not match.', 'bi-exclamation-triangle-fill');
          return;
        }
        if (newPassword.length < 8) {
          window.AdminUI.toast('စကားဝှက်အသစ်သည် အနည်းဆုံး စာလုံး ၈ လုံး ရှိရမည်။', 'New password must be at least 8 characters.', 'bi-exclamation-triangle-fill');
          return;
        }
      }

      saveBtn.disabled = true;

      window.AdminUI.authFetch('/api/v1/users/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName: fullName, phoneNumber: phoneNumber })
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

          return window.AdminUI.authFetch('/api/v1/users/me/password', {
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
          window.AdminUI.toast('အပြောင်းအလဲများ သိမ်းဆည်းပြီးပါပြီ။', 'Changes saved.');
        })
        .catch(function (err) {
          window.AdminUI.toast(err.message, err.message, 'bi-exclamation-triangle-fill');
        })
        .finally(function () {
          saveBtn.disabled = false;
        });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    loadProfile();
    initChangePhoto();
    initCancel();
    initSave();
  });
})();
