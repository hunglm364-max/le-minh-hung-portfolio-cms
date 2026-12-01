/**
 * Converts the admin's working draft into the document the public site renders.
 * Used by the server when publishing and by the admin when previewing.
 *
 * Anything that is not meant to be public is removed here: draft projects,
 * disabled sections/items, and content belonging to hidden page sections.
 */
import { DEFAULT_THEME, PROJECT_TYPES, SECTION_KEYS } from "./model.js";

const omit = (obj, keys) => Object.fromEntries(Object.entries(obj || {}).filter(([k]) => !keys.includes(k)));

export function toPublicDocument(draft, { includeDrafts = false } = {}) {
  const sections = (draft.sections || [])
    .filter((section) => SECTION_KEYS.includes(section.key) && section.enabled !== false)
    .map((section) => omit(section, ["enabled", "updatedAt", "sortOrder"]));
  const on = (key) => sections.some((section) => section.key === key);

  const projects = on("work")
    ? (draft.projects || [])
        .filter((p) => includeDrafts || p.status === "published")
        .map((p) => ({
          ...omit(p, ["createdAt", "updatedAt", "sortOrder", ...(includeDrafts ? [] : ["status"])]),
          disclosure: p.disclosure || PROJECT_TYPES.find((type) => type.value === p.projectType)?.disclosure || "",
          sections: (p.sections || []).filter((x) => x.enabled !== false && (x.body || (x.images || []).length)).map((x) => omit(x, ["enabled", "sortOrder", "projectId"])),
        }))
    : [];

  return {
    schemaVersion: 1,
    settings: omit(draft.settings, ["updatedAt"]),
    theme: { ...DEFAULT_THEME, ...(draft.theme || {}) },
    hero: omit(draft.hero, ["updatedAt"]),
    about: on("about") ? omit(draft.about, ["updatedAt"]) : {},
    sections,
    approach: on("approach") ? (draft.approach || []).filter((x) => x.enabled !== false).map((x) => omit(x, ["enabled", "sortOrder", "updatedAt"])) : [],
    projects,
    experience: on("experience") ? (draft.experience || []).filter((x) => x.enabled !== false).map((x) => omit(x, ["enabled", "sortOrder", "updatedAt"])) : [],
    skills: on("capabilities")
      ? (draft.skills || [])
          .filter((g) => g.enabled !== false)
          .map((g) => ({ ...omit(g, ["enabled", "sortOrder", "updatedAt"]), items: (g.items || []).map((i) => omit(i, ["sortOrder", "groupId"])) }))
      : [],
  };
}

/** Deterministic JSON for change detection. */
export function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value)
      .sort()
      .filter((k) => value[k] !== undefined)
      .map((k) => `${JSON.stringify(k)}:${stableStringify(value[k])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}
