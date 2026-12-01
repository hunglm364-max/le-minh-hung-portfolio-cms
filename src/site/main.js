import { DEFAULT_CONTENT } from "../../shared/model.js";
import { toPublicDocument } from "../../shared/document.js";
import { fontsHref } from "../../shared/theme.js";

const $ = (id) => document.getElementById(id);
const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const safeHref = (value = "") => /^(https?:\/\/|mailto:|tel:|#|\/)/i.test(String(value)) && !String(value).startsWith("//") ? value : "#";
const inline = (value = "") => escapeHtml(value).replace(/\*(.*?)\*/g, "<em>$1</em>").replace(/\n/g, "<br>");
const bodyHtml = (value = "") => {
  const text = String(value).trim();
  if (!text) return "";
  return text.split(/\n\s*\n/).map((chunk) => {
    const lines = chunk.split("\n");
    if (lines.every((line) => /^\s*[-*]\s+/.test(line))) {
      return `<ul>${lines.map((line) => `<li>${inline(line.replace(/^\s*[-*]\s+/, ""))}</li>`).join("")}</ul>`;
    }
    return `<p>${inline(chunk)}</p>`;
  }).join("");
};
const typeLabels = { academic: "Academic project", graduation: "Graduation project", research: "Academic research", proposal: "Campaign proposal", professional: "Professional work", personal: "Personal project" };
const coverColors = { sand: "#e8d9c8", mist: "#dce2e4", sage: "#d9dfd0", rose: "#e7dedb", stone: "#e3dfd6" };
const sectionMap = new Map(["about", "approach", "work", "experience", "capabilities", "contact"].map((key) => [key, $(key === "work" ? "work" : key)]));

async function getPublishedContent() {
  if (new URLSearchParams(location.search).get("preview") === "1") {
    try {
      const local = localStorage.getItem("mhPortfolioCmsPreview");
      if (local) {
        $("previewRibbon").hidden = false;
        return JSON.parse(local);
      }
    } catch (error) { console.warn("Draft preview could not be loaded.", error); }
  }
  try {
    const response = await fetch("/api/content", { headers: { accept: "application/json" }, cache: "no-store" });
    if (!response.ok) throw new Error(`Content API returned ${response.status}`);
    const payload = await response.json();
    if (payload?.content) return payload.content;
  } catch (error) {
    console.warn("Using the bundled starter portfolio because published content could not be loaded.", error);
  }
  return toPublicDocument(DEFAULT_CONTENT);
}

function setRich(id, value) { const node = $(id); if (node) node.innerHTML = inline(value || ""); }
function setText(id, value) { const node = $(id); if (node) node.textContent = value || ""; }
function setMetaDescription(value) {
  let meta = document.querySelector('meta[name="description"]');
  if (!meta) { meta = document.createElement("meta"); meta.name = "description"; document.head.append(meta); }
  meta.content = value || "Le Minh Hung's planning portfolio.";
}
function sectionByKey(data, key) { return (data.sections || []).find((item) => item.key === key) || {}; }
function applyTheme(theme = {}) {
  const root = document.documentElement;
  const fontLink = $("themeFonts");
  if (fontLink) fontLink.href = fontsHref(theme);
  if (theme.accent) root.style.setProperty("--accent", theme.accent);
  if (theme.paper) root.style.setProperty("--paper", theme.paper);
  if (theme.ink) root.style.setProperty("--ink", theme.ink);
  if (theme.surface) root.style.setProperty("--surface", theme.surface);
  if (theme.headingFont) root.style.setProperty("--serif", `\"${theme.headingFont}\", Georgia, serif`);
  if (theme.bodyFont) root.style.setProperty("--sans", `\"${theme.bodyFont}\", Arial, sans-serif`);
}
function renderNav(data) {
  const nav = $("mainNav");
  const active = (data.sections || []).filter((section) => section.enabled !== false && section.showInNav !== false);
  nav.innerHTML = active.map((section) => `<a href="/#${escapeHtml(section.key)}">${escapeHtml(section.navLabel || section.key)}</a>`).join("");
}
function applySectionLayout(data) {
  const main = document.querySelector("main");
  const nodes = new Map(Array.from(main.querySelectorAll("[data-section]")).map((node) => [node.dataset.section, node]));
  const list = (data.sections || []).filter((section) => section.enabled !== false);
  list.forEach((section) => {
    const node = nodes.get(section.key);
    if (!node) return;
    node.hidden = false;
    main.appendChild(node);
    const prefix = ({ about: "01", approach: "02", work: "03", experience: "04", capabilities: "05", contact: "06" })[section.key] || "";
    setText(`${section.key}Index`, `${prefix} / ${(section.navLabel || section.key).toUpperCase()}`);
    setText(`${section.key}Kicker`, (section.kicker || "").toUpperCase());
    if (section.heading) setRich(`${section.key}Title`, section.heading);
    if (section.intro) setText(`${section.key}Intro`, section.intro);
    if (section.eyebrow) setText(`${section.key}Eyebrow`, section.eyebrow.toUpperCase());
    if (section.key === "work" && section.note !== undefined) setText("workNote", section.note);
  });
  for (const [key, node] of nodes) if (!list.some((section) => section.key === key)) node.hidden = true;
}
function renderHero(data) {
  const hero = data.hero || {};
  const settings = data.settings || {};
  setText("navName", (settings.name || "Le Minh Hung").toUpperCase());
  setText("footerName", (settings.name || "Le Minh Hung").toUpperCase());
  setText("wordmarkMark", settings.monogram || "H.");
  setText("footerMark", settings.monogram || "H.");
  setText("heroRole", hero.role || "STRATEGIC & COMMUNICATION PLANNING");
  setRich("heroHeadline", hero.headline || "Turning consumer understanding into *clear communication direction.*");
  setText("heroIntro", hero.intro || "");
  setText("availabilityText", settings.availability || "");
  setText("heroLocation", (settings.location || "").toUpperCase());
  setText("heroTagline", hero.footerTagline || "RESEARCH · INSIGHT · STRATEGY · EXECUTION");
  setText("contactLocation", (settings.location || "").toUpperCase());
  setText("contactAvailability", settings.availability || "");
  setText("footerNote", (settings.footerNote || "").toUpperCase());
  const actions = [hero.primaryCta, hero.secondaryCta, hero.contactCta].filter((item) => item?.label && item?.href).slice(0, 3);
  $("heroActions").innerHTML = actions.map((item, index) => `<a class="${index === 0 ? "button button-dark" : "text-link"}" href="${escapeHtml(safeHref(item.href))}" ${/^https:\/\//i.test(item.href) ? 'target="_blank" rel="noopener"' : ""}>${escapeHtml(item.label)} <span>↗</span></a>`).join("");
  if (hero.image) {
    const art = $("heroArt");
    art.style.backgroundImage = `linear-gradient(#17171420,#17171420), url("${String(hero.image).replace(/["\\]/g, "")}")`;
    art.style.backgroundSize = "cover";
    art.style.backgroundPosition = "center";
    art.classList.add("has-image");
    art.setAttribute("aria-label", hero.imageAlt || "Portfolio cover image");
  }
  document.title = settings.siteTitle || `${settings.name || "Le Minh Hung"} — Planning Portfolio`;
  setMetaDescription(settings.metaDescription);
  setText("currentYear", String(new Date().getFullYear()));
}
function renderAbout(data) {
  const about = data.about || {};
  const settings = data.settings || {};
  setRich("aboutTitle", sectionByKey(data, "about").heading || "Curious about people. Focused on the *why* behind the work.");
  $("aboutBody").innerHTML = bodyHtml(about.body || "");
  setText("aboutName", (settings.name || "Le Minh Hung").toUpperCase());
  const monogram = escapeHtml(settings.monogram || "H");
  const monogramNode = $("aboutMonogram");
  if (about.image) {
    monogramNode.classList.add("has-profile-image");
    const profileAlt = escapeHtml(about.imageAlt || `${settings.name || "Le Minh Hung"} profile image`);
    monogramNode.innerHTML = `<img class="about-profile-image" src="${escapeHtml(about.image)}" alt="${profileAlt}">`;
  } else {
    monogramNode.classList.remove("has-profile-image");
    monogramNode.innerHTML = `${monogram.replace(/\.$/, "")}<span>.</span>`;
  }
  const facts = about.facts || [];
  $("aboutFacts").innerHTML = facts.slice(0, 3).map((fact) => `${escapeHtml(fact.label)}<br>${escapeHtml(fact.value)}`).join("<br><br>");
}
function renderApproach(data) {
  const section = sectionByKey(data, "approach");
  setRich("approachTitle", section.heading || "Good planning starts\nwith *better questions.*");
  setText("approachIntro", section.intro || "");
  $("approachList").innerHTML = (data.approach || []).map((item, index) => `
    <article class="approach-item"><span class="approach-number">${String(index + 1).padStart(2, "0")}</span><div><h3>${escapeHtml(item.title || "")}</h3><p class="approach-prompt">${escapeHtml(item.prompt || "")}</p></div><p>${escapeHtml(item.description || "")}</p></article>
  `).join("");
}
function renderProjects(data) {
  const section = sectionByKey(data, "work");
  setRich("workTitle", section.heading || "Ideas with a\n*reason behind them.*");
  setText("workIntro", section.intro || "");
  setText("workNote", section.note || "");
  const projects = (data.projects || []).filter((project) => project.listed !== false);
  $("projectGrid").innerHTML = projects.map((project, index) => {
    const tone = project.coverTone || "sand";
    const image = project.coverImage ? `<img class="project-cover-image" src="${escapeHtml(project.coverImage)}" alt="${escapeHtml(project.coverAlt || project.title)}" loading="lazy">` : "";
    return `<a class="project-card" href="/work/${encodeURIComponent(project.slug)}" aria-label="View ${escapeHtml(project.title)}">
      <div class="project-visual ${escapeHtml(tone)}" style="background-color:${coverColors[tone] || coverColors.sand}">${image}<span class="cover-index">CASE / ${String(index + 1).padStart(2, "0")}</span><span class="cover-type">${escapeHtml(project.category || "PROJECT")}</span><span class="cover-title">${escapeHtml(project.coverTitle || project.brand || project.title)}</span><span class="cover-orb"></span><span class="cover-stripe"></span></div>
      <div class="project-meta"><span>${escapeHtml(typeLabels[project.projectType] || project.category || "PROJECT")}</span><span>${escapeHtml(project.year || "")}</span></div>
      <h3>${escapeHtml(project.title)}</h3><p>${escapeHtml(project.summary || "")}</p>
      <div class="tag-row">${(project.tags || []).slice(0, 4).map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join("")}</div>
    </a>`;
  }).join("");
}
function renderExperience(data) {
  const section = sectionByKey(data, "experience");
  setRich("experienceTitle", section.heading || "Where ideas meet\n*real-world details.*");
  setText("experienceIntro", section.intro || "");
  $("experienceList").innerHTML = (data.experience || []).map((item) => `
    <article class="experience-item"><div class="experience-period">${escapeHtml(item.period || "")}</div><div><h3>${escapeHtml(item.role || "")}</h3><p class="experience-org">${escapeHtml([item.organisation, item.location].filter(Boolean).join(" · "))}</p><p class="experience-desc">${escapeHtml(item.description || "")}</p><span class="experience-kind">${escapeHtml(item.employmentType || item.category || "Experience")}</span></div></article>
  `).join("");
}
function renderSkills(data) {
  const section = sectionByKey(data, "capabilities");
  setRich("capabilitiesTitle", section.heading || "Skills shaped by\n*study and practice.*");
  setText("capabilitiesIntro", section.intro || "");
  $("capabilityGrid").innerHTML = (data.skills || []).map((group, index) => `
    <div class="capability-column"><span class="cap-index">${String(index + 1).padStart(2, "0")} / CAPABILITY</span><h3>${escapeHtml(group.title || "")}</h3>${group.description ? `<p class="capability-description">${escapeHtml(group.description)}</p>` : ""}<ul>${(group.items || []).map((item) => `<li>${escapeHtml(item.name || "")}${item.description ? `<small>${escapeHtml(item.description)}</small>` : ""}</li>`).join("")}</ul></div>
  `).join("");
}
function renderContact(data) {
  const settings = data.settings || {};
  const section = sectionByKey(data, "contact");
  setRich("contactTitle", section.heading || "Let’s make\nthe *why* matter.");
  setText("contactEmail", settings.email || "");
  $("contactEmail").href = settings.email ? `mailto:${settings.email}` : "#";
  $("contactEmail").innerHTML = `${escapeHtml(settings.email || "Email me")} <span>↗</span>`;
  const links = [];
  if (settings.linkedin) links.push(`<a href="${escapeHtml(safeHref(settings.linkedin))}" target="_blank" rel="noopener">LINKEDIN ↗</a>`);
  if (settings.resumeUrl) links.push(`<a href="${escapeHtml(safeHref(settings.resumeUrl))}" target="_blank" rel="noopener">${escapeHtml(settings.resumeLabel || "RESUME")} ↗</a>`);
  for (const link of settings.extraLinks || []) if (link.label && link.url) links.push(`<a href="${escapeHtml(safeHref(link.url))}" target="_blank" rel="noopener">${escapeHtml(link.label.toUpperCase())} ↗</a>`);
  $("contactLinks").innerHTML = links.join("");
}
function renderCaseStudy(data, slug) {
  const project = (data.projects || []).find((item) => item.slug === slug);
  if (!project) {
    document.querySelector("main").innerHTML = `<section class="section-shell section-pad case-not-found"><p class="eyebrow">PROJECT NOT FOUND</p><h1>That case study is not available.</h1><a class="button button-dark" href="/#work">Back to selected work ↗</a></section>`;
    return;
  }
  const disclosure = project.disclosure || "";
  const cover = project.coverImage
    ? `<div class="case-cover"><img src="${escapeHtml(project.coverImage)}" alt="${escapeHtml(project.coverAlt || project.title)}"></div>`
    : `<div class="case-cover case-cover-tone ${escapeHtml(project.coverTone || "sand")}" style="background:${coverColors[project.coverTone] || coverColors.sand}"><span>${escapeHtml(project.coverTitle || project.brand || project.title)}</span></div>`;
  const sections = (project.sections || []).map((item) => `
    <section class="case-section"><div class="case-section-label">${escapeHtml((item.heading || item.kind || "Project detail").toUpperCase())}</div><div class="case-section-body">${bodyHtml(item.body || "")}${(item.images || []).map((image) => `<figure><img src="${escapeHtml(image.url)}" alt="${escapeHtml(image.alt || "")}" loading="lazy">${image.caption ? `<figcaption>${escapeHtml(image.caption)}</figcaption>` : ""}</figure>`).join("")}</div></section>
  `).join("");
  document.querySelector("main").innerHTML = `
    <article class="case-page section-shell">
      <a class="case-back" href="/#work">← Back to selected work</a>
      <p class="eyebrow case-kicker">${escapeHtml(typeLabels[project.projectType] || project.category || "PROJECT")} · ${escapeHtml(project.year || "")}</p>
      <h1>${escapeHtml(project.title)}</h1>
      <p class="case-summary">${escapeHtml(project.summary || "")}</p>
      <div class="case-meta-grid"><div><span>BRAND / CONTEXT</span><strong>${escapeHtml(project.brand || "")}</strong></div><div><span>MY ROLE</span><strong>${escapeHtml(project.role || "Not specified")}</strong></div><div><span>CATEGORY</span><strong>${escapeHtml(project.category || "")}</strong></div></div>
      ${disclosure ? `<p class="case-disclosure">${escapeHtml(disclosure)}</p>` : ""}
      ${cover}
      ${sections}
      <div class="case-tags">${(project.tags || []).map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join("")}</div>
      ${(project.links || []).filter((link) => link.label && link.url).map((link) => `<a class="case-resource" href="${escapeHtml(safeHref(link.url))}" target="_blank" rel="noopener">${escapeHtml(link.label)} ↗</a>`).join("")}
      <a class="case-back case-back-bottom" href="/#work">← Back to selected work</a>
    </article>`;
  document.title = `${project.title} — Le Minh Hung`;
}

function redirectIdentityCallbacksToAdmin() {
  const hash = location.hash || "";
  const query = new URLSearchParams(hash.replace(/^#/, ""));
  const hasIdentityToken = ["invite_token", "confirmation_token", "recovery_token", "email_change_token", "access_token", "refresh_token"].some((key) => query.has(key));
  if (hasIdentityToken && !location.pathname.startsWith("/admin")) {
    location.replace(`/admin/${hash}`);
    return true;
  }
  return false;
}

async function init() {
  if (redirectIdentityCallbacksToAdmin()) return;
  const data = await getPublishedContent();
  applyTheme(data.theme);
  renderNav(data);
  renderHero(data);
  renderAbout(data);
  renderApproach(data);
  renderProjects(data);
  renderExperience(data);
  renderSkills(data);
  renderContact(data);
  applySectionLayout(data);
  const match = location.pathname.match(/^\/work\/([^/]+)\/?$/);
  if (match) renderCaseStudy(data, decodeURIComponent(match[1]));
  $("siteLoading")?.remove();
}

init().catch((error) => {
  console.error(error);
  $("siteLoading")?.remove();
});
