// Builds the Yakyard website into site/dist. Run: npm run site:build
// Plain Node, one dependency (marked) to turn the docs into pages.
// Set SITE_URL to the address the site will live at, so share cards get absolute links.
import { mkdir, readFile, writeFile, readdir, copyFile, rm, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Marked } from "marked";
import { icon, yakMark } from "./src/icons.mjs";
import { homePage, pressPage, docsHubPage, notFoundPage, releasePages } from "./src/pages.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const DIST = path.join(HERE, "dist");
const SITE_URL = (process.env.SITE_URL || "https://yakyard-site.workers.dev").replace(/\/$/, "");
const REPO = "https://github.com/yakyard/yakyard";
export const DEPLOY_URL = "https://deploy.workers.cloudflare.com/?url=https://github.com/yakyard/yakyard";
// IndexNow wants a public token served from the site; derived from the address so it never changes and is not a secret
const INDEXNOW_KEY = createHash("sha256").update(`indexnow ${SITE_URL}`).digest("hex").slice(0, 32);
const VERSION = JSON.parse(await readFile(path.join(ROOT, "package.json"), "utf8")).version;

// Pages and Workers serve /x/index.html at /x/ and 308 /x to it, so every page URL we print ends in a slash.
// Paths to files (an asset extension) are left alone.
const FILE_EXT = /\.(css|js|mjs|json|webmanifest|xml|txt|ico|png|svg|webp|jpg|jpeg|gif|avif|woff2?|mp3|webm|ogg|wav|mp4|pdf|zip|html)$/i;
export function slashed(p) {
  const [, base, rest] = p.match(/^([^?#]*)(.*)$/);
  if (!base || base.endsWith("/") || FILE_EXT.test(base)) return p;
  return `${base}/${rest}`;
}

// ---------- assets ----------
async function copyDir(from, to, filter = () => true) {
  await mkdir(to, { recursive: true });
  for (const name of await readdir(from)) {
    const src = path.join(from, name);
    if ((await stat(src)).isDirectory()) await copyDir(src, path.join(to, name), filter);
    else if (filter(name)) await copyFile(src, path.join(to, name));
  }
}

const imgFiles = (await readdir(path.join(HERE, "static/img"))).filter((f) => f.endsWith(".webp"));
// "hero-light" -> [{w, file}], smallest first
function sizes(name) {
  const re = new RegExp(`^${name}-(\\d+)\\.webp$`);
  const list = imgFiles.map((f) => (f.match(re) ? { w: +f.match(re)[1], file: f } : null)).filter(Boolean);
  if (!list.length) throw new Error(`No web image for ${name}. Run python3 site/tools/images.py`);
  return list.sort((a, b) => a.w - b.w);
}
const SHOT_DIMS = {}; // filled from the original PNG headers
async function pngSize(file) {
  const b = await readFile(file);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}
for (const dir of ["docs/screens", "docs/guide"]) {
  for (const f of await readdir(path.join(ROOT, dir))) {
    if (!f.endsWith(".png")) continue;
    const key = (dir.endsWith("guide") ? "guide-" : "") + f.replace(/\.png$/, "");
    SHOT_DIMS[key] = await pngSize(path.join(ROOT, dir, f));
  }
}

// <img> with srcset for a screenshot. opts: alt, sizes, cls, eager
export function shot(name, { alt, sz = "100vw", cls = "", eager = false } = {}) {
  const list = sizes(name);
  const dims = SHOT_DIMS[name];
  const src = list.find((s) => s.w >= 960) || list[list.length - 1];
  const srcset = list.map((s) => `/img/${s.file} ${s.w}w`).join(", ");
  return `<img src="/img/${src.file}" srcset="${srcset}" sizes="${sz}" width="${dims.w}" height="${dims.h}" alt="${esc(alt)}"${cls ? ` class="${cls}"` : ""}${eager ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"'}>`;
}
export function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// ---------- layout ----------
const NAV = [
  ["/why", "Why"],
  ["/compare", "Compare"],
  ["/faq", "FAQ"],
  ["/docs", "Docs"],
  ["/press", "Press", "opt"],
];

let CSS_HREF = "/site.css";
let JS_HREF = "/site.js";
let MOTION_HREF = "/motion.js";

export function layout({ title, seoTitle = null, description, urlPath, og = "home", body, current = "", jsonld = null, home = false, noindex = false, ogType = "website" }) {
  const canonical = SITE_URL + slashed(urlPath);
  // the <title> can differ from the on-page H1; the brand suffix is only added when the name isn't there yet
  const shown = seoTitle ?? title;
  const fullTitle = urlPath === "/" || /yakyard/i.test(shown) ? shown : `${shown} · Yakyard`;
  const ogUrl = `${SITE_URL}/og/${og}.jpg`;
  // every indexable page says what it is, even the hand-built ones
  if (!jsonld && !noindex && urlPath !== "/") jsonld = { "@context": "https://schema.org", "@type": "WebPage", "@id": `${canonical}#page`, url: canonical, name: shown, description, inLanguage: "en", isPartOf: { "@id": `${SITE_URL}/#website` }, about: { "@id": `${SITE_URL}/#app` }, publisher: { "@id": `${SITE_URL}/#org` }, image: ogUrl };
  const ld = (Array.isArray(jsonld) ? jsonld : jsonld ? [jsonld] : []).map((j) => `\n<script type="application/ld+json">${JSON.stringify(j).replace(/</g, "\\u003c")}</script>`).join("");
  const nav = NAV.map(([href, label, cls]) => `<li${cls ? ` class="${cls}"` : ""}><a href="${href}"${current === href ? ' aria-current="page"' : ""}>${label}</a></li>`).join("");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="google-site-verification" content="ShLCnFfmQo0s-xHpGL5QxNrNFnBC62-aAmqJn3fPNpo">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? `<meta name="robots" content="noindex">` : `<link rel="canonical" href="${canonical}">`}
<meta name="theme-color" content="#fff8e6" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#120f2e" media="(prefers-color-scheme: dark)">
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="Yakyard">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${ogUrl}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(fullTitle)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(fullTitle)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${ogUrl}">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/brand/app-icon-180.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="alternate" type="application/rss+xml" title="Yakyard blog" href="/blog/feed.xml">
<link rel="preload" href="/fonts/RammettoOne-Regular.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/WixMadeforText-Variable.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${CSS_HREF}">${ld}
<script>document.documentElement.classList.add("js")</script>
<script src="${JS_HREF}" defer${home ? ` data-motion="${MOTION_HREF}"` : ""}></script>
</head>
<body${home ? ' class="home"' : ""}>
<a class="skip" href="#main">Skip to content</a>
<header class="nav" id="top">
  <div class="wrap">
    <a class="nav__logo" href="/" aria-label="Yakyard home"${home ? " data-yak-logo" : ""}>
      <span class="lockup">${yakMark({ tile: true, cls: "yak__svg lockup__icon" })}<img class="on-light" src="/brand/yakyard-wordmark.svg" alt="" width="119" height="26"><img class="on-dark" src="/brand/yakyard-wordmark-reverse.svg" alt="" width="119" height="26"></span>
    </a>
    <nav aria-label="Main"><ul>${nav}</ul></nav>
    <div class="nav__end">
      ${home ? `<span class="snd-wrap"><button class="snd" type="button" aria-pressed="true" title="Yak sound is on"><span class="snd__ic">${icon("speaker-high", "ic ic-on")}${icon("speaker-slash", "ic ic-off")}</span><span class="sr">Sound</span><span class="snd__txt" aria-hidden="true">Sound on</span></button></span>` : ""}
      <a class="nav__gh" href="${REPO}">${icon("github-logo")}<span>GitHub</span></a>
      <a class="btn btn--primary" href="${DEPLOY_URL}">Deploy to Cloudflare</a>
    </div>
  </div>
</header>
<main id="main">
${body}
</main>
${footer()}
</body>
</html>
`;
}

function footer() {
  const col = (title, links) => `<div><h2>${title}</h2><ul>${links.map(([h, t]) => `<li><a href="${h}">${t}</a></li>`).join("")}</ul></div>`;
  return `<footer class="foot">
  <div class="wrap">
    <div class="foot__top">
      <div class="foot__brand">
        <img src="/brand/yakyard-wordmark-reverse.svg" alt="Yakyard" width="190" height="42" loading="lazy">
        <p>Free, open source team chat you run on your own Cloudflare account or your own server.</p>
      </div>
      ${col("Yakyard", [["/why", "Why Yakyard"], ["/compare", "Compare"], ["/pros-and-cons", "Pros and cons"], ["/faq", "FAQ"], ["/blog", "Blog"]])}
      ${col("Docs", [["/docs/setup", "Set it up"], ["/docs/guide", "How to use it"], ["/docs/technical", "Technical notes"], ["/docs/docker", "Your own server"], ["/docs/locked", "Locked conversations"], ["/sources", "Sources"]])}
      ${col("Alternatives", [["/open-source-slack-alternative", "Open source Slack alternative"], ["/self-hosted-slack-alternative", "Self-hosted Slack alternative"], ["/vs/slack", "Yakyard vs Slack"], ["/vs/mattermost", "Yakyard vs Mattermost"], ["/vs/zulip", "Yakyard vs Zulip"], ["/vs/ember", "Yakyard vs Ember"]])}
      ${col("Project", [[REPO, "GitHub"], [`${REPO}/blob/main/LICENSE`, "License"], ["/press", "Press kit"], [`/releases/${VERSION}`, "Releases"], [`${REPO}/blob/main/SECURITY.md`, "Security"]])}
    </div>
    <div class="foot__base">
      <p><strong>Free forever. Made by QVINTA Ltd.</strong></p>
      <p>Yakyard isn't affiliated with or endorsed by Slack, Salesforce, Cloudflare or any other company named here.</p>
    </div>
  </div>
</footer>`;
}

// ---------- markdown docs ----------
const DOCS = {
  "WHY-YAKYARD.md": { out: "/why", og: "why", title: "Why Yakyard", seo: "Why Yakyard: team chat without the per-seat bill", nav: "/why", toc: true,
    description: "Team chat shouldn't be rent. Why we made Yakyard free and open source, on your own Cloudflare account or server, and who it isn't for.",
    lede: "Your team's chat is your team's history. Here's why we stopped renting ours." },
  "COMPARE.md": { out: "/compare", og: "compare", title: "Yakyard compared", seo: "Yakyard vs Slack, Teams, Mattermost, Ember and 8 more", nav: "/compare", wide: true,
    description: "Yakyard next to Slack, Teams, Google Chat, Discord, Mattermost, Rocket.Chat, Zulip, Campfire, Element, Ember, EdgeChat and Chatto, with sources.",
    lede: "Yakyard next to the twelve chat apps teams actually choose between, with the places they beat it." },
  "FAQ.md": { out: "/faq", og: "faq", title: "Yakyard FAQ", seo: "Yakyard FAQ: cost, privacy, Slack history, license", nav: "/faq",
    description: "Straight answers about Yakyard: what it costs, who can read your messages, phone apps, Slack history, the license and support.",
    lede: "What it costs, who can read your messages, and what happens when something breaks." },
  "PROS-AND-CONS.md": { out: "/pros-and-cons", og: "pros-and-cons", title: "Pros and cons", seo: "Yakyard pros and cons: the honest list", nav: "/why",
    description: "The honest list. What Yakyard does well, what's worth knowing, and the fine print to read before you move your team.",
    lede: "What Yakyard does well, and what's worth knowing." },
  "SETUP.md": { out: "/docs/setup", og: "setup", title: "Set up Yakyard, free", seo: "Set up Yakyard on Cloudflare in about 30 minutes, free", nav: "/docs", toc: true, crumb: true,
    description: "Put Yakyard on your own Cloudflare account in about 30 minutes, without coding: account, file storage, deploy, invites, then the optional extras.",
    lede: "From a new Cloudflare account to your team signing in. No coding." },
  "GUIDE.md": { out: "/docs/guide", og: "guide", title: "Using Yakyard", seo: "Using Yakyard: channels, threads, voice notes, calls", nav: "/docs", toc: true, crumb: true,
    description: "How to use Yakyard day to day: channels, threads, voice notes with transcripts, calls, search, Later, notifications, themes and guests.",
    lede: "Everything your team does in Yakyard, with pictures." },
  "TECHNICAL.md": { out: "/docs/technical", og: "technical", title: "Technical notes", seo: "Yakyard technical notes: limits, settings, backups", nav: "/docs", toc: true, crumb: true,
    description: "How Yakyard fits Cloudflare's free plan for about 50 people, plus deploy, notifications, settings, updates, backups and how it's built.",
    lede: "For whoever runs Yakyard: limits, settings, updates and backups." },
  "DOCKER.md": { out: "/docs/docker", og: "technical", title: "Run it on your own server", seo: "Run Yakyard on your own server with Docker", nav: "/docs", toc: true, crumb: true,
    description: "Run Yakyard on your own Linux server with Docker and Caddy: setup in about 15 minutes, backups, updates, and what's different from Cloudflare.",
    lede: "Same app, your hardware. About 15 minutes if you've used docker compose before." },
  "E2EE.md": { out: "/docs/locked", og: "technical", title: "Locked conversations", seo: "Yakyard locked conversations: end-to-end encryption", nav: "/docs", toc: true, crumb: true,
    description: "How Yakyard's locked conversations work: end-to-end encryption, what the server can and can't see, and the limits.",
    lede: "Who can read a locked conversation, and what works differently in there." },
  "E2EE-HASHES.md": { out: "/docs/locked/hashes", og: "technical", title: "Locking code per release", seo: "Yakyard locking code: SHA-256 per release", nav: "/docs", crumb: true,
    description: "The SHA-256 hash of Yakyard's locking code for each release, so you can check that the encryption code you run is the code that was published.",
    lede: "Check the locking code you run is the one we published." },
  "AUDIT-APPLICATION.md": { out: "/docs/locked/audit", og: "technical", title: "Audit application", seo: "Yakyard security audit application", nav: "/docs", crumb: true,
    description: "Yakyard's application for an independent security audit of the code around its encryption library, with the scope, the threat model and the code in question.",
    lede: "Our request for an independent audit of the locking code." },
  "OPEN-SOURCE-SLACK-ALTERNATIVE.md": { out: "/open-source-slack-alternative", og: "compare", title: "Open source Slack alternative", seo: "Open source Slack alternative, free with no server: Yakyard", nav: "/compare", toc: true,
    description: "Yakyard is an open source Slack alternative under Apache 2.0: channels, threads, DMs, calls and voice notes, on your own Cloudflare account for $0.",
    lede: "Slack's layout, your own account, no per-seat bill. Here's what you get, what it costs and where the catch is." },
  "SELF-HOSTED-SLACK-ALTERNATIVE.md": { out: "/self-hosted-slack-alternative", og: "technical", title: "Self-hosted Slack alternative", seo: "Self-hosted Slack alternative on Cloudflare or Docker: Yakyard", nav: "/docs", toc: true,
    description: "Run Yakyard, a self-hosted Slack alternative, on your own Cloudflare account or your own Linux server with Docker. Setup, costs, backups and limits.",
    lede: "Two ways to host your own team chat: on your Cloudflare account with no server, or on a Linux box you already run." },
  "sources.md": { out: "/sources", og: "compare", title: "Sources", seo: "Yakyard sources: every price and limit, linked", nav: "/compare", wide: true,
    description: "Every price, limit and license in the Yakyard docs, with the vendor page it came from, so you can check each number yourself before you decide.",
    lede: "Every price, limit and license on this site comes from one of these pages." },
};
const MD_TO_URL = Object.fromEntries(Object.entries(DOCS).map(([f, d]) => [f, d.out]));
MD_TO_URL["PRESS-KIT.md"] = "/press";
const README_ANCHORS = { "what-it-costs": "/#cost", license: "/faq#is-it-open-source", "pros-and-cons": "/#pros" };

const gitDateOf = (f) => { try { return execFileSync("git", ["log", "-1", "--format=%cs", "--", f], { cwd: ROOT }).toString().trim() || null; } catch { return null; } };

// "On this page" list: heading text is decoded to plain text, then escaped, so nothing from a doc can inject markup
const unent = (t) => t.replace(/&#39;|&#x27;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
function tocHtml(headings) {
  const items = headings.map((h) => "<li><a href=\"#" + esc(h.id) + "\">" + esc(unent(h.text)) + "</a></li>").join("");
  return '<aside class="toc" aria-label="On this page"><h2>On this page</h2><ol>' + items + "</ol></aside>";
}

function slugger() {
  const seen = new Map();
  return (text) => {
    let s = text.toLowerCase().trim().replace(/<[^>]+>/g, "").replace(/&#39;|&#x27;|&apos;/g, "").replace(/&quot;|&amp;|&lt;|&gt;/g, "").replace(/[^\p{L}\p{N}\s_-]/gu, "").replace(/\s/g, "-");
    const n = seen.get(s) || 0;
    seen.set(s, n + 1);
    return n ? `${s}-${n}` : s;
  };
}

function resolveLink(href, fromDir = "docs") {
  if (/^(https?:|mailto:|#|\/)/.test(href)) return href;
  const [p, hash] = href.split("#");
  const full = path.posix.normalize(path.posix.join(fromDir, p));
  const base = path.posix.basename(full);
  if (full === "README.md") return hash && README_ANCHORS[hash] ? README_ANCHORS[hash] : "/";
  if (full.startsWith("docs/") && MD_TO_URL[base]) return MD_TO_URL[base] + (hash ? `#${hash}` : "");
  const kind = /\.\w+$/.test(full) || /^(LICENSE|NOTICE)$/.test(full) ? "blob" : "tree";
  return `${REPO}/${kind}/main/${full}${hash ? `#${hash}` : ""}`;
}

function imageFor(src) {
  const full = path.posix.normalize(path.posix.join("docs", src));
  const m = full.match(/^docs\/(screens|guide)\/(.+)\.png$/);
  if (!m) return null;
  return (m[1] === "guide" ? "guide-" : "") + m[2];
}

function renderMarkdown(md) {
  const slug = slugger();
  const headings = [];
  const marked = new Marked({
    gfm: true,
    renderer: {
      heading({ tokens, depth }) {
        const html = this.parser.parseInline(tokens);
        const id = slug(html);
        if (depth === 2) headings.push({ id, text: html.replace(/<[^>]+>/g, "") });
        return `<h${depth} id="${id}">${html}</h${depth}>\n`;
      },
      link({ href, title, tokens }) {
        const text = this.parser.parseInline(tokens);
        const url = resolveLink(href);
        return `<a href="${esc(url)}"${title ? ` title="${esc(title)}"` : ""}>${text}</a>`;
      },
      image({ href, text }) {
        const name = imageFor(href);
        if (name) return shot(name, { alt: text, sz: "(min-width: 1100px) 760px, 100vw" });
        return `<img src="${esc(resolveLink(href))}" alt="${esc(text)}" loading="lazy">`;
      },
    },
  });
  let html = marked.parse(md);
  // raw <img> tags in the docs: swap the PNG for the WebP set, keep the intended width
  html = html.replace(/<img\s+src="([^"]+\.png)"([^>]*)>/g, (m, src, rest) => {
    const name = imageFor(src);
    if (!name) return m;
    const alt = (rest.match(/alt="([^"]*)"/) || [])[1] || "";
    const w = (rest.match(/width="(\d+)"/) || [])[1];
    const img = shot(name, { alt, sz: w ? `${w}px` : "(min-width: 1100px) 760px, 100vw" });
    return w ? img.replace("<img ", `<img style="width:${w}px" `) : img;
  });
  // tables scroll sideways on phones: make each one a named, focusable region
  let lastHeading = "";
  let n = 0;
  html = html.replace(/<h[23] id="[^"]*">([\s\S]*?)<\/h[23]>|<table>/g, (m, h) => {
    if (h !== undefined) { lastHeading = h.replace(/<[^>]+>/g, ""); return m; }
    n += 1;
    return `<div class="table-wrap" tabindex="0" role="region" aria-label="${esc(lastHeading || "Table")}, table ${n}"><table>`;
  }).replace(/<\/table>/g, "</table></div>");
  html = html.replace(/<th><\/th>/g, '<th><span class="sr">App</span></th>');
  html = html.replace(/<pre>/g, '<pre tabindex="0">');
  return { html, headings };
}

