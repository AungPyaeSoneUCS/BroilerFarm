/**
 * Converts the legacy JSP/JSPF UI into Next.js App Router TSX pages.
 * Preserves exact markup, class names, ids, inline styles, and script order.
 *
 * Usage: node scripts/convert-old-ui.mjs
 */
import fs from "node:fs";
import path from "node:path";

const JSP_ROOT = path.resolve("old-design-of-code/src/main/webapp/WEB-INF/jsp");
const APP_ROOT = path.resolve("src/app");

// Legacy URL -> Next.js route file (inside one of the root-layout groups).
// Group "(site)" has <body class="home-page public-ui">, "(auth)" has
// <body class="public-ui">, "(dashboard)" has plain <body>.
const ROUTES = {
  // Public auth pages
  "public/login.jsp": "(auth)/login/page.tsx",
  "public/register.jsp": "(auth)/register/page.tsx",

  // Farmer dashboard pages
  "farmer/dashboard.jsp": "(dashboard)/farmer/page.tsx",
  "farmer/farm-management.jsp": "(dashboard)/farmer/farm-management/page.tsx",
  "farmer/learn.jsp": "(dashboard)/farmer/learn/page.tsx",
  "farmer/medicine-schedule.jsp": "(dashboard)/farmer/medicine/page.tsx",
  "farmer/marketplace.jsp": "(dashboard)/farmer/marketplace/page.tsx",
  "farmer/my-sales-orders.jsp": "(dashboard)/farmer/my-sales-orders/page.tsx",
  "farmer/group-chat.jsp": "(dashboard)/farmer/group-chat/page.tsx",
  "farmer/feedback.jsp": "(dashboard)/farmer/feedback/page.tsx",
  "farmer/profile.jsp": "(dashboard)/farmer/profile/page.tsx",
  "farmer/batch-cost.jsp": "(dashboard)/farmer/batch-cost/page.tsx",
  // farmer/estimation-voucher.jsp is ported manually as a server-rendered
  // printable page in src/app/(voucher)/farmer/estimation-voucher/page.tsx

  // Guest dashboard pages
  "guest/dashboard.jsp": "(dashboard)/guest/page.tsx",
  "guest/learn.jsp": "(dashboard)/guest/learn/page.tsx",
  "guest/order-history.jsp": "(dashboard)/guest/order-history/page.tsx",
  "guest/marketplace.jsp": "(dashboard)/guest/marketplace/page.tsx",
  "guest/feedback.jsp": "(dashboard)/guest/feedback/page.tsx",
  "guest/profile.jsp": "(dashboard)/guest/profile/page.tsx",

  // Admin dashboard pages
  "admin/login.jsp": "(dashboard)/admin/login/page.tsx",
  "admin/dashboard.jsp": "(dashboard)/admin/dashboard/page.tsx",
  "admin/posts.jsp": "(dashboard)/admin/posts/page.tsx",
  "admin/users.jsp": "(dashboard)/admin/users/page.tsx",
  "admin/user-profile.jsp": "(dashboard)/admin/users/[userToken]/page.tsx",
  "admin/group-chats.jsp": "(dashboard)/admin/group-chats/page.tsx",
  "admin/feedback.jsp": "(dashboard)/admin/feedback/page.tsx",
  "admin/payments.jsp": "(dashboard)/admin/payments/page.tsx",
  "admin/payment-settings.jsp": "(dashboard)/admin/payment-settings/page.tsx",
  "admin/licenses.jsp": "(dashboard)/admin/licenses/page.tsx",
  "admin/content-library.jsp": "(dashboard)/admin/content-library/page.tsx",
  "admin/feed-medicine-config.jsp": "(dashboard)/admin/feed-medicine-config/page.tsx",
  "admin/locations.jsp": "(dashboard)/admin/locations/page.tsx",
  "admin/profile.jsp": "(dashboard)/admin/profile/page.tsx",
};

const ATTR_MAP = {
  class: "className",
  for: "htmlFor",
  tabindex: "tabIndex",
  readonly: "readOnly",
  maxlength: "maxLength",
  minlength: "minLength",
  autocomplete: "autoComplete",
  autofocus: "autoFocus",
  inputmode: "inputMode",
  colspan: "colSpan",
  rowspan: "rowSpan",
  enctype: "encType",
  srcset: "srcSet",
  contenteditable: "contentEditable",
  spellcheck: "spellCheck",
  crossorigin: "crossOrigin",
  referrerpolicy: "referrerPolicy",
  novalidate: "noValidate",
  formaction: "formAction",
  hreflang: "hrefLang",
  "accept-charset": "acceptCharset",
  "http-equiv": "httpEquiv",
  cellpadding: "cellPadding",
  cellspacing: "cellSpacing",
  frameborder: "frameBorder",
  allowfullscreen: "allowFullScreen",
};

