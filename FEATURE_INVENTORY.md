# Existing feature inventory

| Capability | What exists | What is not established |
| --- | --- | --- |
| Public acquisition | Published React site, clinic/home/online journeys, core service pages, resources, FAQs, policy routes, multilingual strings, contact and YouTube links. | End-to-end browser accessibility, device behavior, owner-editability, business detail verification and enquiry conversions. Richer old pages are not all equivalent to current routes. |
| Enquiry and CRM | Form UI, consent, validation, source input and idempotency key; Supabase adapter and archive intake function; owner enquiry UI with status/update and CSV helper. | Published request flow is disabled; no verified receipt, consent persistence, customer profile, deduplication across enquiries, attribution or notification. `/admin/enquiries` is a source route; `/admin/crm` is not implemented. |
| Owner and appointments | Owner UI and archived role checks, appointments view and overlap exclusion schema. | Deployed authentication, DB enforcement, end-to-end appointment management, real availability, calendar, reminders and installable Android PWA. |
| SEO and YouTube | Live sitemap (21 URLs), robots, prerender summaries, route metadata; curated service/video mappings tested in source. | Hreflang/indexable language URLs, reliable historical redirects, Core Web Vitals measurements, Search Console, Analytics, GBP and YouTube sync or attribution. |
| Publishing and store | Ebook/resource pages; historical payment and download prototypes in archives. | Editable manuscripts/exports, operational product publication, checkout, test transactions, verified delivery, refunds, international eligibility and repeat sales tracking. |
| Finance and automation | Owner finance/audit UI and archive schemas; historical reminders/email prototypes. | Actual ledger, independent verification, reconciliation, reports, job monitoring and business evidence for AI. |
| Security and continuity | Observed HTTPS and response headers; archive policy, audit and rate-limit definitions. | Operational auth, RLS, consent lifecycle, access controls, backup monitoring, restore and release readiness. |

No external integration was certified connected. The production built application, archive-only code and future functionality are distinct. See [verification registry](FEATURE_VERIFICATION_REGISTRY.md) for evidence status and acceptance tests.
