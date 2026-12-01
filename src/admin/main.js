import { toPublicDocument } from "../../shared/document.js";
import { acceptInvite, getUser, handleAuthCallback, login, logout } from "@netlify/identity";

const app = document.getElementById("adminApp");
const toastRegion = document.getElementById("toastRegion");
const state = { user: null, content: null, meta: null, tab: "overview", selectedProjectId: null, inviteToken: null, media: [], publications: [] };
const esc = (v = "") => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clone = (v) => JSON.parse(JSON.stringify(v));
const slugify = (v = "") => String(v).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
const navItems = [
  ["overview", "Overview", "◫"], ["homepage", "Homepage", "⌂"], ["about", "About", "◎"], ["projects", "Projects", "▦"],
  ["experience", "Experience", "↗"], ["approach", "Planning approach", "⌁"], ["skills", "Capabilities", "◇"],
  ["sections", "Page elements", "☷"], ["settings", "Settings & theme", "⚙"], ["media", "Media library", "▧"], ["publish", "Publish & backup", "↑"],
];
const sectionNames = { about: "About", approach: "Planning approach", work: "Selected work", experience: "Experience", capabilities: "Capabilities", contact: "Contact" };
const typeOptions = ["academic", "graduation", "research", "proposal", "professional", "personal"];
const kindOptions = ["overview", "background", "objectives", "research", "audience", "insight", "strategy", "big_idea", "key_message", "execution", "assets", "role", "outcomes", "learnings", "custom"];

function toast(message, type = "success") {
  const node = document.createElement("div");
  node.className = `toast ${type === "error" ? "error" : ""}`;
  node.textContent = message;
  toastRegion.append(node);
  window.setTimeout(() => node.remove(), 4200);
}

async function api(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const headers = new Headers(options.headers || {});
  if (method !== "GET" && method !== "HEAD") headers.set("x-cms-request", "1");
  let body = options.body;
  if (body !== undefined && !(body instanceof FormData)) {
    headers.set("content-type", "application/json");
    body = JSON.stringify(body);
  }
  const response = await fetch(`/api/admin/${path.replace(/^\//, "")}`, { ...options, method, headers, body, credentials: "same-origin", cache: "no-store" });
  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json") ? await response.json() : await response.text();
  if (!response.ok) throw new Error(payload?.error || payload || `Request failed (${response.status})`);
  return payload;
}

function field(label, name, value = "", options = {}) {
  const { type = "text", full = false, help = "", rows = 4, placeholder = "" } = options;
  const v = esc(value ?? "");
  if (type === "checkbox") return `<label class="checkbox-field"><input type="checkbox" name="${esc(name)}" ${value ? "checked" : ""}> ${esc(label)}</label>`;
  if (type === "textarea") return `<div class="field ${full ? "full" : ""}"><label for="f-${esc(name)}">${esc(label)}</label><textarea id="f-${esc(name)}" name="${esc(name)}" rows="${rows}" placeholder="${esc(placeholder)}">${v}</textarea>${help ? `<small>${esc(help)}</small>` : ""}</div>`;
  return `<div class="field ${full ? "full" : ""}"><label for="f-${esc(name)}">${esc(label)}</label><input id="f-${esc(name)}" name="${esc(name)}" type="${type}" value="${v}" placeholder="${esc(placeholder)}">${help ? `<small>${esc(help)}</small>` : ""}</div>`;
}
function selectField(label, name, value, options, full = false) {
  return `<div class="field ${full ? "full" : ""}"><label for="f-${esc(name)}">${esc(label)}</label><select id="f-${esc(name)}" name="${esc(name)}">${options.map((item) => `<option value="${esc(item.value ?? item)}" ${(item.value ?? item) === value ? "selected" : ""}>${esc(item.label ?? item)}</option>`).join("")}</select></div>`;
}
function formValues(form) {
  const result = {};
  for (const element of form.elements) {
    if (!element.name) continue;
    if (element.type === "checkbox") result[element.name] = element.checked;
    else if (element.type !== "file" && element.type !== "submit" && element.type !== "button") result[element.name] = element.value;
  }
  return result;
}
function splitLines(value) { return String(value || "").split(/\r?\n/).map((x) => x.trim()).filter(Boolean); }
function splitComma(value) { return String(value || "").split(",").map((x) => x.trim()).filter(Boolean); }
function parseFacts(value) { return splitLines(value).map((line) => { const [label, ...rest] = line.split("|"); return { label: label.trim(), value: rest.join("|").trim() }; }).filter((x) => x.label && x.value); }
function factsToText(items = []) { return items.map((x) => `${x.label} | ${x.value}`).join("\n"); }
function setPage(title, description, content) {
  app.innerHTML = shell(title, description, content);
}
function shell(title, description, content) {
  return `<div class="admin-shell">
    <aside class="admin-sidebar">
      <div class="admin-brand"><span class="admin-logo">H.</span><div><strong>LE MINH HUNG</strong><small>PLANNING PORTFOLIO CMS</small></div></div>
      <div><div class="admin-nav-label">Workspace</div><nav class="admin-nav">${navItems.map(([key, label, icon]) => `<button type="button" data-tab="${key}" class="${state.tab === key ? "active" : ""}"><span class="nav-icon">${icon}</span>${label}</button>`).join("")}</nav></div>
      <div class="admin-sidebar-footer">Private content workspace.<br><a href="/" target="_blank" rel="noopener">Open public portfolio ↗</a><br><br>Changes are saved as drafts until you publish.</div>
    </aside>
    <section class="admin-main">
      <header class="admin-topbar"><div class="admin-topbar-left"><div><small>PORTFOLIO MANAGEMENT</small><br><strong>${esc(title)}</strong></div></div><div class="admin-topbar-actions"><span class="admin-user">${esc(state.user?.email || "")}</span><a class="btn btn-secondary btn-small" href="/" target="_blank" rel="noopener">View site ↗</a><button class="btn btn-secondary btn-small" type="button" data-action="logout">Log out</button></div></header>
      <main class="admin-content"><div class="page-title-row"><div><div class="eyebrow-admin">CONTENT MANAGEMENT</div><h1>${esc(title)}</h1><p>${esc(description)}</p></div></div>${content}</main>
    </section>
  </div>`;
}

