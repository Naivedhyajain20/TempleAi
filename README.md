# SomPath

SomPath is a local demonstration of temple visits, shared queues and camera-based crowd estimates. Use fictional visitor details and authorized test images only.

## Start locally

Use Node.js 22.23 or a compatible newer release with `node:sqlite`. The SQLite experimental warning on Node 22 is expected.

```sh
npm ci
npm run dev
```

Open [SomPath](http://127.0.0.1:8080/) or the URL printed in the terminal. The same Node process runs the UI and API. No cloud account, SQL setup, API key or SMS provider is needed.

## Demo logins

| Access | Identifier | Password or code |
| --- | --- | --- |
| Visitor | Any supported test number, e.g. +91 9000000001 | Enter the six-digit code displayed on screen |
| Visitor email | Register with your own test address first | Choose a password of 6–128 characters |
| [Staff](http://127.0.0.1:8080/admin) | `admin@sompath.test` | `SomPath@2026` |

### Fixed visitor OTPs

Select **+91**, enter all ten digits including any leading zero, then press **Send Login OTP** before entering the code.

| Test number | Demo OTP |
| --- | --- |
| `1234567890` | `482731` |
| `9407801328` | `615294` |
| `0987654321` | `307856` |
| `1122334455` | `924163` |
| `0000000000` | `758402` |

These five numbers always receive the same demo code. Other supported numbers receive a random code from the server. If a static preview has no API, only these five visitor logins work. Their preview passes stay in the current tab and cannot be scanned by staff. Use `npm run dev` for the shared queue and admin login.

Each request expires after two minutes or five incorrect guesses. Successful use consumes it. No SMS is sent. Anyone who enters a number can see its demo code and access that number’s demo history. Never use this for identity verification or real reservations.

The default staff login is shared for local testing. Set `SOMPATH_ADMIN_EMAIL` and `SOMPATH_ADMIN_PASSWORD` in the server environment to change it. Keep this demo on a trusted machine. The production preview also uses demo authentication.

## Dynamic demo

Each page load starts a new sample scenario. The landing preview, sample map layers, zone counts, parking availability and hourly chart refresh every 15 seconds. Peak and surge cards use the chart values. Shuttle countdowns follow the sample schedule in Indian Standard Time. Different tabs can show different simulated conditions.

Issued passes, queue changes and reviewed counts come from SQLite and stay shared across browsers. Reloading changes the example ticket in the walkthrough without issuing or replacing a real demo pass.

## Two-browser walkthrough

1. In a normal browser window, sign in as a visitor. Join the queue, choose a group name, size and lane, then save the PNG pass.
2. In a private window, open `/admin` and use the staff credentials. Select **Verify QR photo** and upload the saved PNG or a clear photo. Verification leaves the pass active.
3. Use **Call next**. The visitor page checks for changes every four seconds while active. **Complete** and **Skip** invalidate the QR. **Pause** stops new entries and calls. Passes are called in issue order, with lane labels for staff. Wait estimates assume two minutes per group ahead.
4. Publish a visitor notice, review enquiries or check the hourly report. CSV downloads the hourly totals. Use the print dialog for PDF. Drill assignments and acknowledgements are practice records and do not contact responders.
5. In **CCTV Analyzer**, upload a JPG, PNG or WebP, or connect a permitted device camera. Multiple local cameras can be displayed together on supported devices. Select one frame at a time, review the estimate and confirm the zone and capture time. Compare the latest counts in the dashboard and maps. Direct network CCTV integration is not included.

## Storage and offline use

SQLite stores demo accounts, passes, enquiries, drill records and estimates at `~/.sompath/local.sqlite` by default. Set `SOMPATH_DB` to a writable path outside the project to choose another location. Sessions last 24 hours. Both browsers must use the same server. Existing remote data is not imported.

Run `npm run build` then `npm run preview` to try the installable web app on localhost. The Node API is required, so serving only the dist folder will not support sign-in. On supported browsers, install from the browser menu. **Save pass** downloads a PNG and stores an offline copy for up to a day on that browser. Once the service worker is active, opening the app offline shows the saved copy. Reconnect to confirm status. Sign-out removes the browser copy. Delete downloaded files separately on shared devices.

## Reviewing large crowds

Start with **Dense crowd** and a full-resolution snapshot. Use **Standard** for nearby groups and **Tiny heads** only for very distant, tightly packed crowds. Zoom to inspect the markers. Lower the minimum score to include more candidates or raise it to reject false detections. Check the zone and timestamp before confirming. A single partial view cannot measure full-zone occupancy.

Each mode runs the [local head detector](public/models/README.md) in a worker on up to 64 overlapping areas. Only the area containing a detection’s center owns it. The final count equals the number of retained boxes. JSON exports include the image size, mode, threshold and pixel coordinates. Images are processed locally.

See [scan evaluation](docs/crowd-evaluation.md) for sample errors and limitations. Run the geometry tests on Node 22.6+ with `node --experimental-strip-types --test tests/crowd.test.mjs`.

## Checks

```sh
npm test
npx tsc -p tsconfig.app.json --noEmit
npx tsc -p tsconfig.node.json --noEmit
npm run build
```

See the [review and pilot checklist](docs/sompath-audit.md) for operational limits.
