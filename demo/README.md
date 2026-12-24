# Synthetic demonstration data

The six item photographs in `demo/photos/` were generated for Lostory's demonstration dataset on 11 December 2026. They depict a wallet, backpack, keys, umbrella, water bottle and headphones. They contain no real people, documents, addresses, logos or private claim details. They are synthetic photo-style assets, not photographs of real recovered items.

`server/scripts/seed-demo.js` creates three clearly named demo users, eight lost/found reports and one follow connection. It copies the photos to `UPLOAD_DIR` under `lostory-demo-*.jpg`. Reports and dashboard counts are database results, not hardcoded recovery claims or testimonials. The report dates are set to yesterday so the matching examples remain valid whenever the seed runs.

## Repeatable commands

From `server/`:

- `npm run demo`: starts an in-memory MongoDB named `lostory_demo`, seeds it, and runs the API bound to `127.0.0.1:5000`. Start the client with `cd ../client && npm run dev`. The database is disposable.
- `npm run seed:demo`: seeds an existing MongoDB only when the database name is exactly `lostory_demo`. Set `MONGODB_URI`, `JWT_SECRET` and `DEMO_PASSWORD` in `server/.env` first. Rerunning updates the same users and reports.

Demo emails are `demo-finder@example.com`, `demo-owner@example.com` and `demo-neighbor@example.com`. These reserved example addresses are not delivery destinations. The local in-memory demo uses password `LostoryDemoOnly2026!` unless `DEMO_PASSWORD` is set. Do not reuse this password for a real deployment.

Automated test fixtures remain under `server/tests/fixtures/`. The demo seed does not touch another database name and does not create fake recovery statistics or testimonials.
