/* Ported verbatim from templates/site/fragments/layout.html */
import LegacyScripts from "@/components/LegacyScripts";

const LINKS = [
  { key: "home", href: "/", icon: "bi-house-door", label: "ပင်မစာမျက်နှာ" },
  { key: "breeds", href: "/breeds", icon: "bi-egg", label: "ကြက်မျိုးစိတ်များ" },
  { key: "articles", href: "/articles", icon: "bi-journal-richtext", label: "ဗဟုသုတဆောင်းပါးများ" },
  { key: "guide", href: "/guide", icon: "bi-book", label: "လမ်းညွှန်ချက်များ" },
  { key: "faq", href: "/faq", icon: "bi-question-circle", label: "မေးလေ့ရှိသောမေးခွန်းများ" },
];

export function SiteSidebar({ active }: { active: string }) {
  return (
    <aside className="site-sidebar">
      <a className="site-sidebar-brand" href="/">
        <span className="site-sidebar-brand-icon" aria-hidden="true">
          <i className="bi bi-egg-fried"></i>
        </span>
        <span className="site-sidebar-brand-text">
          Broiler Farm Management and Commerce Platform
        </span>
      </a>

      <nav className="site-sidebar-nav" aria-label="အများသူငှာ စာမျက်နှာများ">
        {LINKS.map((item) => (
          <a
            key={item.key}
            className={`site-sidebar-link ${active === item.key ? "active" : ""}`}
            href={item.href}
            aria-current={active === item.key ? "page" : undefined}
          >
            <i className={`bi ${item.icon}`} aria-hidden="true"></i>
            <span>{item.label}</span>
          </a>
        ))}
      </nav>

      <div className="site-sidebar-auth">
        <a className="pbtn pbtn-ghost pbtn-block" href="/login">
          အကောင့်ဝင်ရန်
        </a>
        <a className="pbtn pbtn-secondary pbtn-block" href="/register">
          အကောင့်ဖွင့်ရန်
        </a>
      </div>
    </aside>
  );
}

export function SitePageHeader({
  titleMy,
  subMy,
}: {
  titleMy: string;
  subMy?: string;
}) {
  return (
    <div className="site-page-header">
      <div className="site-container">
        <h1>{titleMy}</h1>
        {subMy ? <p>{subMy}</p> : null}
      </div>
    </div>
  );
}

export function SiteGuideScripts({ extra = [] }: { extra?: string[] }) {
  return (
    <LegacyScripts
      urls={[
        "https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js",
        "/shared/assets/js/guide-common.js",
        ...extra,
      ]}
    />
  );
}
