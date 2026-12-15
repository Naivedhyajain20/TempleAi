# SomPath implementation review

## Visitor experience

The first screen introduces AI crowd management, with direct links to the queue and map. The section immediately below explains planned integration with the temple’s existing CCTV system and describes the current upload workflow. The public preview uses sample data only.

- The visitor guide and landing page use [Shree Somnath Trust’s FAQ](https://somnath.org/faq/) for timings and accessibility. The guide uses a local directory and FAQ matching. Verify special schedules with the Trust.
- Both maps use the same places and preserve the selected landmark. Positions are projected from an illustrative 3D model. They have not been surveyed. The viewer is unsuitable for emergency directions.
- Queue passes are browser simulations. A nickname and pass details stay in local storage. Reset clears the current pass. Passes older than a day are ignored. There is no shared booking system.
- Parking, drill and queue examples do not reflect current temple operations. The checklist stays on this device. The contact form needs a configured database.

## Staff workflow

Assigned staff can review a still image in the browser, choose a zone and capture time, then confirm the estimate. Confirmation updates the staff dashboard and both staff map views. The history shows the most recent 200 readings. The latest visible reading replaces earlier counts for the same zone. Sample zones remain marked separately. Snapshot sums may include the same visitor at different times or locations.

Published records contain a zone, capture time, estimate and reviewer ID. Local development keeps demo counts in the browser. Supabase access requires the migration described in the README. Team assignments and acknowledgements are drills stored in the current tab. They do not dispatch responders.

## Verification and remaining pilot work

- Browser checks covered issuing a pass, refreshing, advancing the line, the staff sign-in screen, local staff preview, model inference on a project image, publishing a reading, map switching and returning to the visitor portal.
- The initial production JavaScript bundle fell from about 2.46 MB to 0.73 MB before compression. The viewer and model still have substantial first-use download costs. Check startup and frame rates on representative phones.
- Duplicate backup files with the suffix ` 2.tsx` are excluded from the app type check. Preserve them until their owners confirm which revisions to archive.
- Before a live pilot, test the migration and role policies in staging. Confirm authorized camera access and retention limits. Compare manual counts with estimates across lighting and crowd conditions. Validate capacities, map locations and camera overlap. No continuous camera feed, automatic dispatch or production queue is connected.
