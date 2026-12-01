import type { Config, Context } from "@netlify/functions";
import { mediaStore, mediaTag } from "../../server/media.js";

const TYPES: Record<string, string> = {
  jpg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", avif: "image/avif", pdf: "application/pdf",
};

/** Serves uploaded files from Netlify Blobs. Keys are random and unguessable. */
export default async (req: Request, context: Context) => {
  const key = context.params.key || "";
  const match = /^[a-z0-9]{8,40}\.(jpg|png|webp|gif|avif|pdf)$/.exec(key);
  if (!match) return new Response("Not found", { status: 404 });
  const data = await mediaStore(context.deploy?.context || "production").get(key, { type: "arrayBuffer" });
  if (!data) return new Response("Not found", { status: 404, headers: { "cache-control": "no-store" } });
  const isPdf = match[1] === "pdf";
  return new Response(data, {
    headers: {
      "content-type": TYPES[match[1]],
      "content-length": String(data.byteLength),
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      "content-disposition": isPdf ? `inline; filename="resume.pdf"` : "inline",
      "cache-control": "public, max-age=600",
      "netlify-cdn-cache-control": "public, max-age=31536000, durable",
      "netlify-cache-tag": mediaTag(key),
    },
  });
};

export const config: Config = { path: "/media/:key", method: ["GET", "HEAD"] };
