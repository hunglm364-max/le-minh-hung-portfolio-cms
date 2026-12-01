import { asc, desc, eq, sql } from "drizzle-orm";
import { db } from "../db/index.js";
import {
  approachSteps,
  contentBlocks,
  experiences,
  media,
  pageSections,
  projectSections,
  projects,
  publications,
  skillGroups,
  skills,
} from "../db/schema.js";
import { BLOCK_KEYS, DEFAULT_CONTENT, SECTION_KEYS } from "../shared/model.js";
import { stableStringify, toPublicDocument } from "../shared/document.js";
import { HttpError } from "./validate.js";

const newId = () => crypto.randomUUID().replace(/-/g, "").slice(0, 20);
const validId = (v?: string) => (v && /^[A-Za-z0-9_-]{6,80}$/.test(v) ? v : newId());
const now = () => new Date();

/* -------------------------------------------------------------- */
/* Seeding                                                        */
/* -------------------------------------------------------------- */

let seeded = false;

/** Inserts the default portfolio content the first time the CMS is used. */
export async function ensureSeeded() {
  if (seeded) return;
  const rows = await db.select({ key: contentBlocks.key }).from(contentBlocks).limit(1);
  if (rows.length) {
    seeded = true;
    return;
  }
  await db.transaction(async (tx: any) => {
    await tx.execute(sql`select pg_advisory_xact_lock(424242)`);
    const again = await tx.select({ key: contentBlocks.key }).from(contentBlocks).limit(1);
    if (again.length) return;
    await writeDocument(tx, DEFAULT_CONTENT as any, "system:seed");
  });
  seeded = true;
}

/* -------------------------------------------------------------- */
/* Reading the draft                                              */
/* -------------------------------------------------------------- */

export async function getDraft() {
  await ensureSeeded();
  const [blocks, sectionRows, projectRows, sectionItemRows, expRows, stepRows, groupRows, skillRows] = await Promise.all([
    db.select().from(contentBlocks),
    db.select().from(pageSections).orderBy(asc(pageSections.sortOrder)),
    db.select().from(projects).orderBy(asc(projects.sortOrder), asc(projects.createdAt)),
    db.select().from(projectSections).orderBy(asc(projectSections.sortOrder)),
    db.select().from(experiences).orderBy(asc(experiences.sortOrder)),
    db.select().from(approachSteps).orderBy(asc(approachSteps.sortOrder)),
    db.select().from(skillGroups).orderBy(asc(skillGroups.sortOrder)),
    db.select().from(skills).orderBy(asc(skills.sortOrder)),
  ]);

  const blockMap: Record<string, any> = {};
  const blockUpdated: Record<string, string> = {};
  for (const b of blocks) {
    blockMap[b.key] = b.data;
    blockUpdated[b.key] = b.updatedAt?.toISOString?.() || "";
  }

  const sectionsByKey = new Map(sectionRows.map((r: any) => [r.key, r]));
  const sections = [
    ...sectionRows.filter((r: any) => SECTION_KEYS.includes(r.key)),
    // Any section missing from the database falls back to its default definition.
    ...DEFAULT_CONTENT.sections.filter((d) => !sectionsByKey.has(d.key)),
  ].map((r: any) => ({
    key: r.key,
    enabled: r.enabled,
    showInNav: r.showInNav,
    navLabel: r.navLabel,
    kicker: r.kicker,
    eyebrow: r.eyebrow,
    heading: r.heading,
    intro: r.intro,
    note: r.note,
    updatedAt: r.updatedAt?.toISOString?.() || "",
  }));

  const content = {
    settings: { ...DEFAULT_CONTENT.settings, ...(blockMap.settings || {}) },
    theme: { ...DEFAULT_CONTENT.theme, ...(blockMap.theme || {}) },
    hero: { ...DEFAULT_CONTENT.hero, ...(blockMap.hero || {}) },
    about: { ...DEFAULT_CONTENT.about, ...(blockMap.about || {}) },
    sections,
    approach: stepRows.map((r: any) => ({ id: r.id, title: r.title, prompt: r.prompt, description: r.description, enabled: r.enabled })),
    projects: projectRows.map((p: any) => ({
      id: p.id,
      slug: p.slug,
      title: p.title,
      brand: p.brand,
      category: p.category,
      projectType: p.projectType,
      year: p.year,
      summary: p.summary,
      role: p.role,
      disclosure: p.disclosure,
      coverImage: p.coverImage,
      coverAlt: p.coverAlt,
      coverTone: p.coverTone,
      coverTitle: p.coverTitle,
      tags: p.tags || [],
      links: p.links || [],
      status: p.status,
      listed: p.listed,
      createdAt: p.createdAt?.toISOString?.() || "",
      updatedAt: p.updatedAt?.toISOString?.() || "",
      sections: sectionItemRows
        .filter((s: any) => s.projectId === p.id)
        .map((s: any) => ({ id: s.id, kind: s.kind, heading: s.heading, body: s.body, images: s.images || [], enabled: s.enabled })),
    })),
    experience: expRows.map((r: any) => ({
      id: r.id,
      role: r.role,
      organisation: r.organisation,
      period: r.period,
      employmentType: r.employmentType,
      category: r.category,
      location: r.location,
      description: r.description,
      enabled: r.enabled,
    })),
    skills: groupRows.map((g: any) => ({
      id: g.id,
      title: g.title,
      description: g.description,
      enabled: g.enabled,
      items: skillRows.filter((s: any) => s.groupId === g.id).map((s: any) => ({ id: s.id, name: s.name, description: s.description })),
    })),
  };

  const timestamps = [
    ...Object.values(blockUpdated),
    ...sections.map((s: any) => s.updatedAt),
    ...content.projects.map((p: any) => p.updatedAt),
    ...expRows.map((r: any) => r.updatedAt?.toISOString?.() || ""),
    ...stepRows.map((r: any) => r.updatedAt?.toISOString?.() || ""),
    ...groupRows.map((r: any) => r.updatedAt?.toISOString?.() || ""),
  ].filter(Boolean);
  const lastEditedAt = timestamps.sort().at(-1) || "";

  return { content, blockUpdated, lastEditedAt };
}

