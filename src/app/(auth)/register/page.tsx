/**
 * Ported from public/register.jsp — exact legacy markup, styles, and script order.
 */
import type { Metadata } from "next";
import LegacyScripts from "@/components/LegacyScripts";

export const metadata: Metadata = {
  title: "Register | Broiler Farming System",
};

export default function Page() {
  return (
    <>
<div className="login-shell">

  <div className="login-card register-card">
    <div className="login-card-body">
      <div className="login-brand">
        <div className="brand-icon"><img src="/uploads/logo/logo4.png" alt="BoilerFarm logo" /></div>
        <h1>အကောင့်ဖွင့်မည်</h1>
      </div>

      <div className="login-alert" id="registerAlert">
        <i className="bi bi-exclamation-triangle-fill"></i>
        <span></span>
      </div>

      <form id="registerForm" noValidate>
        
        <div className="form-group">
          <label>အကောင့်အမျိုးအစား</label>
          <div className="account-type-group" id="accountTypeGroup">
            <button type="button" className="account-type-option active" data-account-type="FARMER">
              <i className="bi bi-person-workspace"></i>
              <span>ကြက်မွေးသူ</span>
            </button>
            <button type="button" className="account-type-option" data-account-type="GUEST">
              <i className="bi bi-person"></i>
              <span>ကြက်ဝယ်သူ</span>
            </button>
          </div>
        </div>

        <div className="form-group">
          <label>အမည်အပြည့်အစုံ</label>
          <div className="input-wrap">
            <i className="bi bi-person-fill"></i>
            <input type="text" id="fullName" autoComplete="name" />
          </div>
        </div>

        <div className="form-group">
          <label>အသုံးပြုသူအမည်</label>
          <div className="input-wrap">
            <i className="bi bi-at"></i>
            <input type="text" id="username" autoComplete="username" />
          </div>
        </div>

        <div className="form-group">
          <label>ဖုန်းနံပါတ်</label>
          <div className="input-wrap">
            <i className="bi bi-telephone-fill"></i>
            
            <input type="text" inputMode="numeric" data-my-digits-input={true} id="phoneNumber" autoComplete="tel" />
          </div>
        </div>

        <div className="form-group">
          <label>အီးမေးလ်</label>
          <div className="input-wrap">
            <i className="bi bi-envelope-fill"></i>
            <input type="email" id="email" autoComplete="email" />
          </div>
        </div>

        <div className="form-group">
          <label>တည်နေရာ (ရွေးချယ်ရန်)</label>
          <div className="input-wrap">
            <i className="bi bi-geo-alt-fill"></i>
            <select id="location">
              <option defaultValue="">တည်နေရာကို ရွေးချယ်ပါ</option>
              <option defaultValue="ကချင်ပြည်နယ်">ကချင်ပြည်နယ်</option>
              <option defaultValue="ကယားပြည်နယ်">ကယားပြည်နယ်</option>
              <option defaultValue="ကရင်ပြည်နယ်">ကရင်ပြည်နယ်</option>
              <option defaultValue="ချင်းပြည်နယ်">ချင်းပြည်နယ်</option>
              <option defaultValue="စစ်ကိုင်းတိုင်းဒေသကြီး">စစ်ကိုင်းတိုင်းဒေသကြီး</option>
              <option defaultValue="တနင်္သာရီတိုင်းဒေသကြီး">တနင်္သာရီတိုင်းဒေသကြီး</option>
              <option defaultValue="ပဲခူးတိုင်းဒေသကြီး">ပဲခူးတိုင်းဒေသကြီး</option>
              <option defaultValue="မကွေးတိုင်းဒေသကြီး">မကွေးတိုင်းဒေသကြီး</option>
              <option defaultValue="မန္တလေးတိုင်း">မန္တလေးတိုင်း</option>
              <option defaultValue="မွန်ပြည်နယ်">မွန်ပြည်နယ်</option>
              <option defaultValue="ရခိုင်ပြည်နယ်">ရခိုင်ပြည်နယ်</option>
              <option defaultValue="ရန်ကုန်တိုင်းဒေသကြီး">ရန်ကုန်တိုင်းဒေသကြီး</option>
              <option defaultValue="ရှမ်းပြည်နယ်">ရှမ်းပြည်နယ်</option>
              <option defaultValue="ဧရာ၀တီတိုင်းဒေသကြီး">ဧရာ၀တီတိုင်းဒေသကြီး</option>
              <option defaultValue="နေပြည်တော်ပြည်ထောင်စုနယ်​မြေ">နေပြည်တော်ပြည်ထောင်စုနယ်​မြေ</option>
            </select>
          </div>
        </div>

        <div className="form-group">
          <label>စကားဝှက်</label>
          <div className="input-wrap">
            <i className="bi bi-lock-fill"></i>
            <input type="password" id="password" autoComplete="new-password" maxLength={15} />
          </div>
        </div>

        <div className="form-group">
          <label>စကားဝှက် အတည်ပြုရန်</label>
          <div className="input-wrap">
            <i className="bi bi-lock-fill"></i>
            <input type="password" id="confirmPassword" autoComplete="new-password" maxLength={15} />
          </div>
        </div>

        <button type="submit" className="pbtn pbtn-primary pbtn-block btn btn-gold login-btn" id="registerBtn">
          <span id="registerBtnLabel">
            <i className="bi bi-person-plus-fill"></i>
            <span>အကောင့်ဖွင့်မည်</span>
          </span>
        </button>
      </form>

      <p className="login-footnote">
        <span>အကောင့်ရှိပြီးသားလား?</span>
        <a className="pbtn pbtn-quiet" href="/login">ဝင်ရောက်ရန်</a>
      </p>
    </div>
  </div>
</div>









***********************************************************************************************
      <LegacyScripts urls={[
  "/shared/assets/js/burmese-numerals.js",
  "/shared/assets/js/myanmar-numeral-display.js",
  "/shared/assets/js/phone-validation.js",
  "/shared/assets/js/email-validation.js",
  "/shared/assets/js/password-validation.js",
  "/public_assets/js/register-page.js"
]} />
    </>
  );
}
