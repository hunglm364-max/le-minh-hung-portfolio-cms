# Le Minh Hung — Strategic & Communication Planning Portfolio

A responsive, English-language portfolio with a separate private content management dashboard.

## What is included

- Public portfolio at `/` with the original editorial/minimalist visual direction.
- Project case-study pages at `/work/:slug`.
- Private content dashboard at `/admin/`.
- Netlify Functions for published content, admin operations and media delivery.
- Netlify Database (PostgreSQL) with a Drizzle schema and migration.
- Netlify Identity for administrator authentication and role checks.
- Netlify Blobs for uploaded images and the resume PDF (Production uses a persistent site-wide store; preview environments use isolated deploy stores).
- Draft editing, local preview, publication snapshots, version restore and JSON backup/restore.

## Important architecture behaviour

The public site reads only the latest published snapshot from `/api/content`. The admin API reads and writes the editable draft and requires a signed-in Netlify Identity user with the server-managed `admin` role. Drafts are not returned by the public endpoint.

Content publishing inserts a database snapshot and purges the public content cache. **Changing content does not require another Netlify deployment.** A new deployment is required when application code, styling, routes, dependencies or database schema migrations change.

The original static website is preserved under `legacy/original-static-site/` as a fallback/reference. The new deployment publishes the Vite build in `dist/`.

## Deployment method

This project uses Netlify Functions, Netlify Database migrations and Netlify Blobs. Do not upload the source ZIP as a manual drag-and-drop static deploy. Deploy the full source through a Git-connected Netlify project or the Netlify CLI so dependencies, functions and database migrations are built and deployed together.

### Git-connected deployment (recommended)

1. Upload/push the full project source to a Git repository.
2. Connect that repository to the existing Netlify project `implement-task-269b10`.
3. Ensure the production branch points to the project source.
4. Netlify reads `netlify.toml` and uses:
   - Build command: `npm run build`
   - Publish directory: `dist`
   - Functions directory: `netlify/functions`
   - Node version: `22`
5. Trigger one production deployment. The installed `@netlify/database` package and committed migration allow Netlify to provision/apply the database migration during deployment.

### CLI deployment

Use Node.js 22. From the project directory:

```bash
npm ci
npm install --global netlify-cli@26
netlify login
netlify link
netlify deploy --build --prod
```

Select/link the existing Netlify project when prompted. The deploy must include the full source tree, not only `dist/`, because Netlify needs the Functions and database migration files.

## One-time Netlify setup

See `docs/NETLIFY_CMS_SETUP.md` for the detailed setup guide. In brief:

1. Enable Netlify Database for this project (Data & Storage → Database) if it is not provisioned automatically during deployment.
2. Enable Netlify Identity (Project configuration → Identity).
3. Set registration to invite-only.
4. Invite your own email address.
5. Add the `admin` role to that Identity user in the Netlify Identity user details.
6. Accept the invite through `/admin/`, set a password and sign in. If the role was added after the account was already signed in, sign out and sign in again so the new role is reflected in the token.
7. Open `/admin/`, sign in, review the seeded content and publish the first snapshot.

Netlify Identity is not fully testable with ordinary `netlify dev` local preview. Use a Netlify Deploy Preview or the deployed site over HTTPS for the actual authentication flow.

## CMS usage

- **Save** buttons write to the working draft in the database.
- **Preview draft** stores a local preview copy in this browser and opens `/?preview=1` in a new tab. It does not publish.
- **Publish portfolio** writes a public snapshot and refreshes the content cache.
- **Media library** uploads JPG, PNG, WebP, AVIF, GIF or PDF files up to 4 MB each. The returned URL can be pasted into project or hero fields.
- **Export backup JSON** downloads the working draft. **Import backup JSON** replaces the working draft after confirmation.

## Data and accuracy notes

The default content comes from the supplied portfolio input. Academic projects and campaign proposals are labelled as academic/proposed work. The site must not present planned KPIs as actual results or invent dates, achievements or client work. Check all employment periods and personal links before publishing.

## Verification status

The source has been updated with the public renderer and admin interface. JavaScript syntax checks were run for the two frontend entry files. A full Vite build and live Netlify integration test could not be run in this environment because the package registry was not reachable. Run `npm ci` and the Netlify build/deploy in the connected environment before treating the CMS as production-ready.
