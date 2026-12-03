# Deployment and historical 502 audit

## Evidence collected December 3, 2026

- Netlify showed published deploy `6b0c8343a1f4a059f78f584d`, commit `dbe48de`, ready since November 29, 2026 at 19:56:01 UTC. All ten deploy records returned by the API were ready, including five production deploys. Available build logs for all five production deploys were sampled; no error message established an HTTP 502. The one raw `502` substring was the millisecond field in a log timestamp, not an HTTP status. The current deploy query returned no Function or Edge Function log entries in the requested window; the site function search returned no entries. This is not historical edge-request coverage.
- The custom domain, Netlify alias and published immutable deploy each returned HTTP 200 after redirects for `/`, `/booking`, `/admin`, `/sitemap.xml` and `/robots.txt` (15 GET route/host combinations). All 21 current sitemap URLs and seven sampled routes on earlier production deploy `6b0c7d1544f2d5ef8f3e1043` also returned 200. These were transport/HTML checks, not browser or transaction tests.
- The effective current build in deploy logs is the repo's `netlify.toml` Vite/pnpm command and `dist/public` output. Dashboard defaults still reference `bash tools/prepare-public.sh`, `public` and `my-physio`; a November 29 18:40 UTC production deploy did use the static preparation script. That configuration drift is real and can explain build/route inconsistencies between versions; it is **not** proof that it caused the reported 502. Neither functions directory shown in current settings nor the platform default exists in the audited root.
- Public DNS returned `atlas.dns-parking.com` and `hyperion.dns-parking.com`, apex A records `75.2.60.5` and `99.83.231.61`, and no AAAA in the query. Netlify flags the domain as managed, but that flag does not establish external registrar delegation or record ownership. Custom-domain TLS presented a Let's Encrypt certificate valid November 21, 2026 to February 19, 2027 UTC. Plain HTTP redirected to HTTPS; `www` returned 200 after redirects. No DNS records were changed.

## Incident conclusion and next diagnostic step

**Not reproduced; root cause undetermined.** The evidence rules out a persistent failure on sampled paths at inspection time only. Neither a historical CDN error nor a backend failure can be ruled out. Do not classify the disabled form, a soft 404 or a successful build as the cause of the original 502.

Obtain exact incident URL, UTC timestamp, request method, browser/network context, response status/body and `x-nf-request-id`. Remove patient details and query secrets. Match the request to the deploy active then; correlate request/gateway traces with Function/Server logs only if the route actually hit one. If it recurs, compare the same safe GET on custom domain, Netlify alias and immutable deploy. Only the custom domain failing points the investigation toward domain/TLS/edge routing; an endpoint-only failure points toward its runtime or upstream. These are diagnostic branches, not determinations. Escalate an uncorrelated request ID to Netlify support.

## Release controls

Keep `netlify.toml` authoritative. Align dashboard defaults only in an authorized maintenance step. Pin and verify the runtime/package manager, route precedence, security headers, preview isolation, deploy commit and retained rollback candidate. Preview and staging must not accept or display production data. No build or deploy was triggered by this audit.