function renderOverview() {
  const c = state.content;
  const published = (c.projects || []).filter((x) => x.status === "published").length;
  const drafts = (c.projects || []).filter((x) => x.status !== "published").length;
  const status = state.meta?.hasUnpublishedChanges ? "Unpublished changes" : "Up to date";
  setPage("Overview", "Manage your planning portfolio content. Save changes as drafts, preview them, and publish when ready.", `
    <div class="admin-grid">
      <div class="stat-card"><span>Total projects</span><strong>${c.projects?.length || 0}</strong></div>
      <div class="stat-card"><span>Included in next publish</span><strong>${published}</strong></div>
      <div class="stat-card"><span>Draft projects</span><strong>${drafts}</strong></div>
    </div>
    <div class="panel"><div class="panel-header"><div><h2>Publishing status</h2><p>Latest saved content and public version.</p></div><span class="status-pill ${state.meta?.hasUnpublishedChanges ? "draft" : "live"}">${esc(status)}</span></div>
      <div class="list-row"><div class="list-row-main"><strong>Last edited</strong><small>${esc(state.meta?.lastEditedAt || "No edit timestamp available")}</small></div></div>
      <div class="list-row"><div class="list-row-main"><strong>Last published</strong><small>${esc(state.meta?.lastPublishedAt ? new Date(state.meta.lastPublishedAt).toLocaleString() : "No published snapshot yet")}</small></div></div>
      <div class="form-actions"><button class="btn btn-primary" data-tab="publish">Review & publish</button><button class="btn btn-secondary" data-action="preview">Preview draft ↗</button></div>
    </div>
    <div class="panel"><h2>Recommended workflow</h2><p>Choose a section from the left menu, edit the content and save it. Use Preview to review the draft in a new tab. Publish creates a new public content version without rebuilding the website.</p></div>
    <div class="notice">Academic projects, graduation work and campaign proposals are labelled in the public portfolio. Keep proposed KPIs and recommendations clearly distinguished from actual results.</div>`);
}

function renderHomepage() {
  const v = state.content.hero || {};
  setPage("Homepage", "Edit the hero message, professional positioning and calls to action shown on the public homepage.", `
    <form id="heroForm" class="editor-card">
      <div class="editor-card-head"><h2>Hero content</h2><span class="status-pill">Homepage</span></div>
      <div class="form-grid">
        ${field("Eyebrow", "eyebrow", v.eyebrow)}
        ${field("Professional positioning", "role", v.role)}
        ${field("Headline", "headline", v.headline, { full: true, help: "Use *text* to italicise selected words. Use line breaks sparingly." , type:"textarea", rows:3})}
        ${field("Introduction", "intro", v.intro, { full: true, type:"textarea", rows:4})}
        ${field("Primary CTA label", "primaryLabel", v.primaryCta?.label)}
        ${field("Primary CTA link", "primaryHref", v.primaryCta?.href)}
        ${field("Secondary CTA label", "secondaryLabel", v.secondaryCta?.label)}
        ${field("Secondary CTA link", "secondaryHref", v.secondaryCta?.href)}
        ${field("Contact CTA label", "contactLabel", v.contactCta?.label)}
        ${field("Contact CTA link", "contactHref", v.contactCta?.href)}
        ${field("Hero image URL", "image", v.image, { full:true, help:"Upload an image in Media library and paste its URL here, or use an HTTPS image URL."})}
        ${field("Hero image alt text", "imageAlt", v.imageAlt, {full:true})}
        ${field("Footer tagline", "footerTagline", v.footerTagline, {full:true})}
      </div><div class="form-actions"><button class="btn btn-primary" type="submit">Save homepage draft</button><button class="btn btn-secondary" type="button" data-action="preview">Preview ↗</button></div>
    </form>`);
}

function renderAbout() {
  const v = state.content.about || {};
  setPage("About", "Manage your biography, career positioning, target roles and professional interests.", `
    <form id="aboutForm" class="editor-card"><div class="editor-card-head"><h2>About profile</h2></div><div class="form-grid">
      ${field("Biography", "body", v.body, {full:true,type:"textarea",rows:8,help:"Separate paragraphs with a blank line."})}
      ${field("Career positioning", "positioning", v.positioning, {full:true,type:"textarea",rows:3})}
      ${field("Target roles", "targetRoles", (v.targetRoles||[]).join(", "), {full:true,help:"Separate entries with commas."})}
      ${field("Professional interests", "interests", (v.interests||[]).join(", "), {full:true})}
      ${field("Facts (one per line: Label | Value)", "facts", factsToText(v.facts), {full:true,type:"textarea",rows:4})}
      ${field("Profile image URL", "image", v.image, {full:true})}
      ${field("Profile image alt text", "imageAlt", v.imageAlt, {full:true})}
    </div><div class="form-actions"><button class="btn btn-primary" type="submit">Save About draft</button><button class="btn btn-secondary" type="button" data-action="preview">Preview ↗</button></div></form>`);
}