export async function getLatestPublication() {
  const [row] = await db.select().from(publications).orderBy(desc(publications.id)).limit(1);
  return row || null;
}

export async function getDraftWithMeta() {
  const draft = await getDraft();
  const latest = await getLatestPublication();
  const pending = latest ? stableStringify(toPublicDocument(draft.content)) !== stableStringify(latest.content) : true;
  return {
    content: draft.content,
    meta: {
      lastEditedAt: draft.lastEditedAt,
      blockUpdated: draft.blockUpdated,
      lastPublishedAt: latest?.publishedAt?.toISOString?.() || null,
      lastPublishedBy: latest?.publishedBy || null,
      publicationId: latest?.id || null,
      hasUnpublishedChanges: pending,
    },
  };
}

/* -------------------------------------------------------------- */
/* Writes                                                         */
/* -------------------------------------------------------------- */

export async function saveBlock(key: string, data: any, by: string) {
  if (!BLOCK_KEYS.includes(key)) throw new HttpError(404, "Unknown content block");
  await ensureSeeded();
  await db
    .insert(contentBlocks)
    .values({ key, data, updatedAt: now(), updatedBy: by })
    .onConflictDoUpdate({ target: contentBlocks.key, set: { data, updatedAt: now(), updatedBy: by } });
}

export async function saveSections(list: any[]) {
  await ensureSeeded();
  const keys = list.map((s) => s.key);
  // Keep sections the client did not send at the end, in their current order.
  const existing = await db.select().from(pageSections).orderBy(asc(pageSections.sortOrder));
  const rest = existing.filter((r: any) => !keys.includes(r.key));
  await db.transaction(async (tx: any) => {
    let i = 0;
    for (const s of list) {
      const values = { ...s, sortOrder: i++, updatedAt: now() };
      await tx.insert(pageSections).values(values).onConflictDoUpdate({ target: pageSections.key, set: values });
    }
    for (const r of rest) await tx.update(pageSections).set({ sortOrder: i++ }).where(eq(pageSections.key, r.key));
  });
}

export async function saveSection(section: any) {
  await ensureSeeded();
  const [current] = await db.select().from(pageSections).where(eq(pageSections.key, section.key));
  const sortOrder = current?.sortOrder ?? SECTION_KEYS.indexOf(section.key);
  const values = { ...section, sortOrder, updatedAt: now() };
  await db.insert(pageSections).values(values).onConflictDoUpdate({ target: pageSections.key, set: values });
}

async function assertSlugFree(slug: string, exceptId?: string) {
  const [row] = await db.select({ id: projects.id }).from(projects).where(eq(projects.slug, slug));
  if (row && row.id !== exceptId) throw new HttpError(409, `Another project already uses the address “${slug}”. Choose a different URL slug.`);
}

async function writeProjectSections(tx: any, projectId: string, list: any[]) {
  await tx.delete(projectSections).where(eq(projectSections.projectId, projectId));
  if (!list.length) return;
  await tx.insert(projectSections).values(
    list.map((s, i) => ({
      id: validId(s.id),
      projectId,
      kind: s.kind,
      heading: s.heading,
      body: s.body,
      images: s.images,
      enabled: s.enabled,
      sortOrder: i,
    })),
  );
}

