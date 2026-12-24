/**
 * Ported from templates/site/home.html — exact legacy markup and styles.
 */
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Poultry Farm | Broiler Farming System",
};

export default function Page() {
  return (
    <section className="home-hero">
      <div className="home-hero-media" aria-hidden="true"></div>

      <header className="home-nav">
        <div className="home-nav-inner">
          <a className="home-brand" href="/">
            Broiler Farm Management and Commerce Platform
          </a>
          <nav className="home-nav-actions" aria-label="အကောင့်">
            <a className="pbtn pbtn-ghost home-btn home-btn-ghost" href="/login">
              အကောင့်ဝင်ရန်
            </a>
            <a className="pbtn pbtn-secondary home-btn home-btn-solid" href="/register">
              အကောင့်ဖွင့်ရန်
            </a>
          </nav>
        </div>
      </header>

      <div className="home-hero-body">
        <div className="home-hero-text">
          <h1 className="home-hero-title">
            <span>လူမှုစီးပွား တိုးတက်ဖို့</span>
            <span>ကြက်မွေးကြပါစို့</span>
          </h1>
        </div>
        <div className="home-hero-gallery">
          <span className="home-hero-gallery-ring" aria-hidden="true"></span>
          <figure className="home-hero-gallery-frame home-hero-gallery-frame--main">
            <img
              src="/public_assets/images/hero-flock.jpg"
              alt="ကျန်းမာသော ကြက်အုပ်စု"
              width={900}
              height={600}
              loading="eager"
              decoding="async"
            />
          </figure>
          <figure className="home-hero-gallery-frame home-hero-gallery-frame--secondary">
            <img
              src="/public_assets/images/hero-farmhouse.jpg"
              alt="မော်ဒန် ကြက်ကျောင်း"
              width={640}
              height={437}
              loading="eager"
              decoding="async"
            />
          </figure>
          <figure className="home-hero-gallery-frame home-hero-gallery-frame--accent">
            <img
              src="/public_assets/images/hero-farmer.jpg"
              alt="တောင်သူ ကြက်များကို အစာကျွေးနေသည်"
              width={900}
              height={675}
              loading="eager"
              decoding="async"
            />
          </figure>
        </div>
      </div>

      <div className="home-features">
        <a className="pbtn pbtn-secondary home-feature-card" href="/breeds">
          ကြက်မျိုးစိတ်များ
        </a>
        <a className="pbtn pbtn-secondary home-feature-card" href="/articles">
          ဗဟုသုတဆောင်းပါးများ
        </a>
        <a className="pbtn pbtn-secondary home-feature-card" href="/faq">
          မေးလေ့ရှိသောမေးခွန်းများ
        </a>
        <a className="pbtn pbtn-secondary home-feature-card" href="/guide">
          လမ်းညွှန်ချက်များ
        </a>
      </div>
    </section>
  );
}
