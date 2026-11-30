# Release verification — 2026-11-30

## Selected version and preservation

The active simulator was checked against the saved rollback record and the
subsequent physical-checklist source. This release retains the approved detailed
V1.8 cockpit plus the later physical lap checklist. Retired V1.9 experiments and
the separate notebook portfolio export were not used as the simulator source.

A recoverable checkpoint was created before packaging. All **105** files in the
preserved source, tests, tools, assets, third-party model, and original build
configuration/lockfile selection were compared with SHA-256: **no changes**.
The application entry HTML, all application TypeScript/CSS, flight dynamics,
cockpit interactions, instruments, scenery, checklist, audio, and landing rules
are unchanged.

Packaging changes are limited to documentation, ignore files, Node/package-manager
metadata, Vercel configuration, retained license texts, and a dependency-free
source-archive build step. Dependency versions and the original lockfile remain
unchanged. The source-archive step does not run in the browser.

## Installation, tests, and build

- Clean dependency installation succeeded with Node **24.22.1**, npm **11.19.1**,
  and pinned pnpm **11.25.0**, using `install --frozen-lockfile`.
- All **37 automated tests passed**, with no failures or skips.
- Tests cover simplified flight response and numerical stability, flap limits,
  engine configuration, checklist physical-interaction requirements and
  invalidation, horn hysteresis and muting, printed-page UV/ray picking,
  traffic-question pause/resume, transformed runway boundaries, gear contact,
  landing classification, braking/steering, rollout, and reset.
- Strict TypeScript checking and the production Vite build succeeded.
- Production build: **31 modules**, app JavaScript **133.42 kB** (gzip **45.50 kB**),
  Three.js chunk **557.53 kB** (gzip **142.24 kB**), CSS **14.03 kB** (gzip **3.96 kB**).
- The existing warning about a vendor chunk larger than 500 kB remains. It is an
  advisory, not a failed build. Dependencies were not upgraded as part of packaging.

## Production browser smoke test

The actual production build was served over local HTTP and opened in external
Chrome at a **1707 × 945** CSS-pixel viewport. Checks completed:

- Cockpit finished loading; model, instrument faces, runway, scenery, shadows,
  and the physical lap booklet rendered.
- Help and Lap view worked; the real buckle accepted a click and changed from
  UNSECURED to SECURED.
- Clicking the printed restraint row changed checklist progress from 0/4 to 1/4.
- Forward view and Resume worked; simulation time advanced from 0.00 to 1.48 s
  with changing airspeed/RPM, and later to 2.37 s.
- Pause froze time at 2.37 s. Accessible mixture/fuel selection worked and a flap
  command changed from 0 degrees to 10 degrees while actual extension stayed
  frozen during pause.
- Reset restored COCKPIT SETUP and checklist 0/4.
- No application console errors were observed. Two warnings came from an
  unrelated installed Chrome extension, not FlightLab.

This was a functional smoke test, not a frame-rate benchmark or a complete manual
flight through every outcome. The browser session was sluggish; one diagnostic
sample in the lap view reported 1.0 FPS. It does not establish performance on a
normal target computer. The approved rendering settings were preserved rather
than changed for this packaging task. Landing, radio, and audio edge cases were
validated by the automated tests; no full touch-only or cross-browser validation
was performed in this release task.

## Asset integrity and package hygiene

- All **39** bundled upstream files match their recorded SHA-256 checksums.
- The glTF's **20** external dependencies (one binary buffer and 19 texture
  atlases) are present, and the buffer size matches its glTF declaration.
- Relative application imports were checked against exact filesystem case for
  Linux deployment; no missing or mismatched import paths were found.
- Every production file was fetched over HTTP, checked for status 200, and
  compared byte-for-byte with the built file. The initial check covered **30**
  served files, including scripts/styles, model/texture assets, notices, and the
  downloadable source archive.
- The generated source ZIP passed CRC validation; each entry matched its source.
- Credential-pattern and private-user-path scans found no matches in release
  text files. No environment files, credentials, account configuration, Git
  metadata/history, personal reference photographs, logs, caches, old patches,
  screenshots, or dependency folders are included in the release ZIP.
- Required upstream attribution and license texts remain intact. The build
  publishes corresponding source at `/source/FlightLab-source.zip` and notices
  at `/LICENSES.txt`, without adding an in-game control or changing the layout.

## Remaining deployment checks

No Vercel or GitHub account was accessed; no public deployment was attempted.
The configured production build is locally verified, but the account-specific
Vercel build and public URL must be verified after the owner deploys. Open the
deployed URL in a signed-out browser, check that the cockpit loads and controls
respond, and confirm that the license/source URLs are accessible. Browser/GPU
performance, pointer-lock permissions, and gesture-based audio restrictions
remain dependent on the visitor's environment.