function projectList() {
  const projects = state.content.projects || [];
  if (!projects.length) return `<div class="empty-state">No projects yet. Create your first case study.</div>`;
  return projects.map((p, i) => `<div class="list-row"><div class="list-row-main"><strong>${esc(p.title)}</strong><small>${esc(p.category)} · ${esc(p.year)} · ${esc(p.slug)}</small></div><div class="toolbar"><span class="status-pill ${p.status === "published" ? "live" : "draft"}">${p.status === "published" ? "Include on publish" : "Draft"}</span><button class="btn btn-secondary btn-small" data-action="edit-project" data-id="${esc(p.id)}">Edit</button><button class="btn-icon" title="Move up" data-action="move-project" data-id="${esc(p.id)}" data-dir="-1" ${i===0?"disabled":""}>↑</button><button class="btn-icon" title="Move down" data-action="move-project" data-id="${esc(p.id)}" data-dir="1" ${i===projects.length-1?"disabled":""}>↓</button></div></div>`).join("");
}
function projectEditor(project) {
  const p = project || { slug:"", title:"", brand:"", category:"", projectType:"academic", year:"", summary:"", role:"", disclosure:"", coverImage:"", coverAlt:"", coverTone:"sand", coverTitle:"", tags:[], links:[], status:"draft", listed:true, sections:[] };
  const sectionEditors = (p.sections || []).map((s, i) => `<div class="case-section-editor" data-project-section>
    <div class="item-row-head"><strong>Case study section ${i+1}</strong><button class="btn btn-danger btn-small" type="button" data-action="remove-project-section">Remove</button></div>
    <div class="form-grid">${selectField("Section type", "kind", s.kind || "custom", kindOptions)}${field("Heading", "heading", s.heading)}${field("Body", "body", s.body, {full:true,type:"textarea",rows:5})}${field("Image URLs (one URL per line)", "images", (s.images||[]).map(x=>x.url).join("\n"), {full:true,type:"textarea",rows:2})}<label class="checkbox-field"><input type="checkbox" name="enabled" ${s.enabled !== false ? "checked" : ""}> Display this section</label></div>
  </div>`).join("");
  return `<form id="projectForm" data-project-id="${esc(project?.id || "new")}" class="editor-card">
    <div class="editor-toolbar"><h2>${project ? "Edit project" : "New project"}</h2><span class="status-pill ${p.status === "published" ? "live" : "draft"}">${p.status === "published" ? "Included on publish" : "Draft"}</span></div>
    <div class="form-grid">
      ${field("Project title", "title", p.title, {full:true})}
      ${field("URL slug", "slug", p.slug, {help:"Lowercase letters, numbers and hyphens. Example: sunplay-imc-campaign."})}
      ${field("Brand / context", "brand", p.brand)}
      ${field("Category", "category", p.category)}
      ${selectField("Project type", "projectType", p.projectType || "academic", typeOptions.map(x=>({value:x,label:({academic:"Academic project",graduation:"Graduation project",research:"Academic research",proposal:"Campaign proposal",professional:"Professional work",personal:"Personal project"})[x]})))}
      ${field("Year", "year", p.year)}
      ${field("My role", "role", p.role)}
      ${selectField("Visibility in public work grid", "listed", String(p.listed !== false), [{value:"true",label:"Listed"},{value:"false",label:"Unlisted"}])}
      ${field("Short summary", "summary", p.summary, {full:true,type:"textarea",rows:3})}
      ${field("Academic / project disclosure", "disclosure", p.disclosure, {full:true,type:"textarea",rows:3,help:"Be explicit when a campaign was proposed but not launched."})}
      ${field("Cover image URL", "coverImage", p.coverImage, {full:true})}
      ${field("Cover image alt text", "coverAlt", p.coverAlt, {full:true})}
      ${selectField("Cover colour", "coverTone", p.coverTone || "sand", ["sand","mist","sage","rose","stone"])}
      ${field("Cover title", "coverTitle", p.coverTitle)}
      ${field("Tags (comma-separated)", "tags", (p.tags||[]).join(", "), {full:true})}
      ${field("Project links (one per line: Label | URL)", "links", (p.links||[]).map(x=>`${x.label} | ${x.url}`).join("\n"), {full:true,type:"textarea",rows:2,help:"Optional references, published materials or supporting documents."})}
      ${selectField("Project status", "status", p.status || "draft", [{value:"draft",label:"Draft — exclude from next publication"},{value:"published",label:"Include in next publication"}], true)}
    </div>
    <div class="panel-header" style="margin-top:28px"><div><h2>Case study content</h2><p>Use separate sections for research, audience, insight, strategy, execution and learnings.</p></div><button type="button" class="btn btn-secondary btn-small" data-action="add-project-section">+ Add section</button></div>
    <div id="projectSectionEditors">${sectionEditors || `<div class="empty-state">No case study sections yet. Add a section to build the project story.</div>`}</div>
    <div class="form-actions"><button class="btn btn-primary" type="submit">Save project draft</button><button class="btn btn-secondary" type="button" data-action="cancel-project">Back to projects</button>${project ? `<button class="btn btn-danger" type="button" data-action="delete-project" data-id="${esc(project.id)}">Delete project</button>` : ""}</div>
  </form>`;
}
function renderProjects() {
  const selected = state.selectedProjectId && state.selectedProjectId !== "new" ? (state.content.projects || []).find((x) => x.id === state.selectedProjectId) : null;
  if (state.selectedProjectId) {
    setPage("Projects", "Build and maintain individual case studies for your selected work.", projectEditor(selected));
    return;
  }
  setPage("Projects", "Create and manage case studies. Draft projects stay private until their status is set to include in the next publication.", `<div class="panel"><div class="panel-header"><div><h2>Selected projects</h2><p>${state.content.projects?.length || 0} project entries in the content database.</p></div><button class="btn btn-primary" data-action="new-project">+ New project</button></div>${projectList()}</div>`);
}

