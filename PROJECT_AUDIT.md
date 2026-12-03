# Phase Zero — project audit

**December 3, 2026 · Documentation and read-only checks only · Exit approval pending**

The published V52.1.1 React site is the strongest starting point. Preserve its multilingual content, existing URLs, educational assets, and accessible UI patterns. Its online enquiry flow and owner console are not an operational CRM: the published build deliberately excludes the configuration they need. Repair that conversion gap in staging before adding more dashboards or markets. The reported historical 502 was not reproduced; its cause remains undetermined. See [Deployment Audit](DEPLOYMENT_AUDIT.md).

## Versions inspected

The public GitHub project responded successfully and listed ten branches, including `main`, earlier static releases, a preview-only inbox branch, and alternate V52.1.1 release branches. The published commit matched `main` (`dbe48de`). The working tree contains overlapping static source, design handoff, and React implementations; the deploy log establishes which is live. Four accessible archive revisions passed ZIP integrity checks. Archive inspection used member lists and representative source/schema reads; it did not execute archived code or prove the archives safe to release.

| Source | Evidence and disposition |
| --- | --- |
| `project (3).zip` at `7b55440` | 287 entries; static handoffs, Netlify functions, Supabase migrations for customers, appointments, clinical notes, commerce, email queue and staff. Useful design reference; multiple copies and clinical scope make it unsuitable as a drop-in foundation. |
| `project (4).zip` at `29e04df` | 77 entries; payment/order/webhook/download/refund code and duplicated commerce SQL. Useful test-case reference only; no evidence of live use or reconciliation. |
| `vipmagicalphysio-mvp.zip` at `5a95cd1` | 87 entries; static WhatsApp handoff baseline, no SQL. Useful as reference for graceful contact fallback, not a CRM. |
| Preview inbox branch `fbfff0a` | Historical static enquiry inbox and tests, not the current published application. Review relevant tests and migration patterns before reuse, not the entire branch. |
| `VIP-MAGICAL-PHYSIO-V52.1.1.zip` and published React tree | 131 archive entries including 83 under `src/`, two SQL migrations and one enquiry function. Checked-in React is the public baseline; archive-only backend is a design and migration reference, not deployed merely because it is packaged. Archive SHA-256: `b3db0e30732a2b4c22f60b751d2f4652506cbbae884e37d6be5895c741ecbd9a`. |

## Evidence and scope

- Reviewed checked-in config, app routes, UI, API calls, static handoff code, archive SQL, public GitHub metadata, public DNS/TLS, live Netlify project metadata and logs. No checked-in Replit deployment config was found. Hostinger-style nameservers were public; the registrar dashboard and change history were not available.
- No private Supabase workspace, auth user list, live schema, object storage, backup, or customer dataset was accessed. Google, YouTube analytics, payment, email, and messaging account authorization and synchronization were not verified. Missing visibility does not prove missing accounts or data.
- Ran 10 existing localization/CSV tests (all passed) and TypeScript checking (passed). Verified archive integrity and sampled public HTTP GETs. No submissions, sign-ins, builds, database connections, migrations, restore exercises, or production changes were performed.
- Actual operational and financial baselines are unavailable. No new subscriptions, payments or infrastructure charges were intentionally initiated; existing spend was not audited against invoices.

## Owner decisions before Phase 1

1. Approve a staging-only enquiry → owner inbox pilot and retain the existing public site unchanged until the release gate passes.
2. Confirm whether a prior Supabase workspace or other customer/appointment/order store exists. Arrange read-only schema, policy, storage, backup, billing and aggregate-count evidence; do not share credentials or patient records in messages. Approve the database decision only after that inventory.
3. Supply the historical 502 URL, exact time and timezone, interaction, and any saved `x-nf-request-id` if available. Confirm registrar and account ownership and approved business/contact facts independently.
4. Confirm owner invite identity, intake/retention policy, and operating budget. Billing changes, integrations, migration, refunds, live payments, DNS changes and production publishing require separate authorization.

The [architecture](ARCHITECTURE_AUDIT.md), [feature inventory](FEATURE_INVENTORY.md), [recovery strategy](RECOVERY_PLAN.md), [roadmap](MIGRATION_PLAN.md), and [verification registry](FEATURE_VERIFICATION_REGISTRY.md) define the exit evidence. No Phase 1 work began.
