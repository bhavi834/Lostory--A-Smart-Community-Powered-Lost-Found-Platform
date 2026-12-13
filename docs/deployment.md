# Deployment plan

## Target layout

Serve the built React client and Express API from one HTTPS origin, with a TLS reverse proxy in front of the Node process. Use a private MongoDB connection and a persistent volume for uploads.

```text
Browser --HTTPS--> reverse proxy --HTTP/private--> Express (:5000)
                                             |-- /api/*
                                             |-- /uploads/* --> mounted volume
                                             `-- static client/dist + SPA fallback
Express --TLS/private connection--> MongoDB
```

This layout works with the existing relative `/api` and `/uploads` URLs and `SameSite=Lax` cookie. The server only serves `client/dist` when `NODE_ENV=production`, and fails startup if the build is missing. Browser navigation to a client route returns `index.html`; API and upload misses still return a JSON 404. No client secret is embedded in the Vite bundle.

## Bhavya's account and host setup

### Render Blueprint prepared in this repository

[`render.yaml`](../render.yaml) defines one Node 22 web service on `feat/integration`, with the built React
client served by Express, a persistent photo disk at `/var/data`, and
`/api/health/ready` as its database-aware health check. Auto-deploy is off. The Blueprint
uses a paid compute plan because Render requires one for a persistent disk. It has not been
deployed or linked to an account.

After genuine Code0 work is integrated and Bhavya approves any paid hosting resource:

1. In MongoDB Atlas, create a replica-set cluster, a dedicated application database user,
   and a network access rule for the chosen host. Copy the TLS `mongodb+srv://` connection
   string, including the application database name. Keep it in the host's secret manager.
2. In Render, create a Blueprint from this repository's `feat/integration` branch and review the
   `render.yaml` plan and disk before accepting any paid resource. Supply `MONGODB_URI`
   and `CLIENT_ORIGIN` when prompted. `CLIENT_ORIGIN` must be the exact HTTPS origin
   users will visit, such as `https://lostory.onrender.com`, with no path or trailing slash.
   If using a custom domain, use that domain as the canonical origin.
3. Confirm the service's proxy count is one before keeping `TRUST_PROXY=1`. Review the
   generated `JWT_SECRET` in Render's secret settings; never put it in source control.
   The platform supplies `PORT`. Keep `COOKIE_SAME_SITE=lax` for this same-origin layout.
4. Deploy manually after approving the plan. Set the public URL to HTTPS, then run the
   hosted smoke checks below. Upload a test photo, restart the service, and verify the
   same URL still serves it. Record the URL and results in PR #7. Once Bhavya approves
   and merges #7 into `main`, switch the service branch to `main` and deploy that exact
   merge commit manually.

For Railway, create one service from the same repository and `feat/integration` branch. Use the
Blueprint's build and start commands, attach a persistent volume mounted at
`/var/data`, set `UPLOAD_DIR=/var/data/uploads`, and configure the same variables.
Set the health-check path to `/api/health/ready`, enable the generated HTTPS domain,
and set `CLIENT_ORIGIN` to that exact origin. Railway supplies `PORT`; verify its proxy
hop count before setting `TRUST_PROXY`. Run the same hosted smoke checks. No Railway
service or volume has been provisioned.

Required production variables: `NODE_ENV=production`, `MONGODB_URI` (secret; Atlas
replica set), `JWT_SECRET` (secret; at least 32 characters), `CLIENT_ORIGIN` (explicit
HTTPS origin), `COOKIE_SAME_SITE=lax`, `UPLOAD_DIR` (persistent volume path), and
`TRUST_PROXY` (actual trusted proxy hops). `PORT` comes from the host. The Blueprint
also pins `NODE_VERSION=22` and `BCRYPT_ROUNDS=12`. Optional tuning variables are
`SESSION_TTL_HOURS`, `RATE_LIMIT_MAX`, and `AUTH_RATE_LIMIT_MAX`; see
[`server/.env.example`](../server/.env.example).

### General host requirements

