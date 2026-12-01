import type { Config } from "@netlify/functions";
import { getLatestPublication } from "../../server/repo.js";
import { toPublicDocument } from "../../shared/document.js";
import { DEFAULT_CONTENT } from "../../shared/model.js";

export const CONTENT_CACHE_TAG = "portfolio-content";

/**
 * Public, read-only endpoint. Returns ONLY the latest published snapshot.
 * Drafts never pass through here. Cached on Netlify's CDN and purged on publish.
 */
export default async (req: Request) => {
  if (req.method !== "GET" && req.method !== "HEAD") return new Response("Method not allowed", { status: 405 });
  const headers = {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "public, max-age=0, must-revalidate",
    "netlify-cdn-cache-control": "public, max-age=300, stale-while-revalidate=600, durable",
    "netlify-cache-tag": CONTENT_CACHE_TAG,
  };
  try {
    const latest = await getLatestPublication();
    if (latest) {
      return new Response(
        JSON.stringify({ source: "published", publishedAt: latest.publishedAt, content: latest.content }),
        { headers },
      );
    }
    // Nothing published yet: serve the built-in starter content.
    return new Response(JSON.stringify({ source: "default", publishedAt: null, content: toPublicDocument(DEFAULT_CONTENT) }), { headers });
  } catch (error) {
    console.error("content endpoint failed", error);
    return new Response(JSON.stringify({ error: "Content temporarily unavailable" }), {
      status: 503,
      headers: { "content-type": "application/json", "cache-control": "no-store" },
    });
  }
};

export const config: Config = { path: "/api/content", method: ["GET", "HEAD"] };
