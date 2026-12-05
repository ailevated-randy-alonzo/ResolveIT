# Deployment and recovery

## Local release
The same-origin Express build serves the SPA and API. The local process binds 127.0.0.1. Docker exposes PostgreSQL on loopback port 15438 and keeps its data in the named resolveit-v1-local volume. Start with the README instructions. GET /api/v1/health executes a database query.

To pause the database, use `docker compose stop` with the same environment file. Preserve the named volume. To resume, start the same Compose project. If a change fails, capture the error, stop the affected application process and restore the previous compatible build. Validate health, login and a scoped ticket read before continuing.

## Hosted release procedure
A hosting target, database, secrets and authorized HTTPS domain are needed for a public release. Provision one persistent Node web service and PostgreSQL in the same region. Keep private records and credentials out of the source archive. Follow the provider's current TLS and reverse-proxy settings.

1. Supply DATABASE_URL, a random SESSION_SECRET, APP_ORIGIN set to the exact HTTPS origin, NODE_ENV=production, the platform's assigned PORT and the verified TRUST_PROXY_HOPS. Use a database account scoped to this application.
2. Install build dependencies with npm ci, generate the client and build. Preserve dist/web and dist/server plus required runtime dependencies.
3. Before a migration, take a provider snapshot or verified backup. Apply the committed migration once using an account with migration privileges. Keep the versioned schema and application build together.
4. Start npm start. Verify HTTPS health, session cookie flags, registration, sign-in, authorization and one full ticket lifecycle with authorized temporary accounts. Development seeds require a loopback database and are blocked in production.
5. Revert the application if health or core flows regress. For incompatible schema changes, stop writes and use the reviewed forward repair or the verified database backup. Avoid destructive reset commands.

This package contains no public deployment URL, provider credentials, paid resources or automated upload. The local seed supplies a demonstration administrator. Hosted setups require a deliberately provisioned administrator through a trusted database operator. No public role-escalation endpoint is provided.