const projectColumns = (p: any) => ({
  slug: p.slug,
  title: p.title,
  brand: p.brand,
  category: p.category,
  projectType: p.projectType,
  year: p.year,
  summary: p.summary,
  role: p.role,
  disclosure: p.disclosure,
  coverImage: p.coverImage,
  coverAlt: p.coverAlt,
  coverTone: p.coverTone,
  coverTitle: p.coverTitle,
  tags: p.tags,
  links: p.links,
  status: p.status,
  listed: p.listed,
});

export async function createProject(p: any) {
  await ensureSeeded();
  await assertSlugFree(p.slug);
  const id = newId();
  const [{ max }] = await db.select({ max: sql<number>`coalesce(max(${projects.sortOrder}), -1)` }).from(projects);
  await db.transaction(async (tx: any) => {
    await tx.insert(projects).values({ id, ...projectColumns(p), sortOrder: Number(max) + 1 });
    await writeProjectSections(tx, id, p.sections);
  });
  return id;
}

export async function updateProject(id: string, p: any) {
  const [row] = await db.select({ id: projects.id }).from(projects).where(eq(projects.id, id));
  if (!row) throw new HttpError(404, "Project not found. It may have been deleted.");
  await assertSlugFree(p.slug, id);
  await db.transaction(async (tx: any) => {
    await tx.update(projects).set({ ...projectColumns(p), updatedAt: now() }).where(eq(projects.id, id));
    await writeProjectSections(tx, id, p.sections);
  });
}

export async function setProjectStatus(id: string, status: "draft" | "published") {
  const res = await db.update(projects).set({ status, updatedAt: now() }).where(eq(projects.id, id)).returning({ id: projects.id });
  if (!res.length) throw new HttpError(404, "Project not found");
}

export async function deleteProject(id: string) {
  const res = await db.delete(projects).where(eq(projects.id, id)).returning({ id: projects.id });
  if (!res.length) throw new HttpError(404, "Project not found");
}

export async function reorderProjects(ids: string[]) {
  await db.transaction(async (tx: any) => {
    let i = 0;
    for (const id of ids) await tx.update(projects).set({ sortOrder: i++ }).where(eq(projects.id, id));
  });
}

export async function replaceExperience(items: any[]) {
  await ensureSeeded();
  await db.transaction(async (tx: any) => {
    await tx.delete(experiences);
    if (items.length) await tx.insert(experiences).values(items.map((x, i) => ({ ...x, id: validId(x.id), sortOrder: i, updatedAt: now() })));
  });
}

export async function replaceApproach(items: any[]) {
  await ensureSeeded();
  await db.transaction(async (tx: any) => {
    await tx.delete(approachSteps);
    if (items.length) await tx.insert(approachSteps).values(items.map((x, i) => ({ ...x, id: validId(x.id), sortOrder: i, updatedAt: now() })));
  });
}

async function writeSkills(tx: any, groups: any[]) {
  await tx.delete(skills);
  await tx.delete(skillGroups);
  let gi = 0;
  for (const g of groups) {
    const groupId = validId(g.id);
    await tx.insert(skillGroups).values({ id: groupId, title: g.title, description: g.description, enabled: g.enabled, sortOrder: gi++, updatedAt: now() });
    if (g.items.length)
      await tx.insert(skills).values(g.items.map((s: any, i: number) => ({ id: validId(s.id), groupId, name: s.name, description: s.description, sortOrder: i })));
  }
}

export async function replaceSkills(groups: any[]) {
  await ensureSeeded();
  await db.transaction(async (tx: any) => writeSkills(tx, groups));
}

