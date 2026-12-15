# SomPath

SomPath demonstrates AI crowd management for temples. Visitors can try a darshan queue, check timings and explore a shared 2D and 3D landmark directory. Staff can review snapshot estimates, compare zones and run local drills.

## Try it locally

1. Run `npm ci` and `npm run dev` with the project's Vite environment configured. Open the URL printed by Vite.
2. Select **Join the queue** and issue a sample pass. Reload to resume it in the same browser. A step takes two minutes. **Step Next Stage** advances the simulation immediately.
3. For visitor phone testing, use the code shown in the development UI. No SMS is sent. Email login and staff account login require Supabase.
4. Open **Admin → Open local staff demo → CCTV Analyzer**. The detector and runtime load from the same server as SomPath. Upload an approved JPG, PNG or WebP still covering one zone. Confirm the count, zone and original capture time.
5. Check **Snapshot history** and **Zone map**. The demo stores up to 200 readings in this browser. No photograph is saved to the database. Open **Safety Alerts** to assign a drill team or acknowledge a scenario in this tab.

## Reviewing large crowds

Start with **Dense crowd** and a full-resolution snapshot. Use **Standard** for nearby groups and **Tiny heads** only for very distant, tightly packed crowds. Zoom to inspect the markers. Lower the minimum score to include more candidates or raise it to reject false detections. Check the zone and timestamp before confirming. A single partial view cannot measure full-zone occupancy.

Each mode runs the [local head detector](public/models/README.md) in a worker on up to 64 overlapping areas. Only the area containing a detection’s center owns it. The final count equals the number of retained boxes. JSON exports include the image size, mode, threshold and pixel coordinates. Images are processed locally.

See [scan evaluation](docs/crowd-evaluation.md) for sample errors and limitations. Run the geometry tests on Node 22.6+ with `node --experimental-strip-types --test tests/crowd.test.mjs`.

## Deployment

Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. Apply both SQL migrations in order before granting staff access. Assign `app_metadata.role` equal to `admin` through trusted Supabase administration and refresh the account session. Keep privileged keys off the client. The second migration restricts enquiry reads and zone history to staff. Use a staging database to verify visitor denial and staff access before rollout.

Run `npx tsc -p tsconfig.app.json --noEmit` and `npm run build`. Development staff preview and demo codes are disabled in the production build. Configure SPA fallback for direct visits to `/admin`.

See the [review and pilot checklist](docs/sompath-audit.md) for operational limits.
