# Le Minh Hung Portfolio CMS — implementation plan

## Source foundations retained from the interrupted Agent run

- [x] Original static portfolio preserved under `legacy/original-static-site/`.
- [x] Database schema and initial Drizzle migration.
- [x] Shared content model and seed content.
- [x] Server validation and content repository.
- [x] Netlify Functions for public content, admin API and media.
- [x] Netlify Identity admin role verification in server-side requests.
- [x] Netlify Blobs media store.

## Frontend completed in this source revision

- [x] Vite root entry and public site renderer for the portfolio data model.
- [x] Section visibility and ordering on public site.
- [x] Public project cards and direct `/work/:slug` case-study pages.
- [x] Draft preview mode in the same browser.
- [x] Admin login / invite acceptance flow using `@netlify/identity`.
- [x] Admin content editors for homepage, about, projects, experience, planning approach, skills, page sections and theme/settings.
- [x] Media upload/management UI.
- [x] Publish history, restore to draft, JSON export and import UI.
- [x] Vite production build configuration and Netlify routing.

## Remaining external setup and verification

- [ ] Run `npm ci` and `npm run build` in an environment with registry access.
- [ ] Connect the full source to the existing Netlify site and deploy once.
- [ ] Enable/provision Netlify Database and confirm migration applied.
- [ ] Enable Netlify Identity, invite the site owner and assign `admin` role.
- [ ] Test sign-in, server-side admin denial, draft privacy, saving, publish cache refresh and media uploads.
- [ ] Review real employment dates, LinkedIn URL, resume PDF and project imagery before public publication.

A code deployment is needed to ship this application revision. After the CMS is configured, ordinary content edits and publications do not require another deployment.