async function buildDoc(file, meta) {
  let md = await readFile(path.join(ROOT, "docs", file), "utf8");
  md = md.replace(/^<!-- nav -->[\s\S]*?<!-- \/nav -->\s*/, ""); // GitHub-only nav line
  md = md.replace(/^# .+\n+/, ""); // the page header carries the title
  if (meta.dropFirstParagraphs) md = md.split("\n\n").slice(meta.dropFirstParagraphs).join("\n\n");
  let { html, headings } = renderMarkdown(md);
  if (meta.toc) {
    // the sidebar replaces an inline list of section links
    html = html.replace(/<ul>\s*(<li><a href="#[^"]+">[^<]+<\/a><\/li>\s*)+<\/ul>/, "");
  }
  const jsonld = [{ "@context": "https://schema.org", "@type": "WebPage", "@id": SITE_URL + slashed(meta.out) + "#page", url: SITE_URL + slashed(meta.out),
    name: meta.seo || meta.title, description: meta.description, inLanguage: "en", dateModified: gitDateOf(`docs/${file}`) || undefined,
    isPartOf: { "@id": `${SITE_URL}/#website` }, about: { "@id": `${SITE_URL}/#app` }, publisher: { "@id": `${SITE_URL}/#org` } }];
  if (meta.crumb) {
    jsonld.push({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: "Docs", item: `${SITE_URL}/docs/` },
      { "@type": "ListItem", position: 3, name: meta.title, item: SITE_URL + slashed(meta.out) },
    ] });
  }
  if (file === "COMPARE.md") {
    const links = VS.map((v) => `<li><a href="/vs/${v.slug}">Yakyard vs ${esc(v.name)}</a></li>`).join("");
    html = html.replace(/(<h2 id="yakyard-vs-slack">)/, `<div class="callout"><p><b>One page per app.</b> Each comparison also has its own page:</p><ul class="vs-list">${links}</ul></div>\n$1`);
    jsonld.push({ "@context": "https://schema.org", "@type": "ItemList", name: "Yakyard compared with other team chat apps",
      itemListElement: VS.map((v, i) => ({ "@type": "ListItem", position: i + 1, name: `Yakyard vs ${v.name}`, url: `${SITE_URL}/vs/${v.slug}/` })) });
  }
  if (file === "FAQ.md") {
    // each H3 is a question, everything up to the next heading is its answer
    const text = (h) => h.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
    const qa = [...html.matchAll(/<h3 id="[^"]*">([\s\S]*?)<\/h3>([\s\S]*?)(?=<h[23] |$)/g)].map(([, q, a]) => ({ q: text(q), a: text(a) }));
    jsonld.push({ "@context": "https://schema.org", "@type": "FAQPage",
      mainEntity: qa.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) });
  }
  const crumbs = meta.crumb ? `<nav class="crumbs" aria-label="Breadcrumb"><a href="/docs">Docs</a><span aria-hidden="true">/</span><span>${esc(meta.title)}</span></nav>` : "";
  const toc = meta.toc && headings.length > 2 ? tocHtml(headings) : "";
  const body = `<header class="phead"><div class="wrap">${crumbs}<h1>${esc(meta.title)}</h1><p class="lede">${esc(meta.lede)}</p></div></header>
<div class="wrap"><div class="doc${toc ? "" : " doc--wide"}"><article class="prose">${html}</article>${toc}</div></div>`;
  return layout({ title: meta.title, seoTitle: meta.seo, description: meta.description, urlPath: meta.out, og: meta.og, body, current: meta.nav, jsonld });
}

