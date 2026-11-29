# Website release 52.1.1

Netlify publishes the React website imported from `VIP-MAGICAL-PHYSIO-V52.1.1.zip`. The release source is under `src/`, its static files are under `web-static/`, and the previous static source remains in the repository. The original ZIP is unchanged and is not served by the site.

The server uses Netlify Database for enquiries, appointments, published content, public clinic settings, finance records, and audit history. Netlify applies the SQL migration with a deploy. The migration creates a separate schema and does not alter or import data from the previous site or any Supabase project.

Owner access at `/admin` requires a Netlify Identity user with the `owner` app role. Invite only authorized staff, keep registration invite-only, and test both owner and non-owner access on the deployed site. Identity is not emulated by `netlify dev`.

The appointment request form requires the build-time `VITE_TURNSTILE_SITE_KEY` and the server-only `TURNSTILE_SECRET_KEY` for the same Cloudflare Turnstile widget. Use a widget restricted to the intended production hostnames. The site continues to show direct clinic contact options if the form is unavailable. Use synthetic enquiry data for testing; the form is for administrative requests, not medical records.

Verify with `pnpm typecheck` and `pnpm test`. After deploy, check the three languages, a legacy link, an appointment request and its confirmation reference, and the corresponding enquiry in the owner inbox. Review the release's draft policy pages prior to production publication.