function renderEntryCards(items, type) {
  return items.map((item, index) => {
    const fields = type === "experience" ? `
      ${field("Role", "role", item.role)}${field("Organisation", "organisation", item.organisation)}${field("Period", "period", item.period)}${field("Employment type", "employmentType", item.employmentType)}${field("Category", "category", item.category)}${field("Location", "location", item.location)}${field("Description", "description", item.description, {full:true,type:"textarea",rows:3})}` : `
      ${field("Step title", "title", item.title)}${field("Planning question", "prompt", item.prompt)}${field("Description", "description", item.description, {full:true,type:"textarea",rows:3})}`;
    return `<div class="item-row" data-entry data-entry-type="${type}"><div class="item-row-head"><strong>${esc(type === "experience" ? item.role || `Experience ${index+1}` : item.title || `Step ${index+1}`)}</strong><div class="toolbar"><button class="btn-icon" type="button" data-action="move-entry" data-type="${type}" data-index="${index}" data-dir="-1" ${index===0?"disabled":""}>↑</button><button class="btn-icon" type="button" data-action="move-entry" data-type="${type}" data-index="${index}" data-dir="1" ${index===items.length-1?"disabled":""}>↓</button><button class="btn btn-danger btn-small" type="button" data-action="remove-entry" data-type="${type}">Remove</button></div></div><div class="form-grid">${fields}<label class="checkbox-field"><input type="checkbox" name="enabled" ${item.enabled !== false ? "checked" : ""}> Visible on public website</label><input type="hidden" name="id" value="${esc(item.id || "")}"></div></div>`;
  }).join("");
}
function readEntries(type) {
  return Array.from(document.querySelectorAll(`[data-entry-type="${type}"]`)).map((card) => {
    const result = {};
    card.querySelectorAll("[name]").forEach((el) => { result[el.name] = el.type === "checkbox" ? el.checked : el.value; });
    return result;
  });
}
function renderExperience() {
  setPage("Experience", "Edit employment, freelance and project-based experience. Keep dates and responsibilities accurate.", `<div class="panel"><div class="panel-header"><div><h2>Experience entries</h2><p>Order shown here is the order used on the public portfolio.</p></div><button class="btn btn-secondary btn-small" data-action="add-entry" data-type="experience">+ Add experience</button></div><div id="entryList" class="item-list">${renderEntryCards(state.content.experience || [], "experience")}</div><div class="form-actions"><button class="btn btn-primary" data-action="save-entries" data-type="experience">Save experience draft</button></div></div>`);
}
function renderApproach() {
  setPage("Planning approach", "Edit the stages that explain how you move from research and audience understanding to strategy, execution and learning.", `<div class="panel"><div class="panel-header"><div><h2>Planning framework</h2><p>Keep this practical and aligned with your actual planning approach.</p></div><button class="btn btn-secondary btn-small" data-action="add-entry" data-type="approach">+ Add step</button></div><div id="entryList" class="item-list">${renderEntryCards(state.content.approach || [], "approach")}</div><div class="form-actions"><button class="btn btn-primary" data-action="save-entries" data-type="approach">Save planning approach</button></div></div>`);
}
function renderSkills() {
  const groups = state.content.skills || [];
  setPage("Capabilities", "Manage skills and tools. Add one skill per line. To include a short note, use Skill name | Description.", `<div class="panel"><div class="panel-header"><div><h2>Capability groups</h2><p>Organise capabilities into strategy, research, communication, execution and tools.</p></div><button class="btn btn-secondary btn-small" data-action="add-skill-group">+ Add group</button></div><div class="item-list">${groups.map((g,i)=>`<div class="item-row" data-skill-group><div class="item-row-head"><strong>${esc(g.title)}</strong><div class="toolbar"><button class="btn-icon" data-action="move-skill-group" data-index="${i}" data-dir="-1" ${i===0?"disabled":""}>↑</button><button class="btn-icon" data-action="move-skill-group" data-index="${i}" data-dir="1" ${i===groups.length-1?"disabled":""}>↓</button><button class="btn btn-danger btn-small" data-action="remove-skill-group">Remove</button></div></div><div class="form-grid">${field("Group title","title",g.title)}${field("Short description","description",g.description)}${field("Skills (one per line; optional note after |)","items",(g.items||[]).map(s=>s.description?`${s.name} | ${s.description}`:s.name).join("\n"),{full:true,type:"textarea",rows:5})}<label class="checkbox-field"><input type="checkbox" name="enabled" ${g.enabled!==false?"checked":""}> Show this group</label></div></div>`).join("")}</div><div class="form-actions"><button class="btn btn-primary" data-action="save-skills">Save capabilities</button></div></div>`);
}
function renderSections() {
  const sections = state.content.sections || [];
  setPage("Page elements", "Control which sections appear on the public portfolio, their navigation labels and their order.", `<div class="panel"><div class="panel-header"><div><h2>Page sections</h2><p>Hero remains first. Use the arrows to reorder the content sections below it.</p></div></div><div class="item-list">${sections.map((s,i)=>`<div class="item-row" data-page-section><div class="item-row-head"><div class="section-order"><div class="section-order-name"><strong>${esc(sectionNames[s.key]||s.key)}</strong><small>${esc(s.key)}</small></div></div><div class="toolbar"><button class="btn-icon" data-action="move-section" data-index="${i}" data-dir="-1" ${i===0?"disabled":""}>↑</button><button class="btn-icon" data-action="move-section" data-index="${i}" data-dir="1" ${i===sections.length-1?"disabled":""}>↓</button></div></div><div class="form-grid">${field("Navigation label","navLabel",s.navLabel)}${field("Kicker","kicker",s.kicker)}${field("Heading","heading",s.heading,{full:true,type:"textarea",rows:2})}${field("Intro","intro",s.intro,{full:true,type:"textarea",rows:3})}${field("Eyebrow","eyebrow",s.eyebrow)}${field("Note / disclosure","note",s.note,{full:true,type:"textarea",rows:2})}<label class="checkbox-field"><input type="checkbox" name="enabled" ${s.enabled!==false?"checked":""}> Display section</label><label class="checkbox-field"><input type="checkbox" name="showInNav" ${s.showInNav!==false?"checked":""}> Show in navigation</label><input type="hidden" name="key" value="${esc(s.key)}"></div></div>`).join("")}</div><div class="form-actions"><button class="btn btn-primary" data-action="save-sections">Save page elements</button></div></div>`);
}
function renderSettings() {
  const s = state.content.settings || {};
  const t = state.content.theme || {};
  setPage("Settings & theme", "Edit site identity, contact information, resume link and visual theme.", `
    <form id="settingsForm" class="editor-card"><div class="editor-card-head"><h2>Site settings</h2></div><div class="form-grid">
      ${field("Site title","siteTitle",s.siteTitle)}${field("Name","name",s.name)}${field("Monogram","monogram",s.monogram)}${field("Location","location",s.location)}${field("Email","email",s.email,{type:"email"})}${field("Phone","phone",s.phone)}${field("LinkedIn URL","linkedin",s.linkedin,{type:"url"})}${field("Resume URL","resumeUrl",s.resumeUrl,{type:"url"})}${field("Resume link label","resumeLabel",s.resumeLabel)}${field("Availability text","availability",s.availability,{full:true})}${field("Meta description","metaDescription",s.metaDescription,{full:true,type:"textarea",rows:2})}${field("Footer note","footerNote",s.footerNote)}${field("Open Graph image URL","ogImage",s.ogImage)}
      ${field("Additional links (one per line: Label | URL)","extraLinks",(s.extraLinks||[]).map(x=>`${x.label} | ${x.url}`).join("\n"),{full:true,type:"textarea",rows:3})}
    </div><div class="form-actions"><button class="btn btn-primary" type="submit">Save site settings</button></div></form>
    <form id="themeForm" class="editor-card"><div class="editor-card-head"><h2>Visual theme</h2></div><div class="form-grid">
      ${field("Accent colour","accent",t.accent,{type:"color"})}${field("Background colour","paper",t.paper,{type:"color"})}${field("Text colour","ink",t.ink,{type:"color"})}${field("Surface colour","surface",t.surface,{type:"color"})}
      ${selectField("Heading font","headingFont",t.headingFont,["Playfair Display","Fraunces","Cormorant Garamond","Libre Caslon Text","DM Serif Display","Newsreader"])}
      ${selectField("Body font","bodyFont",t.bodyFont,["DM Sans","Inter","Manrope","IBM Plex Sans","Work Sans","Source Sans 3"])}
    </div><div class="form-actions"><button class="btn btn-primary" type="submit">Save theme</button><button class="btn btn-secondary" type="button" data-action="preview">Preview ↗</button></div></form>`);
}
async function renderMedia() {
  const result = await api("media"); state.media = result.media || [];
  setPage("Media library", "Upload and manage project images and your resume PDF. Copy the generated URL into the relevant content field.", `<div class="panel"><div class="panel-header"><div><h2>Upload a file</h2><p>JPG, PNG, WebP, AVIF, GIF or PDF. Maximum 4 MB per file.</p></div></div><form id="mediaForm" class="form-grid"><div class="field"><label for="mediaFile">Choose file</label><input type="file" name="file" id="mediaFile" accept="image/jpeg,image/png,image/webp,image/avif,image/gif,application/pdf" required></div>${field("Alt text / accessible description","alt","",{help:"Describe the image for accessibility."})}<div class="form-actions full"><button class="btn btn-primary" type="submit">Upload to media library</button></div></form></div>
    <div class="panel"><div class="panel-header"><div><h2>Stored media</h2><p>${state.media.length} files stored.</p></div></div><div class="media-grid">${state.media.map((m)=>`<div class="media-card"><div class="media-preview">${m.kind === "document" ? "PDF" : `<img src="${esc(m.url)}" alt="${esc(m.alt||m.filename)}">`}</div><div class="media-info"><strong>${esc(m.filename)}</strong><small>${esc(m.contentType)} · ${Math.round((m.size||0)/1024)} KB</small><small>${esc(m.url)}</small><div class="toolbar" style="margin-top:9px"><button class="btn btn-secondary btn-small" data-action="copy-url" data-url="${esc(m.url)}">Copy URL</button><button class="btn btn-danger btn-small" data-action="delete-media" data-id="${esc(m.id)}">Delete</button></div></div></div>`).join("") || `<div class="empty-state">No media has been uploaded yet.</div>`}</div></div>`);
}
async function renderPublish() {
  const [versions] = await Promise.all([api("publications")]);
  state.publications = versions.publications || [];
  const m = state.meta || {};
  setPage("Publish & backup", "Review the latest saved draft, preview it, publish a new public snapshot or export a backup of your content.", `<div class="panel"><div class="panel-header"><div><h2>Publication status</h2><p>Draft changes do not become public until you publish.</p></div><span class="status-pill ${m.hasUnpublishedChanges ? "draft" : "live"}">${m.hasUnpublishedChanges ? "Unpublished changes" : "Up to date"}</span></div>
    <div class="list-row"><div class="list-row-main"><strong>Last published</strong><small>${esc(m.lastPublishedAt ? new Date(m.lastPublishedAt).toLocaleString() : "No publication yet")}</small></div></div>
    <div class="list-row"><div class="list-row-main"><strong>Last edited</strong><small>${esc(m.lastEditedAt || "Not available")}</small></div></div>
    <div class="form-actions"><button class="btn btn-secondary" data-action="preview">Preview draft ↗</button><button class="btn btn-primary" data-action="publish" ${m.hasUnpublishedChanges ? "" : "disabled"}>Publish portfolio</button></div></div>
    <div class="panel"><div class="panel-header"><div><h2>Version history</h2><p>Restore a previous publication into the draft, review it, then publish again.</p></div></div>${state.publications.map((v)=>`<div class="list-row"><div class="list-row-main"><strong>${esc(v.note || `Publication #${v.id}`)}</strong><small>${esc(new Date(v.publishedAt).toLocaleString())} · ${esc(v.publishedBy || "Admin")}</small></div><button class="btn btn-secondary btn-small" data-action="restore-publication" data-id="${v.id}">Restore to draft</button></div>`).join("") || `<div class="empty-state">No publication history yet.</div>`}</div>
    <div class="panel"><div class="panel-header"><div><h2>Backup & restore</h2><p>Download a JSON backup before making major changes, or restore a previously exported file.</p></div></div><div class="toolbar"><button class="btn btn-secondary" data-action="export">Export backup JSON</button><label class="btn btn-secondary" for="backupFile">Import backup JSON</label><input id="backupFile" type="file" accept="application/json,.json" hidden></div></div>
    <div class="notice">Publishing writes a new content snapshot to the Netlify Database and refreshes the public content cache. It should not require a new production build once the database-backed website has been deployed and configured.</div>`);
}