1. Provision one Node 22 service that can deploy the repository root and keep a writable volume mounted for photos. Configure a domain and valid HTTPS certificate at its proxy. Do not use an ephemeral filesystem for `UPLOAD_DIR`.
2. Provision MongoDB **as a replica set**, because claim actions use multi-document transactions. Every Atlas cluster, including the free tier, is a replica set. A self-hosted `mongod` needs `--replSet` and a one-time `rs.initiate()`. The server checks this at startup and exits with an explanation if the database is standalone. Restrict network access to the service, and create a database/user with only this application's required access. Save the complete connection string in the host's secret manager as `MONGODB_URI`.
3. Set `NODE_ENV=production`, `PORT` to the service's assigned port, `CLIENT_ORIGIN=https://<your-domain>` (required: production refuses to start without it), `JWT_SECRET` to at least 32 random characters, `COOKIE_SAME_SITE=lax`, `TRUST_PROXY` to the actual number of trusted reverse proxies, and `UPLOAD_DIR` to the mounted volume's absolute path. Keep `BCRYPT_ROUNDS` at 10 or higher. `RATE_LIMIT_MAX` (default 300 requests per 15 minutes per IP) is shared by everyone behind one address, so raise it for a campus or office NAT. Do not commit values or set them as `VITE_*` variables.
4. Build from the repository root: `cd client && npm ci && npm run build`; then `cd ../server && npm ci --omit=dev`. Start with `cd server && npm start`. The host must keep both `client/dist` and `server/` in the deployed image or filesystem.
5. Point the reverse proxy's HTTPS site to the Node port. Forward the original protocol and client IP only from trusted proxy hops. Redirect HTTP to HTTPS.

Fingerprinted client files under `/assets/` are served with `Cache-Control: max-age=31536000, immutable`; `index.html` keeps a short cache, so a new release is picked up on the next page load. On `SIGTERM` the server stops accepting connections, closes MongoDB and exits 0; CI verifies this on Linux (`server/tests/shutdown.test.js`).

For a container host, mount uploads at an absolute directory outside the image. For a virtual machine, use a process supervisor and back up both MongoDB and the upload volume. A database backup alone does not preserve report photos. If moving later to object storage, update `photoStorage.js` and the upload URL policy together.

## Hosting options checked (2026-12-13, nothing purchased)

Prices change; confirm on the provider's page before choosing. No account, service or paid
resource has been created.

| Need | Option | What the provider documents |
|---|---|---|
| MongoDB replica set | MongoDB Atlas free (M0) cluster | Every Atlas cluster is a replica set, so transactions work |
| Node service + persistent photos | Render web service with a persistent disk | Disks attach only to **paid** services (about $0.25/GB per month); one instance per disk; no zero-downtime deploys with a disk |
| Node service + persistent photos | Railway service with a volume | About $0.15/GB per month; trial accounts get a small volume, and trial volumes are deleted 30 days after the credits expire |

A free web tier without a disk is not enough: uploaded photos would be lost on every restart or
deploy. Choosing one of the paid options is Bhavya's decision.

**Cross-site front end:** the recommended layout is one origin, with `COOKIE_SAME_SITE=lax`. If the
client is ever hosted on a different site, set `COOKIE_SAME_SITE=none` (the cookie is then `Secure`)
and list that site in `CLIENT_ORIGIN`. The server then also requires an allowed `Origin` header on
every write that carries the session cookie.

**Existing databases:** a database created before the 72-byte password rule may hold accounts
whose passwords are compared only up to byte 72. Reset those accounts before production use; a
fresh database is not affected.

## Release smoke checks

After deployment, verify these against the actual HTTPS URL:

1. `/api/health` responds 200 and `/api/health/ready` responds 200 with MongoDB connected.
2. `/reports` returns the SPA, and refreshing a nested report route works.
3. Register a disposable test account; inspect that the session cookie is `HttpOnly`, `Secure`, and has the expected `SameSite` value. Reload and confirm the session restores.
4. Upload a small JPEG and PNG report, open both photo URLs, restart the service, and confirm both remain available from the mounted volume.
5. Check a complete lost report → match → private claim → finder approval → recovery flow with three accounts. Confirm the third account cannot read claim evidence.
6. Confirm non-API errors do not expose stack traces and unknown API routes return the JSON error envelope.

The local build, tests and Chromium workflow are documented in [testing.md](testing.md). **No public hosted URL has been accessed or verified yet.** The hosted smoke checks must be recorded before claiming deployment success.