// ---------- one page per comparison, cut from docs/COMPARE.md so every fact lives in one place ----------
const VS = [
  { h: "Yakyard vs Slack", slug: "slack", site: "https://slack.com", intro: "Looking for a Slack alternative because of the per-seat bill or the 90-day history window? Yakyard keeps Slack's layout, with channels, threads, DMs, calls and search, so nobody has to relearn anything. It runs on your own Cloudflare account, free for about 50 people, or on your own server with Docker. Here's where each one wins, what a year costs at 10, 25 and 50 people, and how to bring your history over.", name: "Slack", seo: "Yakyard vs Slack: a free Slack alternative, prices compared", description: "Yakyard next to Slack: price per person, the 90-day history limit, what Slack does better, and how to move your history over." },
  { h: "Yakyard vs Microsoft Teams", slug: "microsoft-teams", site: "https://www.microsoft.com/microsoft-teams", intro: "If your team uses Teams only for chat, you may be paying for an office suite you don't open. Yakyard is Slack-style team chat with no per-seat price, on your own Cloudflare account or server. Teams is still the better pick for big meetings and for companies that live in Microsoft 365. Below: prices, free plan limits and which one fits a small team.", name: "Microsoft Teams", seo: "Yakyard vs Microsoft Teams: team chat with no per-seat price", description: "Yakyard next to Microsoft Teams: Essentials and Microsoft 365 prices, free Teams limits, and which one fits a small team." },
  { h: "Yakyard vs Google Chat", slug: "google-chat", site: "https://workspace.google.com/products/chat/", intro: "Google Chat comes with every Workspace plan, which works well if you already pay for Workspace and want chat next to Gmail. If you only want team chat, Yakyard gives you a Slack-style layout with threads, voice notes and Later, and nothing else to buy. People can still sign in with their Google account, limited to your domain. Here's the side by side.", name: "Google Chat", seo: "Yakyard vs Google Chat: Slack-style chat without buying Workspace", description: "Yakyard next to Google Chat: Workspace prices, what Chat does better, and how Yakyard works alongside Google sign-in." },
  { h: "Yakyard vs Discord", slug: "discord", site: "https://discord.com", intro: "Plenty of small companies start on Discord because it's free. It's built for communities, though, and its terms give Discord a license to your content. Yakyard is built for a team, with guests, reminders, scheduled send and a Slack-style layout, and it runs on your own account. Here's when each one makes sense.", name: "Discord", seo: "Yakyard vs Discord for teams: a chat your company runs itself", description: "Yakyard next to Discord for work: who owns the content, what each is built for, and when Discord is the better pick." },
  { h: "Yakyard vs Mattermost", slug: "mattermost", site: "https://mattermost.com", intro: "Mattermost is one of the best-known open source Slack alternatives, and it's strong for large and security-heavy deployments. For a small team, the catch is the server: Team Edition is a Linux binary and a PostgreSQL database you run and patch, and the free Entry edition shows 10,000 channel messages of history. Yakyard needs no server and keeps all your history.", name: "Mattermost", seo: "Mattermost alternative with no server: Yakyard vs Mattermost", description: "Yakyard next to Mattermost: the Entry edition's 10,000-message history, running a server, prices, and who each one suits." },
  { h: "Yakyard vs Rocket.Chat", slug: "rocket-chat", site: "https://www.rocket.chat", intro: "Rocket.Chat is a mature open source chat that government and defense teams run on their own infrastructure. Its free plans need a server and stop at 50 people (Starter) or 100 connected at once (Community), and commercial prices aren't published. Yakyard runs on your Cloudflare account with nothing to host. Here's how they compare.", name: "Rocket.Chat", seo: "Rocket.Chat alternative, nothing to host: Yakyard vs Rocket.Chat", description: "Yakyard next to Rocket.Chat: Starter and Community limits, self-hosting, commercial plans, and when Rocket.Chat wins." },
  { h: "Yakyard vs Zulip", slug: "zulip", site: "https://zulip.com", intro: "Zulip organizes every conversation by topic, which some teams love and others find a big change from Slack. It has native desktop and phone apps and a free self-hosted edition. Yakyard keeps the Slack layout your team already knows, adds voice notes with transcripts, and needs no server. Prices and limits are below.", name: "Zulip", seo: "Zulip alternative with a Slack layout: Yakyard vs Zulip", description: "Yakyard next to Zulip: Cloud prices and free limits, topic threads against a Slack layout, native apps, and running a server." },
  { h: "Yakyard vs Campfire (ONCE)", slug: "campfire", site: "https://once.com/campfire", intro: "Campfire from 37signals is the closest to Yakyard in spirit: free, open source under MIT, and simple. It runs on a server you provide. Yakyard runs on your Cloudflare account with no server, and adds calls, threads, voice notes with transcripts, scheduled send and a Slack import. Here's which to pick.", name: "Campfire", seo: "Campfire alternative with calls and threads: Yakyard vs Campfire", description: "Yakyard next to 37signals' Campfire: both free and open source. What each one has, which needs a server, and who should pick which." },
  { h: "Yakyard vs Ember", slug: "ember", site: "https://github.com/NYLLON-SOFTWARE/ember-cloudflare", intro: "Ember and Yakyard are both open source, Slack-style chats you deploy to your own Cloudflare account. They overlap a lot and differ in what they add. Ember brings AI agents, 50-person huddles and single sign-on. Yakyard brings voice note transcripts, Slack history import, locked conversations and a Docker option. Everything here is checked against Ember's own README.", checked: "3 December 2026", name: "Ember", seo: "Yakyard vs Ember: open source Slack alternatives on Cloudflare", description: "Yakyard next to Ember: both run on your own Cloudflare account. AI agents and huddles against transcripts, Slack import and locking." },
  { h: "Yakyard vs EdgeChat", slug: "edgechat", site: "https://github.com/aozorae/Edgechat", intro: "EdgeChat is open source team chat on Cloudflare Workers, with a two-way Telegram bridge and an Android app. Before you pick it as a Slack replacement, know that it deletes messages after 30 days by default, and its README doesn't describe threads or search. Here's how it compares with Yakyard, taken from its own README.", checked: "3 December 2026", name: "EdgeChat", seo: "Yakyard vs EdgeChat: open source team chat on Cloudflare", description: "Yakyard next to EdgeChat: both on Cloudflare. History kept or deleted after 30 days, search, threads, calls and encryption." },
  { h: "Yakyard vs Chatto", slug: "chatto", site: "https://chatto.run", intro: "Chatto is a newer self-hosted team chat written in Go. It runs as a single binary, with Docker or on Kubernetes, it's free to self-host with every feature, and a hosted EU version is coming. Yakyard takes the other route: it runs on your own Cloudflare account with no server, or on Docker if you prefer. The differences are below.", checked: "3 December 2026", name: "Chatto", seo: "Yakyard vs Chatto: no server or a single binary", description: "Yakyard next to Chatto: a Cloudflare account against your own server, Slack import, transcripts, licenses and project maturity." },
  { h: "Yakyard vs Element (Matrix)", slug: "element", site: "https://element.io", intro: "Element, built on Matrix, encrypts conversations and calls everywhere, and connects organizations through federation. Yakyard uses the same encryption library, vodozemac, but only for the DMs and private channels you choose to lock. If everything must be encrypted, pick Element. If you want simple, free team chat with a few locked conversations, read on.", name: "Element", seo: "Element alternative for small teams: Yakyard vs Element (Matrix)", description: "Yakyard next to Element and Matrix: encryption everywhere against locked conversations, licenses, costs and setup." },
];