async function renderTab() {
  if (!state.content) return;
  try {
    switch (state.tab) {
      case "overview": return renderOverview();
      case "homepage": return renderHomepage();
      case "about": return renderAbout();
      case "projects": return renderProjects();
      case "experience": return renderExperience();
      case "approach": return renderApproach();
      case "skills": return renderSkills();
      case "sections": return renderSections();
      case "settings": return renderSettings();
      case "media": return await renderMedia();
      case "publish": return await renderPublish();
      default: return renderOverview();
    }
  } catch (error) {
    setPage("Workspace", "The selected workspace section could not be loaded.", `<div class="notice error">${esc(error.message)}</div><button class="btn btn-secondary" data-action="reload">Retry</button>`);
  }
}

async function loadDraft() {
  const result = await api("draft");
  state.content = result.content;
  state.meta = result.meta;
}
async function refresh() { await loadDraft(); await renderTab(); }
async function verifyAdmin(user) {
  try {
    const result = await api("me");
    state.user = result.user || user;
    await refresh();
  } catch (error) {
    state.user = null;
    renderAuth(error.message, "login");
  }
}

function renderAuth(message = "", mode = "login") {
  const inviting = mode === "invite";
  app.innerHTML = `<div class="auth-shell"><section class="auth-story"><div class="admin-brand"><span class="admin-logo">H.</span><div><strong>LE MINH HUNG</strong><small>PRIVATE PORTFOLIO WORKSPACE</small></div></div><div><div class="eyebrow-admin" style="color:#d58b6e">STRATEGY · RESEARCH · COMMUNICATION</div><h1>Clarity behind the <em>work.</em></h1><p>Manage your portfolio content, case studies and professional profile from one private workspace. Public visitors can only see content you choose to publish.</p></div><div class="auth-story-foot">PRIVATE ADMIN AREA · ENGLISH CONTENT</div></section><section class="auth-panel"><div class="auth-card"><div class="auth-lock">⌑</div><h2>${inviting ? "Set your password" : "Welcome back"}</h2><p>${inviting ? "Complete your administrator invitation by choosing a secure password." : "Sign in with the administrator account invited through Netlify Identity."}</p>${message ? `<div class="notice error">${esc(message)}</div>` : ""}<form id="authForm">${inviting ? "" : field("Email address","email","",{type:"email"})}${field("Password", "password", "", {type:"password",help:inviting?"Use a strong password that you do not reuse elsewhere.":"Your Netlify Identity password."})}<button class="btn btn-primary" type="submit">${inviting ? "Accept invitation" : "Sign in securely"}</button></form><p class="help-text">Access is invite-only. If your account is signed in but does not have the admin role, ask the project owner to assign the role in Netlify Identity, then sign in again.</p><div class="help-text"><a href="/" style="color:var(--admin-accent)">← Back to public portfolio</a></div></div></section></div>`;
}

