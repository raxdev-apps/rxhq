# RXHQ

3D voxel headquarters of the RAXDEV robots. Part of the RX Portal: https://raxdev-apps.github.io/

Live: https://raxdev-apps.github.io/rxhq/

## Build
npm ci --legacy-peer-deps
npx vite build
node scripts/build-singlefile.mjs   # -> public/exports/bothq-index.html

Every push to `main` builds and deploys automatically (GitHub Actions -> Pages).

## Rules
- Supabase: raxdev project only, publishable key only. Never a service_role/secret key.
- AI Studio exports, passwords and zips never go into this repo.
- Version label: src/version.ts (shown in Pocket OS footer).
