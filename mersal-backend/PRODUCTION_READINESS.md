# MERSAL Production Readiness Runbook

This document is an operational checklist, not a claim that production infrastructure has already been provisioned or verified.

## 1. Required deployment configuration

Configure these values in the hosting provider's secret/environment manager. Never commit a real `.env` file.

- `NODE_ENV=production`
- `PORT` supplied by the hosting platform
- `DATABASE_URL`: PostgreSQL connection string from the production database provider
- `JWT_SECRET`: cryptographically random secret with at least 32 characters; use a different value per environment
- `ADMIN_EMAIL`: explicitly provisioned administrator account
- `ADMIN_PASSWORD_HASH`: generated with `npm run hash-password`; never store a plaintext admin password
- `CORS_ORIGINS`: exact trusted admin-panel origins, comma-separated; do not use wildcard origins with credentials
- `TRUST_PROXY`: set only to the exact trusted proxy hop count required by the deployment topology

Do not reuse CI credentials, development secrets, or database credentials across environments.

## 2. Database release procedure

1. Provision a managed PostgreSQL instance and a separate least-privilege application role.
2. Restrict network access to the application and approved operator IPs; require TLS when supported by the provider.
3. Take and verify a restorable backup before the first migration or data import.
4. Test the exact migration against a clean staging database running the same PostgreSQL major version.
5. Review migration SQL for destructive operations and lock-heavy changes.
6. Deploy migrations as a release step using `npm run prisma:migrate` from `mersal-backend`; do not run schema push in production.
7. Deploy the application only after migrations succeed.
8. Verify readiness, authentication, order lifecycle, OTP delivery/verification, courier availability, and admin access in staging before production traffic.

For legacy JSON import, preserve the original source and a separate immutable backup. Run the importer in dry-run mode first if supported by the importer; reconcile source, imported, skipped, rejected, and failed counts. Do not delete or overwrite the source until a restore-tested backup and a signed-off reconciliation report exist.

## 3. Backups and recovery

- Enable automated PostgreSQL backups and point-in-time recovery where available.
- Define and document RPO/RTO with the business owner; do not assume provider defaults meet them.
- Perform periodic restore drills into an isolated database.
- Keep backup access separate from the application database role.
- Record migration version and application release for every deployment.
- Never test recovery against the live production database.

## 4. Runtime and operations

- Run the backend behind HTTPS termination and a trusted reverse proxy.
- Keep secrets out of logs, error responses, source control, CI artifacts, and client bundles.
- Configure provider-side CPU, memory, connection, and request limits.
- Size PostgreSQL connection pools against the database connection budget and total application replicas.
- Use a process supervisor/container orchestrator with restart policy and termination grace period.
- Monitor process restarts, latency, error rates, database connection saturation, failed OTP attempts, and order state transition failures.
- Alert on backup failures and failed migrations.
- Ensure logs do not contain OTP values, passwords, JWTs, full authorization headers, or unnecessary personal data.

## 5. Release gates

A release is blocked unless all applicable checks pass:

- Prisma schema validation and client generation
- Migrations applied successfully to a clean PostgreSQL database
- Backend tests, typecheck, and production build
- Admin build
- Mobile typecheck and Expo export
- Manual staging smoke tests for customer and courier flows
- Backup/restore procedure verified
- Environment variables and CORS allowlist reviewed
- No unresolved critical/high security findings

## 6. Current verification boundary

GitHub Actions CI validates repository code in an ephemeral PostgreSQL environment. It does not prove that a production database exists, that real credentials are correct, that SMS delivery works, that backups are configured, or that production traffic is safe. Those require deployment-provider access and operational verification.
