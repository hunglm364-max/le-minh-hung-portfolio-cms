/**
 * Input validation and sanitisation for every admin write.
 * All strings are trimmed, stripped of control characters and length-limited.
 * URLs are restricted to safe schemes. Unknown fields are dropped.
 */
import { z } from "zod";
import { BODY_FONTS, COVER_TONES, HEADING_FONTS, PROJECT_TYPES, SECTION_KEYS, SECTION_KINDS } from "../shared/model.js";

// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const clean = (v: string) => v.replace(/\r\n?/g, "\n").replace(CONTROL, "").trim();

const text = (max = 300) => z.string().max(max * 2).default("").transform(clean).pipe(z.string().max(max));
const longText = (max = 8000) => text(max);

const isSafeUrl = (v: string) =>
  v === "" || /^(https?:\/\/|mailto:|tel:)/i.test(v) || v.startsWith("#") || (v.startsWith("/") && !v.startsWith("//"));
const url = () => text(1000).refine(isSafeUrl, { message: "Links must start with https://, mailto:, tel:, # or /" });
const imageUrl = () =>
  text(1000).refine((v) => v === "" || /^https:\/\//i.test(v) || /^\/(media|images|assets)\//.test(v), {
    message: "Images must be uploaded to the media library or use an https:// address",
  });
const hex = () => z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "Use a 6-digit hex colour such as #c45d3e");
const id = () => z.string().trim().max(80).regex(/^[A-Za-z0-9_-]*$/).optional();
const bool = (def = true) => z.boolean().default(def);
const list = <T extends z.ZodTypeAny>(item: T, max = 50) => z.array(item).max(max).default([]);
const tagList = () => list(text(60), 20).transform((tags) => tags.filter(Boolean));

const cta = z.object({ label: text(60), href: url() }).default({ label: "", href: "" });
const link = z.object({ label: text(80), url: url() });

export const settingsSchema = z.object({
  siteTitle: text(120),
  metaDescription: text(300),
  name: text(80).refine((v) => v.length > 0, "Name is required"),
  monogram: text(4),
  location: text(120),
  email: text(160).refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Enter a valid email address"),
  phone: text(40),
  linkedin: url().refine((v) => v === "" || /^https:\/\//i.test(v), "LinkedIn must be an https:// link"),
  resumeUrl: url(),
  resumeLabel: text(60),
  availability: text(160),
  footerNote: text(160),
  ogImage: imageUrl(),
  extraLinks: list(link, 10),
});

export const themeSchema = z.object({
  accent: hex(),
  paper: hex(),
  ink: hex(),
  surface: hex(),
  headingFont: z.enum(HEADING_FONTS as [string, ...string[]]),
  bodyFont: z.enum(BODY_FONTS as [string, ...string[]]),
});

export const heroSchema = z.object({
  eyebrow: text(120),
  role: text(200),
  headline: text(200).refine((v) => v.length > 0, "Headline is required"),
  intro: text(700),
  primaryCta: cta,
  secondaryCta: cta,
  contactCta: cta,
  image: imageUrl(),
  imageAlt: text(200),
  footerTagline: text(160),
});

export const aboutSchema = z.object({
  body: longText(5000),
  positioning: text(400),
  targetRoles: tagList(),
  interests: tagList(),
  facts: list(z.object({ label: text(60), value: text(240) }), 12),
  image: imageUrl(),
  imageAlt: text(200),
});

export const blockSchemas: Record<string, z.ZodTypeAny> = {
  settings: settingsSchema,
  theme: themeSchema,
  hero: heroSchema,
  about: aboutSchema,
};

export const sectionSchema = z.object({
  key: z.enum(SECTION_KEYS as [string, ...string[]]),
  enabled: bool(),
  showInNav: bool(),
  navLabel: text(40),
  kicker: text(80),
  eyebrow: text(120),
  heading: text(200),
  intro: text(800),
  note: text(600),
});
export const sectionsSchema = z.object({ sections: z.array(sectionSchema).max(SECTION_KEYS.length) });

const imageItem = z.object({ url: imageUrl(), alt: text(200), caption: text(240) });

export const projectSectionSchema = z.object({
  id: id(),
  kind: z.enum(SECTION_KINDS.map((k) => k.value) as [string, ...string[]]).default("custom"),
  heading: text(120),
  body: longText(8000),
  images: list(imageItem, 24).transform((imgs) => imgs.filter((i) => i.url)),
  enabled: bool(),
});

export const projectSchema = z.object({
  slug: text(80)
    .transform((v) => v.toLowerCase())
    .refine((v) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v), "Use lowercase letters, numbers and hyphens only"),
  title: text(160).refine((v) => v.length > 0, "Title is required"),
  brand: text(160),
  category: text(80),
  projectType: z.enum(PROJECT_TYPES.map((t) => t.value) as [string, ...string[]]).default("academic"),
  year: text(20),
  summary: text(600),
  role: text(200),
  disclosure: text(600),
  coverImage: imageUrl(),
  coverAlt: text(200),
  coverTone: z.enum(COVER_TONES.map((t) => t.value) as [string, ...string[]]).default("sand"),
  coverTitle: text(40),
  tags: tagList(),
  links: list(link, 10),
  status: z.enum(["draft", "published"]).default("draft"),
  listed: bool(),
  sections: list(projectSectionSchema, 30),
});

export const experienceListSchema = z.object({
  items: list(
    z.object({
      id: id(),
      role: text(160).refine((v) => v.length > 0, "Each entry needs a role"),
      organisation: text(160),
      period: text(60),
      employmentType: text(60),
      category: text(60),
      location: text(120),
      description: longText(2000),
      enabled: bool(),
    }),
    40,
  ),
});

export const approachListSchema = z.object({
  items: list(
    z.object({
      id: id(),
      title: text(120).refine((v) => v.length > 0, "Each step needs a title"),
      prompt: text(160),
      description: text(800),
      enabled: bool(),
    }),
    12,
  ),
});

export const skillsSchema = z.object({
  groups: list(
    z.object({
      id: id(),
      title: text(120).refine((v) => v.length > 0, "Each group needs a title"),
      description: text(400),
      enabled: bool(),
      items: list(z.object({ id: id(), name: text(120), description: text(240) }), 40).transform((items) =>
        items.filter((i) => i.name),
      ),
    }),
    16,
  ),
});

export const publishSchema = z.object({ note: text(200) });

export const documentSchema = z.object({
  settings: settingsSchema,
  theme: themeSchema,
  hero: heroSchema,
  about: aboutSchema,
  sections: z.array(sectionSchema).max(SECTION_KEYS.length),
  approach: approachListSchema.shape.items,
  projects: list(projectSchema.extend({ id: id() }), 60),
  experience: experienceListSchema.shape.items,
  skills: skillsSchema.shape.groups,
});

export const mediaMetaSchema = z.object({
  alt: text(200),
  width: z.coerce.number().int().min(1).max(20000).optional().catch(undefined),
  height: z.coerce.number().int().min(1).max(20000).optional().catch(undefined),
});

export function parse<T extends z.ZodTypeAny>(schema: T, input: unknown): z.infer<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    const issue = result.error.issues[0];
    const where = issue?.path?.length ? ` (${issue.path.join(" › ")})` : "";
    throw new HttpError(422, `${issue?.message || "Invalid input"}${where}`);
  }
  return result.data;
}

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