function readProjectForm(form) {
  const v = formValues(form);
  const sections = Array.from(form.querySelectorAll("[data-project-section]")).map((card) => {
    const item = {};
    card.querySelectorAll("[name]").forEach((el) => { item[el.name] = el.type === "checkbox" ? el.checked : el.value; });
    item.images = splitLines(item.images).map((url) => ({ url, alt: "", caption: "" }));
    return item;
  });
  return {
    title:v.title, slug:v.slug || slugify(v.title), brand:v.brand, category:v.category, projectType:v.projectType, year:v.year,
    role:v.role, summary:v.summary, disclosure:v.disclosure, coverImage:v.coverImage, coverAlt:v.coverAlt, coverTone:v.coverTone,
    coverTitle:v.coverTitle, tags:splitComma(v.tags), links:splitLines(v.links).map((line)=>{const [label,...url]=line.split("|");return {label:label.trim(),url:url.join("|").trim()};}).filter((x)=>x.label&&x.url), status:v.status, listed:v.listed === "true", sections,
  };
}

async function saveBlock(key, data) {
  await api(`blocks/${key}`, { method:"PUT", body:{data} });
  state.content[key] = data;
  await loadDraft();
  toast(`${key[0].toUpperCase()+key.slice(1)} draft saved.`);
  await renderTab();
}
async function saveEntries(type) {
  const items = readEntries(type);
  const path = type === "experience" ? "experience" : "approach";
  const key = type === "experience" ? "items" : "items";
  await api(path, {method:"PUT",body:{[key]:items}});
  await refresh();
  toast(`${type === "experience" ? "Experience" : "Planning approach"} saved.`);
}
async function saveSkills() {
  const groups = Array.from(document.querySelectorAll("[data-skill-group]")).map((card) => {
    const v = {}; card.querySelectorAll("[name]").forEach((el) => { v[el.name] = el.type === "checkbox" ? el.checked : el.value; });
    return { title:v.title, description:v.description, enabled:v.enabled, items:splitLines(v.items).map((line) => { const [name,...desc]=line.split("|"); return {name:name.trim(),description:desc.join("|").trim()}; }) };
  });
  await api("skills",{method:"PUT",body:{groups}}); await refresh(); toast("Capabilities saved.");
}
async function saveSections() {
  const sections = Array.from(document.querySelectorAll("[data-page-section]")).map((card) => {
    const v={}; card.querySelectorAll("[name]").forEach((el)=>{v[el.name]=el.type==="checkbox"?el.checked:el.value;});
    return { ...v, key:v.key, enabled:v.enabled, showInNav:v.showInNav };
  });
  await api("sections",{method:"PUT",body:{sections}}); await refresh(); toast("Page elements saved.");
}