async function buildVsPages() {
  const src = (await readFile(path.join(ROOT, "docs/COMPARE.md"), "utf8")).replace(/^<!-- nav -->[\s\S]*?<!-- \/nav -->\s*/, "");
  const sections = Object.fromEntries(src.split(/\n(?=## )/).map((b) => [b.match(/^## (.+)/)?.[1]?.trim(), b.replace(/^## .+\n+/, "").replace(/\n---\n[\s\S]*$/, "").trim()]));
  const glance = (src.match(/## At a glance\n+([\s\S]*?)\n## /) || [])[1] || "";
  const rows = glance.split("\n").filter((l) => l.startsWith("|"));
  const checked = (src.match(/checked on the vendor's own page on \*\*([^*]+)\*\*/) || [])[1] || "";
  const modified = gitDateOf("docs/COMPARE.md");
  const out = [];
  for (const v of VS) {
    const body = sections[v.h];
    if (!body) throw new Error(`COMPARE.md has no section "${v.h}"`);
    const row = rows.find((l) => l.split("|")[1]?.trim().replace(/\*/g, "").startsWith(v.name.split(" ")[0]) || l.includes(`| ${v.name} `));
    // two apps side by side read better as rows: one line per feature
    const cells = (l) => l.split("|").slice(1, -1).map((c) => c.trim());
    const table = row ? [`| | Yakyard | ${v.name} |`, "|---|---|---|", ...cells(rows[0]).slice(1).map((h, i) => `| ${h} | ${cells(rows[2])[i + 1]} | ${cells(row)[i + 1]} |`)].join("\n") : "";
    const md = `${table ? `## At a glance\n\n${table}\n\n"Not compared" means we didn't check that feature for ${v.name}, so we make no claim.\n\n## The detail\n\n` : ""}${body}\n\n## Check the numbers\n\nEvery price and limit above was checked on ${v.name}'s own pages${v.slug === "chatto" ? " and in press coverage" : ""} on ${v.checked || checked}. Each one is linked in [sources](sources.md). Prices change, so check before you decide.`;
    let { html } = renderMarkdown(md);
    html = html.replace('<table>', '<table class="vs-table">');
    const others = VS.filter((o) => o.slug !== v.slug).map((o) => `<li><a href="/vs/${o.slug}">Yakyard vs ${esc(o.name)}</a></li>`).join("");
    const url = `/vs/${v.slug}`;
    const page = `<header class="phead"><div class="wrap"><nav class="crumbs" aria-label="Breadcrumb"><a href="/compare">Compare</a><span aria-hidden="true">/</span><span>${esc(v.name)}</span></nav><h1>Yakyard vs ${esc(v.name)}</h1><p class="lede">${esc(v.description)}</p></div></header>
<div class="wrap"><div class="doc doc--wide"><article class="prose"><p class="vs-intro">${esc(v.intro)}</p>
${html}
<h2 id="try-it">Try it before you decide</h2>
<p>The <a href="https://yakyard-demo.qvinta.workers.dev">live demo</a> opens in one click with no signup, and resets every night. When you're ready, <a href="/docs/setup">set it up on your own Cloudflare account</a> in about 30 minutes, or <a href="/docs/docker">run it on your own server</a>.</p>
<h2 id="more">More comparisons</h2><ul>${others}<li><a href="/compare">All of them on one page</a></li></ul>
</article></div></div>`;
    const jsonld = [
      { "@context": "https://schema.org", "@type": "WebPage", "@id": `${SITE_URL}${slashed(url)}#page`, url: SITE_URL + slashed(url), name: v.seo, description: v.description, inLanguage: "en",
        dateModified: modified || undefined, isPartOf: { "@id": `${SITE_URL}/#website` }, about: [{ "@id": `${SITE_URL}/#app` }, { "@type": "Thing", name: v.name, ...(v.site ? { sameAs: v.site } : {}) }], publisher: { "@id": `${SITE_URL}/#org` } },
      { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: "Compare", item: `${SITE_URL}/compare/` },
        { "@type": "ListItem", position: 3, name: `Yakyard vs ${v.name}`, item: SITE_URL + slashed(url) }] },
    ];
    out.push([url, layout({ title: `Yakyard vs ${v.name}`, seoTitle: v.seo, description: v.description, urlPath: url, og: "compare", body: page, current: "/compare", jsonld }), modified]);
  }
  return out;
}

// ---------- blog ----------
// Articles are Markdown files in site/content/blog. The file name is the URL: my-post.md -> /blog/my-post/.
// Each starts with a small front matter block: title, seo, description, lede, date (YYYY-MM-DD), target.
// Screenshots use the docs paths (screens/x.png or guide/x.png) and become the same WebP sets as the docs.
const BLOG_DIR = path.join(HERE, "content/blog");
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const longDate = (d) => { const [y, m, day] = d.split("-").map(Number); return `${day} ${MONTHS[m - 1]} ${y}`; };
const rssDate = (d) => new Date(`${d}T12:00:00Z`).toUTCString();

function frontMatter(src, file) {
  const m = src.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) throw new Error(`${file}: missing front matter`);
  const meta = {};
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (kv) meta[kv[1]] = kv[2].replace(/^"(.*)"$/, "$1");
  }
  for (const k of ["title", "description", "lede", "date"]) if (!meta[k]) throw new Error(`${file}: front matter needs ${k}`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(meta.date)) throw new Error(`${file}: date must be YYYY-MM-DD`);
  return { meta, body: src.slice(m[0].length) };
}

async function loadPosts() {
  let files = [];
  try { files = (await readdir(BLOG_DIR)).filter((f) => f.endsWith(".md")); } catch { return []; }
  const posts = [];
  for (const f of files) {
    const { meta, body } = frontMatter(await readFile(path.join(BLOG_DIR, f), "utf8"), f);
    const slug = f.replace(/\.md$/, "");
    const words = body.replace(/```[\s\S]*?```/g, "").split(/\s+/).filter(Boolean).length;
    posts.push({ ...meta, slug, url: `/blog/${slug}`, body, words, minutes: Math.max(1, Math.round(words / 230)), src: `site/content/blog/${f}` });
  }
  return posts.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.slug.localeCompare(b.slug)));
}

function blogPostPage(post, modified) {
  // keep "90-day" and friends on one line in the big display headings
  const keep = (h) => h.replace(/(\d+-[a-z]+)/g, '<span class="nowrap">$1</span>');
  const md = renderMarkdown(post.body);
  const html = md.html.replace(/(<h2 id="[^"]*">)([\s\S]*?)(<\/h2>)/g, (m, o, t, c) => o + keep(t) + c);
  const { headings } = md;
  const url = SITE_URL + slashed(post.url);
  const jsonld = [
    { "@context": "https://schema.org", "@type": "Article", headline: post.title, description: post.description,
      datePublished: post.date, dateModified: modified || post.date, inLanguage: "en",
      mainEntityOfPage: { "@type": "WebPage", "@id": url }, url, image: [`${SITE_URL}/og/home.jpg`],
      author: { "@type": "Organization", name: "Yakyard", url: `${SITE_URL}/` },
      publisher: { "@type": "Organization", name: "QVINTA Ltd", logo: { "@type": "ImageObject", url: `${SITE_URL}/brand/app-icon-512.png` } } },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE_URL}/blog/` },
      { "@type": "ListItem", position: 3, name: post.title, item: url },
    ] },
  ];
  const toc = headings.length > 2 ? tocHtml(headings) : "";
  const body = `<header class="phead phead--post"><div class="wrap"><nav class="crumbs" aria-label="Breadcrumb"><a href="/blog">Blog</a><span aria-hidden="true">/</span><span>Article</span></nav><h1>${keep(esc(post.title))}</h1><p class="lede">${esc(post.lede)}</p><p class="post-meta"><time datetime="${post.date}">${longDate(post.date)}</time><span aria-hidden="true">·</span><span>${post.minutes} minute read</span></p></div></header>
<div class="wrap"><div class="doc post${toc ? "" : " doc--wide"}"><article class="prose">${html}</article>${toc}</div></div>`;
  return layout({ title: post.title, seoTitle: post.seo || post.title, description: post.description, urlPath: post.url, og: "home", body, current: "", jsonld, ogType: "article" });
}

function blogIndexPage(posts) {
  const list = posts.map((p) => `<li><a class="post-card" href="${p.url}"><p class="post-meta"><time datetime="${p.date}">${longDate(p.date)}</time><span aria-hidden="true">·</span><span>${p.minutes} minute read</span></p><h2>${esc(p.title)}</h2><p>${esc(p.description)}</p><span class="post-card__go">Read the article</span></a></li>`).join("");
  const body = `<header class="phead"><div class="wrap"><h1>Blog</h1><p class="lede">Practical notes on team chat you run yourself: leaving Slack, hosting it, and keeping your history.</p><p class="post-feed"><a href="/blog/feed.xml">RSS feed</a></p></div></header>
<div class="wrap"><ol class="posts">${list || "<li><p>Quiet in here. The first article is on its way.</p></li>"}</ol></div>`;
  const jsonld = { "@context": "https://schema.org", "@type": "Blog", name: "Yakyard blog", url: `${SITE_URL}/blog/`,
    blogPost: posts.map((p) => ({ "@type": "BlogPosting", headline: p.title, url: SITE_URL + slashed(p.url), datePublished: p.date })) };
  return layout({ title: "Blog", seoTitle: "Yakyard blog: running your own team chat", description: "Practical articles on team chat you run yourself: leaving Slack, keeping your message history, and hosting on Cloudflare or your own server.", urlPath: "/blog", og: "home", body, current: "", jsonld });
}

function blogFeed(posts) {
  const x = (s) => esc(s).replace(/'/g, "&apos;");
  const items = posts.map((p) => `  <item>
    <title>${x(p.title)}</title>
    <link>${SITE_URL}${slashed(p.url)}</link>
    <guid isPermaLink="true">${SITE_URL}${slashed(p.url)}</guid>
    <pubDate>${rssDate(p.date)}</pubDate>
    <description>${x(p.description)}</description>
  </item>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>Yakyard blog</title>
  <link>${SITE_URL}/blog/</link>
  <atom:link href="${SITE_URL}/blog/feed.xml" rel="self" type="application/rss+xml"/>
  <description>Practical notes on team chat you run yourself.</description>
  <language>en</language>${posts[0] ? `\n  <lastBuildDate>${rssDate(posts[0].date)}</lastBuildDate>` : ""}
${items}
</channel>
</rss>
`;
}

// ---------- write ----------
async function write(urlPath, html) {
  const file = urlPath === "/" ? "index.html" : urlPath === "/404" ? "404.html" : `${urlPath.replace(/^\//, "")}/index.html`;
  const out = path.join(DIST, file);
  // internal page links get the trailing slash too, so no click or crawl hits a 308
  html = html.replace(/href="(\/(?!\/)[^"]*)"/g, (m, h) => `href="${slashed(h)}"`);
  await mkdir(path.dirname(out), { recursive: true });
  await writeFile(out, html);
}

async function main() {
  await rm(DIST, { recursive: true, force: true });
  await mkdir(DIST, { recursive: true });

  // hashed css and js, so they can be cached for a long time
  for (const [name, setter] of [["site.css", (h) => (CSS_HREF = h)], ["site.js", (h) => (JS_HREF = h)], ["motion.js", (h) => (MOTION_HREF = h)]]) {
    const src = await readFile(path.join(HERE, "src", name));
    const hash = createHash("sha256").update(src).digest("hex").slice(0, 10);
    const outName = name.replace(".", `.${hash}.`);
    await mkdir(path.join(DIST, "assets"), { recursive: true });
    await writeFile(path.join(DIST, "assets", outName), src);
    setter(`/assets/${outName}`);
  }

  await copyDir(path.join(ROOT, "public/fonts"), path.join(DIST, "fonts"), (f) => f.endsWith(".woff2"));
  await copyDir(path.join(ROOT, "docs/brand"), path.join(DIST, "brand"), (f) => f.endsWith(".svg") || f.endsWith(".png"));
  for (const f of ["app-icon-180.png", "app-icon-192.png", "app-icon-512.png", "app-maskable-512.png"]) {
    await copyFile(path.join(ROOT, "public/brand", f), path.join(DIST, "brand", f));
  }
  await copyFile(path.join(ROOT, "public/favicon.ico"), path.join(DIST, "favicon.ico"));
  await copyFile(path.join(ROOT, "docs/brand/yakyard-app-icon.svg"), path.join(DIST, "icon.svg"));
  await copyFile(path.join(ROOT, "docs/wordmark.png"), path.join(DIST, "brand/yakyard-wordmark.png"));
  await copyDir(path.join(HERE, "static"), DIST);
  await copyDir(path.join(ROOT, "docs/screens"), path.join(DIST, "press/screens"), (f) => f.endsWith(".png"));

  await writeFile(path.join(DIST, "site.webmanifest"), JSON.stringify({
    name: "Yakyard", short_name: "Yakyard", start_url: "/", display: "browser", background_color: "#fff8e6", theme_color: "#2b1bd6",
    icons: [{ src: "/brand/app-icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/brand/app-icon-512.png", sizes: "512x512", type: "image/png" }],
  }, null, 2));

  const ctx = { layout, shot, esc, icon, DEPLOY_URL, REPO, SITE_URL, VERSION };
  const pages = [["/", homePage(ctx)], ["/docs", docsHubPage(ctx)], ["/press", pressPage(ctx)], ["/404", notFoundPage(ctx)], ...releasePages(ctx)];
  for (const [file, meta] of Object.entries(DOCS)) pages.push([meta.out, await buildDoc(file, meta)]);
  const vsDates = {};
  for (const [u, html, d] of await buildVsPages()) { pages.push([u, html]); vsDates[u] = d; }
  const posts = await loadPosts();
  const postDate = {};
  for (const p of posts) {
    let mod = null;
    try { mod = execFileSync("git", ["log", "-1", "--format=%cs", "--", p.src], { cwd: ROOT }).toString().trim() || null; } catch {}
    postDate[p.url] = mod && mod > p.date ? mod : p.date;
    pages.push([p.url, blogPostPage(p, postDate[p.url])]);
  }
  pages.push(["/blog", blogIndexPage(posts)]);
  postDate["/blog"] = posts[0]?.date;
  for (const [p, html] of pages) {
    if (/[—–]/.test(html.replace(/<pre[\s\S]*?<\/pre>/g, ""))) console.warn(`  note: ${p} contains an em or en dash`);
    await write(p, html);
  }

  const urls = pages.map(([p]) => p).filter((p) => p !== "/404");
  const today = new Date().toISOString().slice(0, 10);
  // lastmod moves only when the page's own source moves
  const gitDate = (f) => { try { return execFileSync("git", ["log", "-1", "--format=%cs", "--", f], { cwd: ROOT }).toString().trim() || null; } catch { return null; } };
  const handBuilt = gitDate("site/src/pages.mjs");
  const lastmod = { ...vsDates, ...Object.fromEntries(Object.entries(DOCS).map(([f, d]) => [d.out, gitDate(`docs/${f}`)])), ...postDate };
  await writeFile(path.join(DIST, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${SITE_URL}${slashed(u)}</loc><lastmod>${lastmod[u] ?? handBuilt ?? today}</lastmod></url>`).join("\n")}
</urlset>
`);
  // plain facts for AI answer engines (llmstxt.org), same wording as the FAQ
  await writeFile(path.join(DIST, "llms.txt"), `# Yakyard

> Yakyard is free, open source team chat you run on your own Cloudflare account or on your own Linux server with Docker. It's a Slack alternative for small teams, with channels, threads, DMs, calls, voice notes with transcripts, and optional end-to-end encrypted conversations. On Cloudflare it fits the free plan for a team of up to about 50 people, so for most small teams the bill is $0.

Key facts:
- Built for Cloudflare: Workers, Durable Objects, D1, R2 and Workers AI. It also runs on your own server with Docker, in workerd (the open-source Workers runtime) with Caddy for HTTPS. There, voice note transcripts need a Cloudflare API token, Cloudflare's free plan limits don't apply, and it's one server with no automatic scaling.
- License: Apache License 2.0, an OSI-approved open source license. Anyone can use it, change it, host it for others or sell it, free, as long as they keep the copyright, license and NOTICE files. Versions 1.0.0 and 2.0.0 were released under PolyForm Shield 1.0.0.
- Made and maintained by QVINTA Ltd (Hong Kong). It started as the internal chat of a team that left Slack, and that team still uses it every day.
- Installs from the browser as an app on iPhone, Android, Mac and Windows. There's no App Store or Play Store app.
- Slack history: each person copies their own Slack DMs, group messages and private channels, with files. Public channel history stays in Slack.
- No SOC 2, ISO 27001 or HIPAA certification. An earlier version of the encryption library underneath (vodozemac) was audited by Least Authority in 2022. Yakyard's own code around it hasn't had an outside audit yet.
- No paid support. Help comes from the docs and GitHub issues.
- Live demo: https://yakyard-demo.qvinta.workers.dev (one click, no signup, resets every night). An 84-second tour video with voiceover: ${SITE_URL}/media/yakyard-demo.mp4
- Current version: ${VERSION}.

## Docs
- [Set up Yakyard](${SITE_URL}/docs/setup/): from a new Cloudflare account to your team signing in, in about 30 minutes, no coding
- [Using Yakyard](${SITE_URL}/docs/guide/): channels, threads, voice notes, calls, search and notifications
- [Technical notes](${SITE_URL}/docs/technical/): free plan math, settings, updates and backups
- [Run it on your own server](${SITE_URL}/docs/docker/): Docker and Caddy, backups, updates and what's different from Cloudflare
- [Locked conversations](${SITE_URL}/docs/locked/): how the end-to-end encryption works, and its limits

## Decide
- [Compare](${SITE_URL}/compare/): Yakyard next to Slack, Teams, Google Chat, Discord, Mattermost, Rocket.Chat, Zulip, Campfire, Element, Ember, EdgeChat and Chatto
- [Open source Slack alternative](${SITE_URL}/open-source-slack-alternative/): what Yakyard is, what it costs and where the catch is
- [Self-hosted Slack alternative](${SITE_URL}/self-hosted-slack-alternative/): Cloudflare or Docker, side by side
${VS.map((v) => `- [Yakyard vs ${v.name}](${SITE_URL}/vs/${v.slug}/): ${v.description}`).join("\n")}
- [Pros and cons](${SITE_URL}/pros-and-cons/)
- [FAQ](${SITE_URL}/faq/)
- [Sources](${SITE_URL}/sources/): every price and limit, with the page it came from
- [Release notes](${SITE_URL}/releases/${VERSION}/)
- [Everything in one file](${SITE_URL}/llms-full.txt): all the docs and articles as plain Markdown

## Blog
- [All articles](${SITE_URL}/blog/) ([RSS](${SITE_URL}/blog/feed.xml))
${posts.map((p) => `- [${p.title}](${SITE_URL}${slashed(p.url)}): ${p.description}`).join("\n")}

## Code
- [GitHub repository](${REPO})
`);
  await mkdir(path.join(DIST, "blog"), { recursive: true });
  await writeFile(path.join(DIST, "blog/feed.xml"), blogFeed(posts));
  // full text for AI tools that read a whole site in one go (llmstxt.org convention)
  const strip = (md) => md.replace(/^---\n[\s\S]*?\n---\n/, "").replace(/<!--[\s\S]*?-->/g, "")
    .replace(/^<p>.*README\.md.*<\/p>\s*$/gm, "").replace(/<img [^>]*>/g, "")
    .replace(/\]\(([A-Za-z0-9-]+\.md)(#[^)]*)?\)/g, (m, f, h) => MD_TO_URL[f] ? `](${SITE_URL}${slashed(MD_TO_URL[f])}${h || ""})` : m)
    .replace(/\]\((?!https?:|#|mailto:)([^)]+)\)/g, (m, rel) => `](${REPO}/blob/main/${path.posix.normalize("docs/" + rel.replace(/^\.\//, ""))})`)
    .replace(/\n{3,}/g, "\n\n").trim();
  const full = [`# Yakyard: all docs and articles\n\nSource: ${SITE_URL}/ . Code: ${REPO} . Version ${VERSION}. Each section starts with the page it comes from.`];
  for (const [f, d] of Object.entries(DOCS)) {
    try { full.push(`\n\n---\n\nPage: ${SITE_URL}${slashed(d.out)}\n\n${strip(await readFile(path.join(ROOT, "docs", f), "utf8"))}`); } catch {}
  }
  for (const p of posts) full.push(`\n\n---\n\nPage: ${SITE_URL}${slashed(p.url)} (published ${p.date})\n\n# ${p.title}\n\n${strip(p.body)}`);
  await writeFile(path.join(DIST, "llms-full.txt"), full.join("") + "\n");
  // search and AI answer crawlers are welcome; the Content-Signal line says how the content may be used (contentsignals.org)
  const bots = ["Googlebot", "Bingbot", "DuckDuckBot", "Applebot", "OAI-SearchBot", "ChatGPT-User", "GPTBot", "ClaudeBot", "Claude-User", "Claude-SearchBot", "PerplexityBot", "Perplexity-User", "Google-Extended", "Applebot-Extended", "meta-externalagent", "MistralAI-User", "CCBot"];
  await writeFile(path.join(DIST, "robots.txt"), `# Yakyard is open source. Search engines and AI assistants are welcome to read and quote this site.
# Plain facts: ${SITE_URL}/llms.txt . Full docs: ${SITE_URL}/llms-full.txt

User-agent: *
Content-Signal: search=yes, ai-input=yes, ai-train=yes
Allow: /

${bots.map((b) => `User-agent: ${b}`).join("\n")}
Content-Signal: search=yes, ai-input=yes, ai-train=yes
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
`);
  // IndexNow: tells Bing (which feeds ChatGPT search and Copilot), Yandex and others about new pages. The deploy workflow pings it.
  await writeFile(path.join(DIST, `${INDEXNOW_KEY}.txt`), INDEXNOW_KEY);
  await writeFile(path.join(DIST, "indexnow-urls.txt"), urls.map((u) => SITE_URL + slashed(u)).join("\n") + "\n");
  await writeFile(path.join(DIST, "_headers"), `/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n/fonts/*\n  Cache-Control: public, max-age=31536000, immutable\n/img/*\n  Cache-Control: public, max-age=604800\n/vendor/*\n  Cache-Control: public, max-age=31536000, immutable\n/audio/*\n  Cache-Control: public, max-age=604800\n/media/*\n  Cache-Control: public, max-age=604800\n/og/*\n  Cache-Control: public, max-age=86400\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  Permissions-Policy: interest-cohort=()\n`);
  console.log(`Built ${pages.length} pages into site/dist for ${SITE_URL}`);
}

await main();
