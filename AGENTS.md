# Project instructions

Read `PLAN.md`, `README.md` and `docs/NETLIFY_CMS_SETUP.md` before changing this project.

Architecture: Vite frontend, Netlify Functions, Netlify Database (PostgreSQL + Drizzle), Netlify Identity, Netlify Blobs. The original static portfolio is retained in `legacy/original-static-site/`.

Routes:
- Public homepage: `/`
- Public case studies: `/work/:slug`
- Admin: `/admin/`
- Public content API: `/api/content`
- Admin API: `/api/admin/*`
- Media: `/media/:key`

Data model: `shared/model.js` and `db/schema.ts`. Seed content comes from the supplied portfolio source. Do not invent dates, results, responsibilities or client work. Academic/research/graduation work must retain its disclosure.

Publishing: admin edits working draft tables. `/api/content` returns only the newest immutable row in `publications`. Publish inserts a snapshot and purges the public cache. Content edits must not trigger a production deploy.

Security: every admin API operation must use `requireAdmin()` and the server-verified Netlify Identity `admin` role. Never expose database or privileged service credentials in browser code. Keep registrations invite-only.

Database migrations: edit `db/schema.ts`, generate a NEW migration under `netlify/database/migrations/`, and never rewrite a migration that has already been applied. Do not use `drizzle-kit push` against the hosted Netlify Database.