function moveItem(array,index,dir) { const next=index+dir; if(next<0||next>=array.length)return; [array[index],array[next]]=[array[next],array[index]]; }
function addEntry(type) {
  if (type === "experience") state.content.experience.push({id:"",role:"",organisation:"",period:"",employmentType:"",category:"Professional experience",location:"",description:"",enabled:true});
  else state.content.approach.push({id:"",title:"",prompt:"",description:"",enabled:true});
  renderTab();
}

async function handleClick(event) {
  const tabButton = event.target.closest("[data-tab]");
  if (tabButton) { state.tab = tabButton.dataset.tab; state.selectedProjectId = null; await renderTab(); return; }
  const button = event.target.closest("[data-action]"); if (!button) return;
  const action = button.dataset.action;
  try {
    if (action === "logout") { await logout(); state.user=null; renderAuth(); }
    else if (action === "preview") { localStorage.setItem("mhPortfolioCmsPreview", JSON.stringify(toPublicDocument(state.content, { includeDrafts: true }))); window.open("/?preview=1", "_blank", "noopener"); }
    else if (action === "new-project") { state.selectedProjectId="new"; renderProjects(); }
    else if (action === "edit-project") { state.selectedProjectId=button.dataset.id; renderProjects(); }
    else if (action === "cancel-project") { state.selectedProjectId=null; renderProjects(); }
    else if (action === "add-project-section") { const container=document.getElementById("projectSectionEditors"); const empty=container.querySelector(".empty-state"); if(empty)empty.remove(); const index=container.querySelectorAll("[data-project-section]").length; const node=document.createElement("div"); node.innerHTML=`<div class="case-section-editor" data-project-section><div class="item-row-head"><strong>Case study section ${index+1}</strong><button class="btn btn-danger btn-small" type="button" data-action="remove-project-section">Remove</button></div><div class="form-grid">${selectField("Section type","kind","custom",kindOptions)}${field("Heading","heading","")}${field("Body","body","",{full:true,type:"textarea",rows:5})}${field("Image URLs (one URL per line)","images","",{full:true,type:"textarea",rows:2})}<label class="checkbox-field"><input type="checkbox" name="enabled" checked> Display this section</label></div></div>`; container.append(node.firstElementChild); }
    else if (action === "remove-project-section") { button.closest("[data-project-section]").remove(); }
    else if (action === "delete-project") { if(!confirm("Delete this project from the draft? It will be removed from the next publication after you publish."))return; await api(`projects/${button.dataset.id}`,{method:"DELETE"}); state.selectedProjectId=null; await refresh(); toast("Project deleted from draft."); }
    else if (action === "move-project") { const list=state.content.projects; const i=list.findIndex(x=>x.id===button.dataset.id); moveItem(list,i,Number(button.dataset.dir)); await api("projects/reorder",{method:"POST",body:{ids:list.map(x=>x.id)}}); await refresh(); }
    else if (action === "add-entry") { addEntry(button.dataset.type); }
    else if (action === "remove-entry") { button.closest("[data-entry]").remove(); }
    else if (action === "move-entry") { const type=button.dataset.type; const cards=Array.from(document.querySelectorAll(`[data-entry-type="${type}"]`)); const items=cards.map((card)=>{const o={};card.querySelectorAll("[name]").forEach(el=>o[el.name]=el.type==="checkbox"?el.checked:el.value);return o;}); moveItem(items,Number(button.dataset.index),Number(button.dataset.dir)); const list=document.getElementById("entryList"); list.innerHTML=renderEntryCards(items,type); }
    else if (action === "save-entries") await saveEntries(button.dataset.type);
    else if (action === "add-skill-group") { state.content.skills.push({title:"New capability group",description:"",enabled:true,items:[]}); renderSkills(); }
    else if (action === "remove-skill-group") { button.closest("[data-skill-group]").remove(); }
    else if (action === "move-skill-group") { const cards=Array.from(document.querySelectorAll("[data-skill-group]")); const items=cards.map((card)=>{const v={};card.querySelectorAll("[name]").forEach(el=>v[el.name]=el.type==="checkbox"?el.checked:el.value);return v;}); moveItem(items,Number(button.dataset.index),Number(button.dataset.dir)); state.content.skills=items.map((v)=>({...v,items:splitLines(v.items).map(line=>{const [name,...d]=line.split("|");return{name:name.trim(),description:d.join("|").trim()};})})); renderSkills(); }
    else if (action === "save-skills") await saveSkills();
    else if (action === "move-section") { const sections=state.content.sections; moveItem(sections,Number(button.dataset.index),Number(button.dataset.dir)); await renderSections(); }
    else if (action === "save-sections") await saveSections();
    else if (action === "publish") { if(!confirm("Publish the current draft to your public portfolio?"))return; const result=await api("publish",{method:"POST",body:{note:"Portfolio content update"}}); localStorage.removeItem("mhPortfolioCmsPreview"); await refresh(); toast(`Published successfully at ${new Date(result.publishedAt).toLocaleString()}.`); }
    else if (action === "export") { const response=await fetch("/api/admin/export",{credentials:"same-origin",cache:"no-store"}); if(!response.ok)throw new Error("Could not export the backup."); const blob=await response.blob(); const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=`le-minh-hung-portfolio-backup-${new Date().toISOString().slice(0,10)}.json`; a.click(); URL.revokeObjectURL(a.href); }
    else if (action === "restore-publication") { if(!confirm("Restore this publication into your editable draft? The live website will not change until you publish again."))return; await api(`publications/${button.dataset.id}/restore`,{method:"POST",body:{}}); await refresh(); toast("Previous publication restored to draft."); }
    else if (action === "copy-url") { await navigator.clipboard.writeText(button.dataset.url); toast("Media URL copied."); }
    else if (action === "delete-media") {
      const usage = await api(`media/${button.dataset.id}/usage`);
      if (usage.inDraft || usage.inLive) throw new Error("This file is still referenced by draft or published content. Replace or remove those references before deleting it.");
      if(!confirm("Delete this unused media file permanently?"))return;
      await api(`media/${button.dataset.id}`,{method:"DELETE"}); await renderMedia(); toast("Media deleted.");
    }
    else if (action === "reload") await refresh();
  } catch(error) { toast(error.message,"error"); }
}

