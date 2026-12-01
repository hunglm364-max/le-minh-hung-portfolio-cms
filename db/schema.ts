/**
 * Portfolio CMS schema (Netlify Database / Postgres).
 *
 * Editing model:
 *  - The tables below hold the WORKING DRAFT that the admin edits.
 *  - `publications` holds immutable snapshots of the whole public site.
 *    The newest row is what visitors see. Publishing = assemble the draft
 *    tables into one JSON document (only published projects, only enabled
 *    items) and insert it here. Older rows are kept as history / rollback.
 *
 * Visitors never read these tables directly. All access goes through
 * Netlify Functions: the public endpoint only reads `publications`, and
 * every other operation requires a Netlify Identity user with the `admin` role.
 */
import { pgTable, text, integer, boolean, timestamp, jsonb, serial, index } from "drizzle-orm/pg-core";

const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

/** Singleton content blocks: settings, theme, hero, about. One row per key. */
export const contentBlocks = pgTable("content_blocks", {
  key: text().primaryKey(),
  data: jsonb().notNull(),
  updatedAt: updatedAt(),
  updatedBy: text("updated_by"),
});

/** Public page sections: order, visibility, navigation label, heading and intro. */
export const pageSections = pgTable("page_sections", {
  key: text().primaryKey(),
  sortOrder: integer("sort_order").notNull().default(0),
  enabled: boolean().notNull().default(true),
  showInNav: boolean("show_in_nav").notNull().default(true),
  navLabel: text("nav_label").notNull().default(""),
  kicker: text().notNull().default(""),
  eyebrow: text().notNull().default(""),
  heading: text().notNull().default(""),
  intro: text().notNull().default(""),
  note: text().notNull().default(""),
  updatedAt: updatedAt(),
});

export const projects = pgTable(
  "projects",
  {
    id: text().primaryKey(),
    slug: text().notNull().unique(),
    title: text().notNull(),
    brand: text().notNull().default(""),
    category: text().notNull().default(""),
    projectType: text("project_type").notNull().default("academic"),
    year: text().notNull().default(""),
    summary: text().notNull().default(""),
    role: text().notNull().default(""),
    /** Context note shown on the case study (e.g. "Academic proposal, not launched"). Empty = default for the type. */
    disclosure: text().notNull().default(""),
    coverImage: text("cover_image").notNull().default(""),
    coverAlt: text("cover_alt").notNull().default(""),
    coverTone: text("cover_tone").notNull().default("sand"),
    coverTitle: text("cover_title").notNull().default(""),
    tags: jsonb().notNull().default([]),
    links: jsonb().notNull().default([]),
    /** 'draft' = never visible publicly. 'published' = included when the site is published. */
    status: text().notNull().default("draft"),
    /** Published projects can be unlisted: reachable by direct link but hidden from the Selected Work grid. */
    listed: boolean().notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("projects_sort_idx").on(t.sortOrder)],
);

/** Case-study sections belonging to a project (overview, insight, strategy...). */
export const projectSections = pgTable(
  "project_sections",
  {
    id: text().primaryKey(),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    kind: text().notNull().default("custom"),
    heading: text().notNull().default(""),
    body: text().notNull().default(""),
    images: jsonb().notNull().default([]),
    enabled: boolean().notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("project_sections_project_idx").on(t.projectId, t.sortOrder)],
);

export const experiences = pgTable("experiences", {
  id: text().primaryKey(),
  role: text().notNull(),
  organisation: text().notNull().default(""),
  period: text().notNull().default(""),
  employmentType: text("employment_type").notNull().default(""),
  category: text().notNull().default("Professional experience"),
  location: text().notNull().default(""),
  description: text().notNull().default(""),
  enabled: boolean().notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  updatedAt: updatedAt(),
});

export const approachSteps = pgTable("approach_steps", {
  id: text().primaryKey(),
  title: text().notNull(),
  description: text().notNull().default(""),
  prompt: text().notNull().default(""),
  enabled: boolean().notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  updatedAt: updatedAt(),
});

export const skillGroups = pgTable("skill_groups", {
  id: text().primaryKey(),
  title: text().notNull(),
  description: text().notNull().default(""),
  enabled: boolean().notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  updatedAt: updatedAt(),
});

export const skills = pgTable(
  "skills",
  {
    id: text().primaryKey(),
    groupId: text("group_id")
      .notNull()
      .references(() => skillGroups.id, { onDelete: "cascade" }),
    name: text().notNull(),
    description: text().notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("skills_group_idx").on(t.groupId, t.sortOrder)],
);

/** Uploaded files. The binary lives in Netlify Blobs under `blob_key`. */
export const media = pgTable("media", {
  id: text().primaryKey(),
  blobKey: text("blob_key").notNull().unique(),
  filename: text().notNull(),
  contentType: text("content_type").notNull(),
  size: integer().notNull(),
  width: integer(),
  height: integer(),
  alt: text().notNull().default(""),
  kind: text().notNull().default("image"),
  version: integer().notNull().default(1),
  uploadedBy: text("uploaded_by"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/** Immutable published snapshots. The newest row is live. */
export const publications = pgTable("publications", {
  id: serial().primaryKey(),
  content: jsonb().notNull(),
  note: text().notNull().default(""),
  publishedBy: text("published_by"),
  publishedAt: timestamp("published_at", { withTimezone: true }).notNull().defaultNow(),
});
