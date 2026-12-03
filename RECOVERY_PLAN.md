# Recovery plan

**Current state:** the sampled public site is reachable. No rollback, deployment, backup or restore was performed. The recorded deploy permalink is a recovery candidate for public pages only, not for data or backend services. Audit recorded no verified backup date, restoration date, recovery point or recovery time.

## Incident response

1. Capture incident timestamp, path, status, request ID and impacted functions. Identify active publish commit and compare custom domain, alias and deploy permalink without submitting customer data. Protect any private logs.
2. If the current deploy is implicated, verify last-known-good permalink, redirect manifest, assets and dependencies first. With owner approval only, roll back to the known-good deploy; rerun smoke checks. Rollback cannot recover database state or third-party configuration.
3. If data integrity or access is affected, stop writes/automations in an approved maintenance window, preserve logs, and protect source records. Restore encrypted data/files to isolated staging, verify counts and referential integrity, then obtain permission before any production restore or traffic switch. Never restore over unbacked live records.

## Recovery controls to establish

Inventory GitHub ownership, deployment/config history, DNS records, DB snapshots/exports, private objects and integration account recovery. Back up migrations and config templates without secrets; define credential recovery/rotation separately. Agree target RPO/RTO with the owner, restore synthetic then approved data in isolation, verify access rules and record method, duration, checksum and validation results. Decide retention and recovery alerts with the owner. Test failed job replay and ensure a restored outbox or webhook cannot send duplicates or reissue a delivery/refund.
