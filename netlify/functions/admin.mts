import type { Config, Context } from "@netlify/functions";
import { purgeCache } from "@netlify/cache";
import { errorResponse, json, readJson, requireAdmin, type AdminUser } from "../../server/http.js";
import { mediaStore, mediaTag, mediaUrl, readUpload } from "../../server/media.js";
import * as repo from "../../server/repo.js";
import {
  HttpError,
  approachListSchema,
  blockSchemas,
  documentSchema,
  experienceListSchema,
  mediaMetaSchema,
  parse,
  projectSchema,
  publishSchema,
  sectionSchema,
  sectionsSchema,
  skillsSchema,
} from "../../server/validate.js";

const CONTENT_CACHE_TAG = "portfolio-content";

async function purge(tags: string[]) {
  try {
    await purgeCache({ tags });
    return true;
  } catch (error) {
    // Local development has no CDN cache to purge.
    console.warn("Cache purge skipped:", (error as Error).message);
    return false;
  }
}

type Handler = (ctx: { req: Request; params: string[]; user: AdminUser; deployContext: string }) => Promise<Response>;
type Route = [method: string, pattern: RegExp, handler: Handler];

const ok = (data: Record<string, unknown> = {}) => json({ ok: true, ...data });

const routes: Route[] = [
  ["GET", /^me$/, async ({ user }) => json({ user })],

  ["GET", /^draft$/, async () => json(await repo.getDraftWithMeta())],

  [
    "PUT",
    /^blocks\/(settings|theme|hero|about)$/,
    async ({ req, params, user }) => {
      const body = await readJson(req);
      const data = parse(blockSchemas[params[0]], body.data);
      await repo.saveBlock(params[0], data, user.email);
      return ok({ data });
    },
  ],

  [
    "PUT",
    /^sections$/,
    async ({ req }) => {
      const { sections } = parse(sectionsSchema, await readJson(req));
      await repo.saveSections(sections);
      return ok();
    },
  ],

  [
    "PUT",
    /^sections\/([a-z]+)$/,
    async ({ req, params }) => {
      const body = await readJson(req);
      const section = parse(sectionSchema, { ...body.section, key: params[0] });
      await repo.saveSection(section);
      return ok();
    },
  ],

  [
    "POST",
    /^projects$/,
    async ({ req }) => {
      const project = parse(projectSchema, (await readJson(req)).project);
      const id = await repo.createProject(project);
      return ok({ id });
    },
  ],

  [
    "POST",
    /^projects\/reorder$/,
    async ({ req }) => {
      const body = await readJson(req);
      const ids = Array.isArray(body.ids) ? body.ids.filter((x: unknown) => typeof x === "string").slice(0, 200) : [];
      await repo.reorderProjects(ids);
      return ok();
    },
  ],

  [
    "PUT",
    /^projects\/([A-Za-z0-9_-]+)$/,
    async ({ req, params }) => {
      const project = parse(projectSchema, (await readJson(req)).project);
      await repo.updateProject(params[0], project);
      return ok({ id: params[0] });
    },
  ],

  [
    "POST",
    /^projects\/([A-Za-z0-9_-]+)\/status$/,
    async ({ req, params }) => {
      const { status } = await readJson(req);
      if (status !== "draft" && status !== "published") throw new HttpError(422, "Status must be draft or published");
      await repo.setProjectStatus(params[0], status);
      return ok();
    },
  ],

  [
    "DELETE",
    /^projects\/([A-Za-z0-9_-]+)$/,
    async ({ params }) => {
      await repo.deleteProject(params[0]);
      return ok();
    },
  ],

  [
    "PUT",
    /^experience$/,
    async ({ req }) => {
      const { items } = parse(experienceListSchema, await readJson(req));
      await repo.replaceExperience(items);
      return ok();
    },
  ],

  [
    "PUT",
    /^approach$/,
    async ({ req }) => {
      const { items } = parse(approachListSchema, await readJson(req));
      await repo.replaceApproach(items);
      return ok();
    },
  ],

  [
    "PUT",
    /^skills$/,
    async ({ req }) => {
      const { groups } = parse(skillsSchema, await readJson(req));
      await repo.replaceSkills(groups);
      return ok();
    },
  ],

  [
    "POST",
    /^publish$/,
    async ({ req, user }) => {
      const { note } = parse(publishSchema, await readJson(req));
      const row = await repo.publish(user.email, note);
      const purged = await purge([CONTENT_CACHE_TAG]);
      return ok({ publicationId: row.id, publishedAt: row.publishedAt, purged });
    },
  ],

  ["GET", /^publications$/, async () => json({ publications: await repo.listPublications() })],

  [
    "POST",
    /^publications\/(\d+)\/restore$/,
    async ({ params, user }) => {
      await repo.restorePublication(Number(params[0]), user.email);
      return ok();
    },
  ],

  [
    "GET",
    /^export$/,
    async () => {
      const { content } = await repo.getDraft();
      return json(
        { format: "le-minh-hung-portfolio-backup", version: 1, exportedAt: new Date().toISOString(), content },
        { headers: { "content-disposition": `attachment; filename="portfolio-backup-${new Date().toISOString().slice(0, 10)}.json"` } },
      );
    },
  ],

  [
    "POST",
    /^import$/,
    async ({ req, user }) => {
      const body = await readJson(req);
      const content = parse(documentSchema, body.content ?? body);
      await repo.importDocument(content, user.email);
      return ok();
    },
  ],

  [
    "GET",
    /^media$/,
    async () => {
      const rows = await repo.listMedia();
      return json({ media: rows.map((m: any) => ({ ...m, url: mediaUrl(m.blobKey) })) });
    },
  ],

  [
    "POST",
    /^media$/,
    async ({ req, user }) => {
      const form = await req.formData();
      const upload = await readUpload(form.get("file"));
      const meta = parse(mediaMetaSchema, { alt: form.get("alt") || "", width: form.get("width") || undefined, height: form.get("height") || undefined });
      const blobKey = `${crypto.randomUUID().replace(/-/g, "")}.${upload.ext}`;
      await mediaStore(deployContext).set(blobKey, upload.bytes.buffer as ArrayBuffer);
      const row = await repo.insertMedia({
        blobKey,
        filename: upload.filename,
        contentType: upload.contentType,
        size: upload.size,
        kind: upload.kind,
        alt: meta.alt,
        width: meta.width ?? null,
        height: meta.height ?? null,
        uploadedBy: user.email,
      });
      return ok({ media: { ...row, url: mediaUrl(blobKey) } });
    },
  ],

  [
    "GET",
    /^media\/([A-Za-z0-9_-]+)\/usage$/,
    async ({ params }) => {
      const row = await repo.getMedia(params[0]);
      return json(await repo.mediaUsage(mediaUrl(row.blobKey)));
    },
  ],

  [
    "PUT",
    /^media\/([A-Za-z0-9_-]+)$/,
    async ({ req, params }) => {
      const row = await repo.getMedia(params[0]);
      const type = req.headers.get("content-type") || "";
      if (type.includes("multipart/form-data")) {
        // Replace the file but keep its address, so every page using it updates.
        const form = await req.formData();
        const upload = await readUpload(form.get("file"));
        const currentExt = row.blobKey.split(".").pop();
        if (upload.ext !== currentExt) {
          throw new HttpError(415, `Replace this file with another .${currentExt} file so its address stays the same. To use a different format, upload it as a new file.`);
        }
        const meta = parse(mediaMetaSchema, { alt: form.get("alt") ?? row.alt, width: form.get("width") || undefined, height: form.get("height") || undefined });
        await mediaStore(deployContext).set(row.blobKey, upload.bytes.buffer as ArrayBuffer);
        const updated = await repo.updateMedia(row.id, {
          filename: upload.filename,
          contentType: upload.contentType,
          size: upload.size,
          alt: meta.alt,
          width: meta.width ?? null,
          height: meta.height ?? null,
          version: row.version + 1,
        });
        await purge([mediaTag(row.blobKey)]);
        return ok({ media: { ...updated, url: mediaUrl(row.blobKey) } });
      }
      const body = await readJson(req);
      const meta = parse(mediaMetaSchema, { alt: body.alt ?? row.alt });
      const updated = await repo.updateMedia(row.id, { alt: meta.alt });
      return ok({ media: { ...updated, url: mediaUrl(row.blobKey) } });
    },
  ],

  [
    "DELETE",
    /^media\/([A-Za-z0-9_-]+)$/,
    async ({ params }) => {
      const row = await repo.getMedia(params[0]);
      const usage = await repo.mediaUsage(mediaUrl(row.blobKey));
      if (usage.inDraft || usage.inLive) {
        throw new HttpError(409, "This media file is still referenced by draft or published content. Replace or remove those references before deleting it.");
      }
      await mediaStore(deployContext).delete(row.blobKey);
      await repo.deleteMediaRow(row.id);
      await purge([mediaTag(row.blobKey)]);
      return ok();
    },
  ],
];

export default async (req: Request, context: Context) => {
  try {
    const path = new URL(req.url).pathname.replace(/^\/api\/admin\/?/, "").replace(/\/+$/, "");
    const candidates = routes.filter(([, pattern]) => pattern.test(path));
    if (!candidates.length) return json({ error: "Not found" }, { status: 404 });
    const route = candidates.find(([method]) => method === req.method);
    if (!route) return json({ error: "Method not allowed" }, { status: 405 });
    const user = await requireAdmin(req);
    const params = (route[1].exec(path) || []).slice(1);
    return await route[2]({ req, params, user, deployContext: context.deploy?.context || "production" });
  } catch (error) {
    return errorResponse(error);
  }
};

export const config: Config = { path: ["/api/admin", "/api/admin/*"] };
