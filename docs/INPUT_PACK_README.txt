LE MINH HUNG — NETLIFY INPUT PACK
================================

public-site/                  Current English static site. Upload this folder to the existing Netlify project's Deploys page to redeploy the public website.
NETLIFY_MASTER_PROMPT.txt     Full build prompt for a coding agent to upgrade the site with a secure Supabase CMS.
NETLIFY_DEPLOYMENT_STEPS.txt  Step-by-step deploy notes and clarification of what is and is not included.
PORTFOLIO_CONTENT_INPUT.md    Consolidated source content, role positioning, projects, experience and skills.

IMPORTANT
The included public-site folder is the current static portfolio. It does not yet contain a live Supabase admin CMS. Use the master prompt to build that feature, configure Supabase and Netlify environment variables, test it, then deploy the upgraded code once. Ordinary content publishing should then update the database, not require another Netlify deploy.
