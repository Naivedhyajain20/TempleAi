# SomPath

One Node.js process serves the Next.js Pages Router frontend, a SQLite database and server-sent events. Use Node 22.23 or a compatible newer version. The SQLite experimental warning on Node 22 is expected.

## Deploy the full site on one host

[Create a Render Blueprint](https://dashboard.render.com/blueprints) after pushing `render.yaml` to the GitHub branch you select. Choose the TempleAi repo. This configuration uses one paid Starter web service and a 1 GB persistent disk. Review the cost before applying.

1. Run `npm run setup:production` once. Open `~/.sompath/production.env` privately. Enter only the values of `SOMPATH_ADMIN_PASSWORD` and `SOMPATH_DEVOTEE_PINS` in the matching Render fields. Keep the commas in the PIN list. The default username is `admin`.
2. Apply the blueprint. On the issued HTTPS address, visit `/api/health` and look for `{"ok":true}`. Check sign-in, updates across two devices and data retention on restart before moving DNS.
3. In the Render service, open Settings → Custom Domains. Add your domain and use the exact DNS records shown by Render at your DNS provider. Verify the domain, wait for HTTPS and repeat the checks on that domain. Leave email records alone.
4. This single-host setup does not require a Vercel project or `SOMPATH_API_ORIGIN`. A separate Vercel project tracking the same branch needs the configuration at the end of this file before it can build. Keep the last working deployment until the new site is verified.

## Test on your phone

Run `npm ci` on a fresh checkout. Connect the laptop and phone to the same trusted private Wi-Fi and run:

```sh
npm run phone
```

Open the terminal’s **Phone link** on the phone and [the admin console](http://127.0.0.1:4173/admin) on the laptop. Choose the Wi-Fi address if several adapters appear. Use the same port for both devices. Keep this process running. Guests on an isolated network may be unable to reach the laptop. This mode uses HTTP and public demo codes. Never expose it to the internet or use personal data. Stop it with Ctrl+C. For development on one machine use `npm run dev` and [localhost](http://127.0.0.1:8080/).

### Local test credentials

Staff username **admin** and password **SomPath@2026**. Devotees can only sign in with these five numbers. The PIN is fixed. No SMS, email registration or separate browser-only queue is used. Enter your PIN within two minutes of pressing Continue.

| Mobile (+91) | Test PIN |
| --- | --- |
| `1234567890` | `482731` |
| `9407801328` | `615294` |
| `0987654321` | `307856` |
| `1122334455` | `924163` |
| `0000000000` | `758402` |

## Production deployment

1. On a private server running Node 22.23+, run `npm ci`, `npm test`, `npm run build`, then `npm run setup:production`. The last command creates a private file at `~/.sompath/production.env` without overwriting existing credentials. The five new six-digit PINs follow the table order. Share each privately. Do not commit this file. Keep the demo and production hosts separate.
2. Run `npm start` under the same OS user. The default bind is 127.0.0.1:8080. Use a process supervisor and one instance only. Store the SQLite database on persistent local storage. Default production path is `~/.sompath/production.sqlite`. Back it up with SQLite's online backup facility, test restoring, and agree on retention before collecting any real visitor information.
3. Point your domain to the server. Run Caddy with [deploy/Caddyfile](deploy/Caddyfile) and SOMPATH_DOMAIN set to that domain. Expose HTTPS, keep the Node port private, preserve Host and disable buffering for /api/events. Enable SOMPATH_TRUST_PROXY=1 only behind the provided proxy that overwrites X-Real-IP. Secure cookies require HTTPS. Deploying static files alone will not work.
4. Alternatively build with `docker build -t sompath .` and run `docker run -d --restart unless-stopped --env-file "$HOME/.sompath/production.env" -v sompath-data:/data -p 127.0.0.1:8080:8080 sompath` behind the same proxy. Use a single container. The volume holds the database.
5. Open https://your-domain/admin and https://your-domain/ in separate browser profiles. Verify updates, incorrect PIN rejection, QR invalidation and reconnection before use. Run a peak-load test on your actual server and network. This is a five-account pilot. A shared PIN proves knowledge of the code, not ownership of a phone.

Instead of the setup file a host may inject SOMPATH_ADMIN_USERNAME, SOMPATH_ADMIN_PASSWORD (12–128 characters), and SOMPATH_DEVOTEE_PINS (five unique comma-separated six-digit PINs). Production rejects the example secrets. Changing credentials invalidates sessions. Restart the server after changes.

## How realtime works

Open pages subscribe to /api/events and fetch authorized data after committed writes. Queue actions, visitor notices, reviewed zone counts and parking reach visitor devices. Staff-only drills and enquiry contents remain private. Visitors see only their own tickets. Published counts expire from current views after 15 minutes. They are observations, not continuous CCTV measurements. The walkthrough and shuttle schedules remain illustrative.

The app refreshes after a reconnect, on return to a tab, and every 30 seconds as a fallback. A closed browser receives no push notification. Keep the page open to follow your turn.

## Two-browser walkthrough

1. In a normal browser window, sign in as a visitor. Join the queue, choose a group name, size and lane, then save the PNG pass.
2. In a private window, open `/admin` and use the staff credentials. Select **Verify QR photo** and upload the saved PNG or a clear photo. Verification leaves the pass active.
3. Use **Call next**. The visitor page should update without a reload. **Complete** and **Skip** invalidate the QR. **Pause** stops new entries and calls. Passes are called in issue order, with lane labels for staff. Wait estimates assume two minutes per group ahead.
4. Publish a visitor notice, review enquiries or check the hourly report. CSV downloads the hourly totals. Use the print dialog for PDF. Drill assignments and acknowledgements are practice records and do not contact responders.
5. In **CCTV Analyzer**, upload a JPG, PNG or WebP, or connect a permitted device camera. Multiple local cameras can be displayed together on supported devices. Select one frame at a time, review the estimate and confirm the zone and capture time. Compare the latest counts in the dashboard and maps. Direct network CCTV integration is not included.

## Storage and offline use

SQLite stores demo accounts, passes, enquiries, drill records and estimates at `~/.sompath/local.sqlite` by default. Set `SOMPATH_DB` to a writable path outside the project to choose another location. Sessions last 24 hours. Both browsers must use the same server. Existing remote data is not imported.

Run `npm run build` then `npm run preview` to try the local test build on loopback port 4173. The Node API is required, so serving only the public folder will not support sign-in. On supported browsers, install from the browser menu. **Save pass** downloads a PNG and stores an offline copy for up to a day on that browser. Once the service worker is active, opening the app offline shows the saved copy. Reconnect to confirm status. Sign-out removes the browser copy. Delete downloaded files separately on shared devices.

## Reviewing large crowds

Start with **Dense crowd** and a full-resolution snapshot. Use **Standard** for nearby groups and **Tiny heads** only for very distant, tightly packed crowds. Zoom to inspect the markers. Lower the minimum score to include more candidates or raise it to reject false detections. Check the zone and timestamp before confirming. A single partial view cannot measure full-zone occupancy.

Each mode runs the [local head detector](public/models/README.md) in a worker on up to 64 overlapping areas. Only the area containing a detection’s center owns it. The final count equals the number of retained boxes. JSON exports include the image size, mode, threshold and pixel coordinates. Images are processed locally.

See [scan evaluation](docs/crowd-evaluation.md) for sample errors and limitations. Run the geometry tests on Node 22.6+ with `node --experimental-strip-types --test tests/crowd.test.mjs`.

## Checks

```sh
npm test
npx tsc --noEmit
npm run build
```

See the [review and pilot checklist](docs/sompath-audit.md) for operational limits.

### Keep the public site on Vercel

1. Deploy the repository Dockerfile as a single always-on Node service with a writable persistent volume mounted at `/data` for the node user. Use the private production credentials described above. Set `SOMPATH_PUBLIC_ORIGIN` on that service to the exact public site origin (for example `https://temple-ai-coral.vercel.app`) without a trailing slash. Keep the backend URL separate.
2. In Vercel project settings, select Next.js, remove Vite build and output directory overrides, and set `SOMPATH_API_ORIGIN` for Production to the HTTPS URL of that service without a trailing slash. Keep all passwords and PINs on the Node service. Deploy the revision containing `next.config.mjs`. The production config rejects a missing API destination. Use an isolated backend for previews.
3. On the public domain, verify signed-out `POST /api/me` with JSON body `{}` returns 200 and `null`, then check `/admin` directly. Confirm `/api/events` streams a sync message and heartbeats. Test a notice from a signed-in admin on a separate devotee device. Verify records survive a backend restart.
