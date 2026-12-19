# SomPath implementation review

## Visitor experience

The first screen introduces AI crowd management, with direct links to the queue and map. The section immediately below explains planned integration with the temple’s existing CCTV system and describes the current upload workflow. The public walkthrough illustrates a sample pass. Published counts and notices come from the shared server.

- The visitor guide and landing page use [Shree Somnath Trust’s FAQ](https://somnath.org/faq/) for timings and accessibility. The guide uses a local directory and FAQ matching. Verify special schedules with the Trust.
- Both maps use the same places and preserve the selected landmark. Positions are projected from an illustrative 3D model. They have not been surveyed. The viewer is unsuitable for emergency directions.
- Demo passes are shared through one SQLite database. Access is restricted to five mobile numbers with fixed PINs. Do not enter personal data.
- Staff publish parking counts and public notices. Capacity limits and wait estimates are illustrative. The contact form saves enquiries to the staff inbox.

## Staff workflow

Maps and the dashboard use reviewed counts from the last 15 minutes. The API returns the latest 200 records plus the newest record for each zone. Records contain a zone, capture time and estimate. Local camera frames and photos stay in the browser. The snapshot board is not a continuous occupancy measure. Several cameras can show the same people. Visit suggestions compare main-gate snapshots from the last 30 days and require three observations in each of at least two time slots.

## Before any live pilot

Replace demo authentication with verified visitor and staff identities. Review data retention and access controls. Confirm camera authorization and compare manual counts with estimates under different lighting and crowd conditions. Validate capacities, positions and camera overlap. Drill acknowledgements do not dispatch responders.
