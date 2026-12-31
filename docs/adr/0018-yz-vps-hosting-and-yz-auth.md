# ADR 0018 — Host on yz-vps and delegate identity to yz-auth

- **Status:** Accepted
- **Date:** 2026-12-31
- **Deciders:** Yannik Zeyer.
- **Supersedes:** ADR 0002, ADR 0007, ADR 0008, ADR 0009, ADR 0017
- **Superseded by:** none
- **Related:** ADR 0006 (REST JSON API), ADR 0010 (news/media), ADR 0011 (sponsors), ADR 0012 (Vorstand).

## Context

The site ran on a single EC2 instance with an EBS data volume, bundled Traefik, S3/DLM backups, Secrets Manager, and a local Argon2 password store for admins. The operator already runs a shared Hetzner VPS (`yz-vps`) through `yz-infra`, with shared Traefik, GitHub Container Registry deploys, restic backups to Cloudflare R2, and an SSM-backed secret path. Keeping a second hosting stack on AWS duplicated fixed cost, patching, backup, and secret rotation for a low-traffic club site.

yz-auth is a self-hosted, multi-tenant OIDC provider on the same VPS. Gameday now needs a first-party admin login that does not expose yz-auth's domain, redirects, or hosted pages to board members: credentials, password reset, and sessions should feel owned by `svthalexweiler.de`.

## Decision

1. **Hosting.** Gameday runs as a Docker Compose app on `yz-vps` under the shared `yz-infra` Traefik (`/srv/apps/gameday`), built and pushed to GHCR as `linux/amd64` after the Coverage/Sonar gate, and deployed by the reusable `yz-infra` workflow over Tailscale SSH. Production requires yz-auth configuration at startup (fail-closed).
2. **Data.** The SQLite database stays local under `/srv/apps/gameday/data`; the container bind-mounts it at `/var/lib/gameday`. A `backup.sh` hook writes a consistent SQLite `.backup` before the host restic job snapshots `/srv/apps` to Cloudflare R2. Uploaded media is stored in Cloudflare R2 under `gameday/media/` and served through `/media/*` by the app (local filesystem remains the dev/test fallback).
3. **Configuration and secrets.** Production loads SSM parameters under `/yz/gameday/prod/` through the container preload: `IG_ACCESS_TOKEN`, `YZ_AUTH_ISSUER`, the tenant-scoped internal yz-auth token, and R2 credentials. The retired AWS account resources are torn down.
4. **Identity.** yz-auth owns credentials for the `gameday` tenant; gameday owns the UI and HTTP surface:
   - Login is gameday's own email/password form; the backend verifies credentials through yz-auth's tenant-scoped internal API and creates a local session cookie + CSRF token.
   - Password request, reset link, and password set all live on `svthalexweiler.de` (`/admin/forgot`, `/admin/reset`); yz-auth emails link to the gameday domain, so password managers associate credentials with gameday.
   - The gameday `admins` table is the authoritative allowlist; login rejects any yz-auth account without an admin row. Adding an admin invites/creates the yz-auth account and sends a gameday-domain set-password email; removing an admin deletes its sessions and disables the yz-auth account.
   - Public self-signup is disabled for the gameday tenant; yz-auth derives per-tenant internal API tokens from a master secret. Local password auth remains only as a development/test fallback.

## Alternatives considered

- **Keep EC2 plus yz-auth redirects.** Rejected: duplicate hosting stack and cross-provider login dependency, plus redirects/consent screens break the club-facing experience.
- **Proxy yz-auth hosted pages under the gameday domain.** Rejected: still exposes yz-auth page structure and requires tenant-specific proxy/cookie complexity; embedding through the existing authenticated API keeps the admin UI consistent.
- **Separate mail sender in gameday.** Rejected for now: yz-auth already sends transactional mail via SES and owns token lifecycle. The sender address remains `no-reply@mail.yzlaboratory.dev` until a dedicated gameday SES identity is introduced.

## Consequences

### Positive

- One VPS, one reverse proxy, one deploy path, one backup target for all apps.
- Admin credentials never reach gameday code or storage; users only see and store passwords for `svthalexweiler.de`.
- Media storage is off-box and backed up separately; SQLite data is covered by consistent dumps in restic snapshots.
- Explicit admin allowlist plus server-side account disable gives a clear offboarding path.

### Negative / Costs

- Single-VPS deployment and SQLite remain single points of failure; restic restore relies on the R2 repository.
- yz-auth internal APIs add a server-to-server hop for login/password flows; a yz-auth outage blocks admin login.
- Mail deliverability currently depends on the `mail.yzlaboratory.dev` sender reputation; Gmail/Yahoo may filter until a gameday-domain SES identity is verified.
- Existing gameday sessions are not revalidated against yz-auth on every request; offboarding must go through the admin removal/disable path.

### DSGVO / legal

Hosting moved to Hetzner Online GmbH (Nuremberg); backups and media are stored in Cloudflare R2 (EU region). The privacy policy records both processors and the backup retention.

## Follow-ups

- Verify a gameday-domain SES sender identity (e.g. `svthalexweiler.de`) and add per-tenant sender configuration in yz-auth when convenient.
- Keep `yz-infra` DNS state and the gameday DNS records in sync via OpenTofu.
- Revisit gameday session revalidation when the admin set grows.