async function handleSubmit(event) {
  const form = event.target;
  if (!form.matches("form")) return;
  event.preventDefault();
  try {
    if (form.id === "authForm") {
      const values=formValues(form);
      const submit=form.querySelector("button[type=submit]"); submit.disabled=true;
      try {
        if (state.inviteToken) { await acceptInvite(state.inviteToken,values.password); state.inviteToken=null; }
        else await login(values.email,values.password);
        const user=await getUser(); await verifyAdmin(user);
      } finally { submit.disabled=false; }
    }
    else if (form.id === "heroForm") {
      const v=formValues(form); const data={...state.content.hero,eyebrow:v.eyebrow,role:v.role,headline:v.headline,intro:v.intro,primaryCta:{label:v.primaryLabel,href:v.primaryHref},secondaryCta:{label:v.secondaryLabel,href:v.secondaryHref},contactCta:{label:v.contactLabel,href:v.contactHref},image:v.image,imageAlt:v.imageAlt,footerTagline:v.footerTagline}; await saveBlock("hero",data);
    }
    else if (form.id === "aboutForm") {
      const v=formValues(form); const data={...state.content.about,body:v.body,positioning:v.positioning,targetRoles:splitComma(v.targetRoles),interests:splitComma(v.interests),facts:parseFacts(v.facts),image:v.image,imageAlt:v.imageAlt}; await saveBlock("about",data);
    }
    else if (form.id === "settingsForm") { const v=formValues(form); const data={...state.content.settings,...v,extraLinks:splitLines(v.extraLinks).map((line)=>{const [label,...url]=line.split("|");return {label:label.trim(),url:url.join("|").trim()};}).filter((x)=>x.label&&x.url)}; await saveBlock("settings",data); }
    else if (form.id === "themeForm") { const v=formValues(form); await saveBlock("theme",{...state.content.theme,...v}); }
    else if (form.id === "projectForm") {
      const project=readProjectForm(form); const id=form.dataset.projectId;
      if(id === "new") { const result=await api("projects",{method:"POST",body:{project}}); state.selectedProjectId=result.id; }
      else await api(`projects/${id}`,{method:"PUT",body:{project}});
      await loadDraft(); state.tab="projects"; state.selectedProjectId=null; await renderProjects(); toast("Project saved to draft. Publish to make the update public.");
    }
    else if (form.id === "mediaForm") {
      const file=form.elements.file.files[0]; if(!file)throw new Error("Choose a file first.");
      const data=new FormData(); data.append("file",file); data.append("alt",form.elements.alt.value||"");
      await api("media",{method:"POST",body:data}); await renderMedia(); toast("File uploaded to Netlify Blobs.");
    }
  } catch(error) { toast(error.message,"error"); }
}

async function handleChange(event) {
  if (event.target.id === "backupFile" && event.target.files?.[0]) {
    try {
      const content=JSON.parse(await event.target.files[0].text());
      if (!content || !content.content) throw new Error("This file is not a recognised portfolio backup.");
      if (!confirm("Import this backup and replace the current working draft?")) return;
      await api("import",{method:"POST",body:{content:content.content}}); await refresh(); toast("Backup imported into draft.");
    } catch(error) { toast(error.message,"error"); }
  }
}

app.addEventListener("click",handleClick);
app.addEventListener("submit",handleSubmit);
app.addEventListener("change",handleChange);

async function start() {
  try {
    const callback = await handleAuthCallback();
    if (callback?.type === "invite" && callback.token) {
      state.inviteToken=callback.token; renderAuth("", "invite"); return;
    }
    const user = await getUser();
    if (!user) { renderAuth(); return; }
    await verifyAdmin(user);
  } catch(error) { renderAuth(error.message); }
}
start();