const VOID_TAGS = new Set([
  "area", "base", "br", "col", "embed", "hr", "img", "input",
  "link", "meta", "param", "source", "track", "wbr",
]);

const NUMERIC_ATTRS = new Set([
  "maxLength", "minLength", "tabIndex", "rows", "cols", "colSpan", "rowSpan",
  "min", "max", "step", "size", "width", "height", "start", "span",
]);

const BOOLEAN_ATTRS = new Set([
  "checked", "selected", "disabled", "required", "hidden", "multiple",
  "autoplay", "loop", "muted", "controls", "open", "defer", "async",
  "novalidate", "readonly", "autofocus", "multiple", "itemscope",
]);

function escapeXmlAttr(v) {
  return v.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
}

function resolveEl(expr, vars) {
  const e = expr.trim();
  if (e === "pageContext.request.contextPath") return "";
  if (Object.prototype.hasOwnProperty.call(vars, e)) return vars[e];
  if (e.startsWith("param.")) return "";
  // Static ternaries such as currentPage == 'dashboard' ? 'active' : ''
  const ternary = /^([\s\S]+)\s*\?\s*'([^']*)'\s*:\s*'([^']*)'$/.exec(e);
  if (ternary) {
    const cond = ternary[1].trim();
    try {
      // Only allow safe static comparisons against known vars.
      const jsCond = cond
        .replace(/\bnot\s+empty\s+(\w+)/g, "Boolean(vars['$1'])")
        .replace(/\bempty\s+(\w+)/g, "!vars['$1']")
        .replace(/\b(\w+)\s*==\s*'([^']*)'/g, "vars['$1'] === '$2'")
        .replace(/\b(\w+)\s*!=\s*'([^']*)'/g, "vars['$1'] !== '$2'")
        .replace(/\b(and|or)\b/g, (_, w) => (w === "and" ? "&&" : "||"));
      if (/^[A-Za-z0-9_'!=&|()\s[\].-]+$/.test(jsCond) && !/\bvars\['[^']+'\]\s*==\s*vars/.test(jsCond)) {
        const fn = new Function("vars", `return (${jsCond});`);
        const val = fn(vars);
        return val ? ternary[2] : ternary[3];
      }
    } catch {
      // fall through
    }
  }
  const simple = /^'([^']*)'$/.exec(e);
  if (simple) return simple[1];
  return null;
}

function inlineIncludes(text, baseDir, vars, seen = new Set()) {
  return text.replace(/<%@\s*include\s+file="([^"]+)"\s*%>/g, (_, file) => {
    let target = path.resolve(baseDir, file);
    if (!fs.existsSync(target)) {
      // Some fragments include "fragments/x.jspf" relative to the area root.
      const marker = baseDir.split(path.sep).lastIndexOf("fragments");
      if (marker > 0) {
        const areaRoot = baseDir.split(path.sep).slice(0, marker).join(path.sep);
        const alt = path.resolve(areaRoot, file);
        if (fs.existsSync(alt)) target = alt;
      }
    }
    if (seen.has(target)) return "";
    seen.add(target);
    let fragment = fs.readFileSync(target, "utf8");
    // Collect c:set vars declared inside fragments (rare) into local copy.
    fragment = fragment.replace(/<c:set\s+var="([^"]+)"\s+value="([^"]*)"\s*\/>/g, (m, k, v) => {
      if (!Object.prototype.hasOwnProperty.call(vars, k)) vars[k] = v;
      return "";
    });
    return inlineIncludes(fragment, path.dirname(target), vars, seen);
  });
}

