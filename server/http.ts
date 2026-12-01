import { getUser } from "@netlify/identity";
import { HttpError } from "./validate.js";

export const json = (data: unknown, init: ResponseInit = {}) =>
  new Response(JSON.stringify(data), {
    ...init,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...(init.headers || {}) },
  });

export const errorResponse = (error: unknown) => {
  if (error instanceof HttpError) return json({ error: error.message }, { status: error.status });
  console.error(error);
  const message = error instanceof Error ? error.message : String(error);
  const missingDb = /NETLIFY_DB|database|connection string|ECONNREFUSED/i.test(message);
  return json(
    {
      error: missingDb
        ? "The content database is not reachable. Check that Netlify Database is enabled for this project and that migrations have been applied."
        : "Something went wrong on the server. Please try again.",
    },
    { status: missingDb ? 503 : 500 },
  );
};

export type AdminUser = { id: string; email: string; name?: string; roles: string[] };

/**
 * Every admin request must come from a signed-in Netlify Identity user whose
 * server-controlled app_metadata.roles includes "admin". The token is verified
 * by the Identity service; roles cannot be set by the user themselves.
 */
export async function requireAdmin(req: Request): Promise<AdminUser> {
  if (req.method !== "GET" && req.method !== "HEAD") assertSameOrigin(req);
  const user: any = await getUser();
  if (!user) throw new HttpError(401, "Please sign in to continue.");
  const roles: string[] = user.roles || user.appMetadata?.roles || [];
  if (!roles.includes("admin")) {
    throw new HttpError(403, "This account is signed in but does not have the admin role. Ask the site owner to add the “admin” role to it in Netlify Identity.");
  }
  return { id: user.id, email: user.email, name: user.name, roles };
}

/** CSRF protection for state-changing requests. */
function assertSameOrigin(req: Request) {
  if (req.headers.get("x-cms-request") !== "1") throw new HttpError(403, "Request blocked: missing CMS header.");
  const origin = req.headers.get("origin");
  if (origin) {
    const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || new URL(req.url).host;
    if (new URL(origin).host !== host) throw new HttpError(403, "Request blocked: cross-site requests are not allowed.");
  }
}

export async function readJson(req: Request) {
  const type = req.headers.get("content-type") || "";
  if (!type.includes("application/json")) throw new HttpError(415, "Expected a JSON request body.");
  const length = Number(req.headers.get("content-length") || 0);
  if (length > 2_000_000) throw new HttpError(413, "This request is too large.");
  try {
    return await req.json();
  } catch {
    throw new HttpError(400, "The request body is not valid JSON.");
  }
}