/** Replaces the whole draft with a document (seed, backup restore, version restore). */
async function writeDocument(tx: any, doc: any, by: string) {
  await tx.delete(projectSections);
  await tx.delete(projects);
  await tx.delete(experiences);
  await tx.delete(approachSteps);
  await tx.delete(contentBlocks);
  await tx.delete(pageSections);

  for (const key of BLOCK_KEYS) {
    await tx.insert(contentBlocks).values({ key, data: doc[key] || (DEFAULT_CONTENT as any)[key], updatedAt: now(), updatedBy: by });
  }
  const sections = doc.sections?.length ? doc.sections : DEFAULT_CONTENT.sections;
  await tx.insert(pageSections).values(
    sections.map((s: any, i: number) => ({
      key: s.key,
      enabled: s.enabled !== false,
      showInNav: s.showInNav !== false,
      navLabel: s.navLabel || "",
      kicker: s.kicker || "",
      eyebrow: s.eyebrow || "",
      heading: s.heading || "",
      intro: s.intro || "",
      note: s.note || "",
      sortOrder: i,
      updatedAt: now(),
    })),
  );
  let pi = 0;
  const usedSlugs = new Set<string>();
  for (const p of doc.projects || []) {
    if (usedSlugs.has(p.slug)) continue;
    usedSlugs.add(p.slug);
    const id = validId(p.id);
    await tx.insert(projects).values({
      id,
      ...projectColumns({ tags: [], links: [], status: "draft", listed: true, ...p }),
      sortOrder: pi++,
    });
    await writeProjectSections(tx, id, p.sections || []);
  }
  if (doc.experience?.length)
    await tx.insert(experiences).values(doc.experience.map((x: any, i: number) => ({ ...stripMeta(x), id: validId(x.id), enabled: x.enabled !== false, sortOrder: i, updatedAt: now() })));
  if (doc.approach?.length)
    await tx.insert(approachSteps).values(doc.approach.map((x: any, i: number) => ({ ...stripMeta(x), id: validId(x.id), enabled: x.enabled !== false, sortOrder: i, updatedAt: now() })));
  await writeSkills(
    tx,
    (doc.skills || []).map((g: any) => ({ ...g, enabled: g.enabled !== false, description: g.description || "", items: (g.items || []).map((s: any) => ({ description: "", ...s })) })),
  );
}

const stripMeta = (x: any) => {
  const { sortOrder, updatedAt, createdAt, ...rest } = x;
  return rest;
};

export async function importDocument(doc: any, by: string) {
  await db.transaction(async (tx: any) => {
    await tx.execute(sql`select pg_advisory_xact_lock(424242)`);
    await writeDocument(tx, doc, by);
  });
  seeded = true;
}

/* -------------------------------------------------------------- */
/* Publishing                                                     */
/* -------------------------------------------------------------- */

export async function publish(by: string, note: string) {
  const { content } = await getDraft();
  const doc = toPublicDocument(content);
  const [row] = await db.insert(publications).values({ content: doc, note, publishedBy: by }).returning();
  return row;
}

export async function listPublications(limit = 30) {
  return db
    .select({ id: publications.id, note: publications.note, publishedBy: publications.publishedBy, publishedAt: publications.publishedAt })
    .from(publications)
    .orderBy(desc(publications.id))
    .limit(limit);
}

export async function getPublication(id: number) {
  const [row] = await db.select().from(publications).where(eq(publications.id, id));
  if (!row) throw new HttpError(404, "Version not found");
  return row;
}

/** Restores a published version into the draft so it can be reviewed and republished. */
export async function restorePublication(id: number, by: string) {
  const row = await getPublication(id);
  const doc: any = row.content;
  const restored = {
    ...doc,
    sections: (doc.sections || []).map((s: any) => ({ ...s, enabled: true })),
    projects: (doc.projects || []).map((p: any) => ({ ...p, status: "published", sections: (p.sections || []).map((x: any) => ({ ...x, enabled: true })) })),
  };
  // Sections that were hidden at the time are kept, but switched off.
  const present = new Set(restored.sections.map((s: any) => s.key));
  const current = (await getDraft()).content;
  for (const s of current.sections) if (!present.has(s.key)) restored.sections.push({ ...s, enabled: false });
  for (const key of ["approach", "experience", "skills"]) if (!doc[key]?.length) restored[key] = (current as any)[key];
  if (!doc.about || !Object.keys(doc.about).length) restored.about = current.about;
  await importDocument(restored, by);
}

/* -------------------------------------------------------------- */
/* Media                                                          */
/* -------------------------------------------------------------- */

export async function listMedia() {
  return db.select().from(media).orderBy(desc(media.createdAt));
}

export async function getMedia(id: string) {
  const [row] = await db.select().from(media).where(eq(media.id, id));
  if (!row) throw new HttpError(404, "File not found");
  return row;
}

export async function insertMedia(values: any) {
  const [row] = await db.insert(media).values({ id: newId(), ...values }).returning();
  return row;
}

export async function updateMedia(id: string, values: any) {
  const [row] = await db.update(media).set({ ...values, updatedAt: now() }).where(eq(media.id, id)).returning();
  if (!row) throw new HttpError(404, "File not found");
  return row;
}

export async function deleteMediaRow(id: string) {
  await db.delete(media).where(eq(media.id, id));
}

/** Where a media URL is referenced in the draft and the live site. */
export async function mediaUsage(url: string) {
  const { content } = await getDraft();
  const latest = await getLatestPublication();
  const inDraft = JSON.stringify(content).includes(url);
  const inLive = latest ? JSON.stringify(latest.content).includes(url) : false;
  return { inDraft, inLive };
}