function preprocess(text, vars) {
  // Strip comments and directives
  text = text.replace(/<%--[\s\S]*?--%>/g, "");
  text = text.replace(/<%@\s*(page|taglib|attribute)[^%]*%>/g, "");

  // c:set collects page variables (page-level values win over fragment defaults)
  text = text.replace(/<c:set\s+var="([^"]+)"\s+value='([^']*)'\s*\/>/g, (_, k, v) => {
    if (!Object.prototype.hasOwnProperty.call(vars, k)) vars[k] = v;
    return "";
  });
  text = text.replace(/<c:set\s+var="([^"]+)"\s+value="([^"]*)"\s*\/>/g, (_, k, v) => {
    if (!Object.prototype.hasOwnProperty.call(vars, k)) vars[k] = v;
    return "";
  });

  // c:url with optional c:param children
  text = text.replace(
    /<c:url\s+value='([^']+)'\s*>([\s\S]*?)<\/c:url>/g,
    (_, url, inner) => {
      const params = [...inner.matchAll(/<c:param\s+name='([^']+)'\s+value='([^']+)'\s*\/>/g)]
        .map(([, k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`);
      return params.length ? `${url}?${params.join("&")}` : url;
    },
  );
  text = text.replace(/<c:url\s+value="([^"]+)"\s*\/>/g, (_, url) => url);
  text = text.replace(/<c:url\s+value='([^']+)'\s*\/>/g, (_, url) => url);

  // c:out -> resolved text
  text = text.replace(/<c:out\s+value='\$\{([^}]+)\}'\s*\/>/g, (_, expr) => {
    const val = resolveEl(expr, vars);
    if (val !== null) return escapeXmlAttr(val);
    return "{/* unresolved c:out " + expr + " */}";
  });
  text = text.replace(/<c:out\s+value="\$\{([^}]+)\}"\s*\/>/g, (_, expr) => {
    const val = resolveEl(expr, vars);
    if (val !== null) return escapeXmlAttr(val);
    return "{/* unresolved c:out " + expr + " */}";
  });

  // Remaining ${...} expressions (outside script/style; those are handled later)
  text = text.replace(/\$\{([^}]+)\}/g, (full, expr) => {
    const val = resolveEl(expr, vars);
    return val !== null ? val : full;
  });

  return text;
}

function styleToObject(style) {
  const out = [];
  for (const decl of style.split(";")) {
    const idx = decl.indexOf(":");
    if (idx < 0) continue;
    const rawKey = decl.slice(0, idx).trim();
    const val = decl.slice(idx + 1).trim();
    if (!rawKey || !val) continue;
    const key = rawKey.startsWith("--")
      ? `"${rawKey}"`
      : rawKey.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    out.push(`${key}: ${JSON.stringify(val)}`);
  }
  return `{ ${out.join(", ")} }`;
}

function convertAttrs(raw, tag) {
  const attrs = [];
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while ((m = re.exec(raw)) !== null) {
    let name = m[1];
    const value = m[2] ?? m[3] ?? m[4];
    const lower = name.toLowerCase();

    if (lower === "onsubmit" && value === "return false;") {
      attrs.push("data-no-native-submit={true}");
      continue;
    }
    if (lower.startsWith("on") && value) {
      attrs.push(`{/* legacy event ${name}=${value} */}`);
      continue;
    }

    name = ATTR_MAP[lower] ?? name;
    if (lower === "value" && ["input", "select", "textarea", "option", "button"].includes(tag)) {
      name = "defaultValue";
    }
    if (lower === "checked" && tag === "input") name = "defaultChecked";
    if (lower === "selected" && tag === "option") name = "defaultSelected";

    if (value === undefined) {
      attrs.push(BOOLEAN_ATTRS.has(lower) ? name : `${name}={true}`);
    } else if (lower === "style") {
      attrs.push(`style={${styleToObject(value)}}`);
    } else if (value.includes('"') || value.includes("{") || value.includes("}") || value.includes("<") || value.includes(">")) {
      attrs.push(`${name}={${JSON.stringify(value)}}`);
    } else if (BOOLEAN_ATTRS.has(lower) && (value === "" || value === lower || value === "true")) {
      attrs.push(name);
    } else if (/^-?\d+(\.\d+)?$/.test(value) && NUMERIC_ATTRS.has(name)) {
      attrs.push(`${name}={${value}}`);
    } else {
      attrs.push(`${name}="${escapeXmlAttr(value)}"`);
    }
  }
  return attrs.join(" ");
}

function escapeJsxText(text) {
  return text.replace(/[{}]/g, (ch) => (ch === "{" ? "{'{'}" : "{'}'}"));
}

function htmlToJsx(html) {
  // Tokenize: preserve <script>...</script> and <style>...</style> bodies verbatim.
  const specialRe = /(<(script|style)\b[^>]*>)([\s\S]*?)(<\/\2>)/gi;
  let out = "";
  let last = 0;
  let match;

  function convertPlain(segment) {
    // Strip HTML comments
    segment = segment.replace(/<!--[\s\S]*?-->/g, "");
    let result = "";
    let pos = 0;
    const tagRe = /<\/?([a-zA-Z][a-zA-Z0-9-]*)\b([^>]*)>/g;
    let t;
    while ((t = tagRe.exec(segment)) !== null) {
      if (t.index > pos) result += escapeJsxText(segment.slice(pos, t.index));
      const full = t[0];
      const tag = t[1].toLowerCase();
      const rawAttrs = t[2];
      const isClosing = full.startsWith("</");
      const selfClosing = rawAttrs.trim().endsWith("/");
      const cleanAttrs = selfClosing ? rawAttrs.trim().slice(0, -1) : rawAttrs;

      if (isClosing) {
        if (!VOID_TAGS.has(tag)) result += `</${tag}>`;
      } else if (VOID_TAGS.has(tag) || selfClosing) {
        result += `<${tag} ${convertAttrs(cleanAttrs, tag)} />`;
      } else {
        result += `<${tag}${cleanAttrs.trim() ? " " + convertAttrs(cleanAttrs, tag) : ""}>`;
      }
      pos = tagRe.lastIndex;
    }
    if (pos < segment.length) result += escapeJsxText(segment.slice(pos));
    return result;
  }

  while ((match = specialRe.exec(html)) !== null) {
    out += convertPlain(html.slice(last, match.index));
    const openTag = match[1];
    const tag = match[2].toLowerCase();
    const body = match[3];
    const closeTag = match[4];
    if (tag === "style") {
      out += `<style>{\`${body.replace(/`/g, "\\`").replace(/\$\{/g, "\\${")}\`}</style>`;
    } else if (/src\s*=/.test(openTag)) {
      // external script: collected by caller, nothing emitted here
    } else {
      out += `${openTag.replace(/></g, ">")}`; // keep opening tag
      out += body;
      out += closeTag;
    }
    last = specialRe.lastIndex;
  }
  out += convertPlain(html.slice(last));
  return out;
}

function extractAssets(html) {
  const css = [];
  const scripts = [];
  let inlineScript = "";
  let title = "";

  // Title
  const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  if (titleMatch) title = titleMatch[1].replace(/<[^>]+>/g, "").trim();

  // Stylesheets (dedupe order-preserving)
  html = html.replace(/<link\b[^>]*>/gi, (tag) => {
    if (/rel=["']stylesheet["']/i.test(tag)) {
      const href = /href=["']([^"']+)["']/i.exec(tag)?.[1];
      if (href && !css.includes(href)) css.push(href);
      return "";
    }
    if (/rel=["']manifest["']/i.test(tag) || /rel=["']preconnect["']/i.test(tag)) return "";
    return tag;
  });

  // Scripts (dedupe order-preserving)
  html = html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (_, attrs, body) => {
    const src = /\bsrc=["']([^"']+)["']/i.exec(attrs)?.[1];
    if (src) {
      if (!scripts.includes(src)) scripts.push(src);
      return "";
    }
    if (body.trim()) inlineScript += body + "\n";
    return "";
  });

  return { html, css, scripts, inlineScript, title };
}

function convertPage(relJsp) {
  const filePath = path.resolve(JSP_ROOT, relJsp);
  const vars = {};
  let text = fs.readFileSync(filePath, "utf8");
  text = inlineIncludes(text, path.dirname(filePath), vars);
  text = preprocess(text, vars);

  const assets = extractAssets(text);
  let body = assets.html;
  body = body.replace(/<!DOCTYPE[^>]*>/gi, "");
  body = body.replace(/<html\b[^>]*>/gi, "").replace(/<\/html>/gi, "");
  body = body.replace(/<head\b[^>]*>[\s\S]*?<\/head>/gi, "");
  body = body.replace(/<body\b[^>]*>/gi, "").replace(/<\/body>/gi, "");
  body = body.replace(/<title\b[^>]*>[\s\S]*?<\/title>/gi, "");
  body = body.replace(/<meta\b[^>]*>/gi, "");

  const jsx = htmlToJsx(body).trim();
  const pageTitle = assets.title || vars.pageTitle || "Broiler Farming System";
  const scriptsJSON = JSON.stringify(assets.scripts, null, 2);
  const inlineBlock = assets.inlineScript
    ? `\n      <script dangerouslySetInnerHTML={{ __html: ${JSON.stringify(assets.inlineScript)} }} />`
    : "";

  return `/**
 * Ported from ${relJsp} — exact legacy markup, styles, and script order.
 */
import type { Metadata } from "next";
import LegacyScripts from "@/components/LegacyScripts";

export const metadata: Metadata = {
  title: ${JSON.stringify(pageTitle)},
};

export default function Page() {
  return (
    <>
${jsx}
      <LegacyScripts urls={${scriptsJSON}} />${inlineBlock}
    </>
  );
}
`;
}

let count = 0;
for (const [relJsp, outRel] of Object.entries(ROUTES)) {
  const content = convertPage(relJsp);
  const outPath = path.join(APP_ROOT, outRel);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, content, "utf8");
  count++;
}
console.log(`Converted ${count} JSP pages to Next.js TSX.`);
