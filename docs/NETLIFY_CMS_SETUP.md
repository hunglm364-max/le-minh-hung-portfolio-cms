# One-time Netlify CMS Setup

This guide is for the existing Netlify project. It does not contain account passwords or API secrets.

## 1. Deploy the complete source once

Use a Git-connected Netlify project or Netlify CLI. This application includes Vite frontend code, Netlify Functions and a database migration. A drag-and-drop upload of only static HTML is not enough to deploy the CMS.

The project configuration is in `netlify.toml`:

- Build command: `npm run build`
- Publish directory: `dist`
- Functions directory: `netlify/functions`
- Node version: `22`

The first code deployment is a one-time application deployment. Later content edits are performed at `/admin/` and published through the database; they do not need another deployment.

## 2. Enable Netlify Database

1. Open the Netlify project.
2. Go to **Data & Storage → Database**.
3. If the project does not already have a database, choose **Create database**.
4. Keep the package `@netlify/database` in `package.json`.
5. Deploy the source containing `netlify/database/migrations/20261201080732_create_portfolio_cms_tables/migration.sql`.

Netlify Database applies committed migrations during the deploy lifecycle. Do not run `drizzle-kit push` or apply schema SQL manually against the hosted database. For schema changes, edit `db/schema.ts`, generate a new migration, and deploy it as a new migration file; never rewrite a migration that has already been applied.

**Billing note:** Netlify Database is available on credit-based plans and active database compute/bandwidth use credits. Check the project's current usage and plan before enabling it. Database storage itself is currently listed as free, but compute and bandwidth are not. See the current Netlify Database billing documentation.

## 3. Enable Netlify Identity

1. Open **Project configuration → Identity**.
2. Select **Enable Identity**.
3. Open registration preferences and set registration to **Invite only**. Do not allow public sign-ups for this private admin dashboard.
4. Invite the email address you will use as the portfolio administrator.
5. Open that user's detail page in Identity and assign the role `admin`.
6. Accept the invitation using the link sent by Netlify. The callback is handled by the `/admin/` page; it will ask you to choose a password.
7. Sign in at `https://YOUR-SITE.netlify.app/admin/`.

The server checks `user.roles` and blocks all admin API operations unless the signed-in user has the `admin` role. Role changes take effect on the user's next login or token refresh. If you assign the role after signing in, log out and sign in again.

Netlify Identity requires HTTPS. Use the deployed Netlify URL or an HTTPS custom domain.

## 4. First CMS login and initial publication

1. Open `/admin/`.
2. Sign in with the invited administrator account.
3. If you receive a 403 message, confirm the user has the `admin` role, then sign out and sign in again.
4. Review Homepage, About, Projects, Experience, Planning Approach, Capabilities and Settings.
5. Upload your own project cover images and resume PDF in Media Library.
6. Preview the draft.
7. Click **Publish portfolio** to create the first public database snapshot.

Until the first publication exists, `/api/content` returns the bundled starter content as a safe fallback.

## 5. How publishing works

- Editing and Save actions update working draft rows in Netlify Database.
- The public `/api/content` endpoint only returns the latest row from `publications`.
- Publish creates an immutable snapshot and purges the `portfolio-content` cache tag.
- Draft rows and unpublished projects are not exposed through the public API.
- Content publication does not trigger a build or deploy.

Deploy again only for code, style, route, dependency, or migration changes.

## 6. Netlify Blobs media

The media Function uses a site-wide Blobs store named `portfolio-media` in Production, so uploaded media persists across production deploys. Deploy Previews, branch deploys and local development use a deploy-specific store with the same name, keeping test uploads isolated from production. Media is delivered through `/media/:key`. The public media endpoint serves only random object keys; uploads and deletion are available only through the authenticated admin API. Netlify documents that site-wide `getStore()` data is shared across deploy contexts, while `getDeployStore()` isolates preview data; this implementation uses the appropriate store based on `context.deploy.context`.

Supported uploads: JPG, PNG, WebP, AVIF, GIF and PDF; maximum file size is 4 MB. SVG and HTML are intentionally rejected.

## 7. Testing checklist after deployment

- [ ] `/` loads the portfolio in English.
- [ ] `/work/sunplay-imc-campaign` loads a case study.
- [ ] `/admin/` displays the sign-in page when logged out.
- [ ] An unauthenticated request to `/api/admin/me` is rejected.
- [ ] A signed-in user without the `admin` role receives 403.
- [ ] The administrator can load the draft.
- [ ] The administrator can edit Homepage and About content.
- [ ] The administrator can create/edit/delete a project.
- [ ] Draft projects do not appear in the public endpoint.
- [ ] Media upload works and the URL opens.
- [ ] Preview shows the local draft in the same browser.
- [ ] Publish updates the public portfolio without a production redeploy.
- [ ] Import/export backup works.
- [ ] Mobile public layout and admin layout are usable.

## 8. Troubleshooting

**`/api/content` returns 503:** Check that the database exists and the migration has been applied. Check Function logs.

**`/admin/` says Identity is not configured:** Enable Identity in the Netlify project and make sure the latest deployment contains `@netlify/identity`.

**Login succeeds but admin API says 403:** Add the `admin` role to the Identity user, then log out and back in so the refreshed token includes the role.

**Media upload fails:** Check that the request is to the production/deploy-preview Function, the file is an allowed type and is no larger than 4 MB, and Netlify Blobs is available.

**Preview shows old content:** Preview uses browser localStorage. It opens in the same browser profile; clear the preview key only if you want to reset the local preview. Published content is separate.
