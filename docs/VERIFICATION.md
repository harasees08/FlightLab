# Release verification — 2026-11-30

## Selected version and preservation

The active simulator was checked against the saved rollback record and the
subsequent physical-checklist source. This release retains the approved detailed
V1.8 cockpit plus the later physical lap checklist. Retired V1.9 experiments and
the separate notebook portfolio export were not used as the simulator source.

The base deployment package and active simulator were checkpointed before the
question-bank update. Of the 105 originally preserved files, **102 remain byte
identical**. The only changed existing files are src/sim/RadioCheckpoint.ts,
src/ui/RadioQuiz.ts, and 	ests/radio.test.ts. The added application module
src/sim/ProcedureQuestions.ts holds the original question plus ten new items;
the added dialog fixture and question-bank documentation support verification.

The physics, cockpit controls, instruments, scenery, checklist, audio, landing
rules, CSS, assets, and original build configuration/lockfile remain unchanged.
The deployment metadata, license/source packaging step, and documentation from
the base package are retained. No dependencies or accounts were added.

## Installation, tests, and build

- Clean dependency installation succeeded with Node **24.22.1**, npm **11.19.1**,
  and pinned pnpm **11.25.0**, using `install --frozen-lockfile`.
- All **41 automated tests passed**, with no failures or skips.
- Tests cover simplified flight response and numerical stability, flap limits,
  engine configuration, checklist physical-interaction requirements and
  invalidation, horn hysteresis and muting, printed-page UV/ray picking,
  traffic-question pause/resume, transformed runway boundaries, gear contact,
  landing classification, braking/steering, rollout, and reset.
- Strict TypeScript checking and the production Vite build succeeded.
- Production build: **32 modules**, app JavaScript **141.52 kB** (gzip **48.34 kB**),
  Three.js chunk **557.53 kB** (gzip **142.24 kB**), CSS **14.03 kB** (gzip **3.96 kB**).
- The existing warning about a vendor chunk larger than 500 kB remains. It is an
  advisory, not a failed build. Dependencies were not upgraded as part of packaging.

## Production browser smoke test (base release)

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

## Question-bank browser checks

The actual updated RadioQuiz component was exercised through its development
fixture in external Chrome. All 11 titles, prompts, sets of choices, answer keys,
and explanations rendered. Each new item was answered incorrectly to verify the
correct A/B/C/D highlight and dynamic feedback letter; all then continued to the
resumed state. Correct-answer feedback was also checked. Each new question reset
disabled/selected/feedback state correctly. There were no browser console errors.

At 390 x 844 CSS pixels, the original long question and its feedback fit the
dialog without horizontal overflow, and Continue worked. The existing dialog
styling and scrolling behavior were retained. These UI checks use the real
component with deterministic question selection; the production run still uses
the original approach-distance trigger and random selection.

Automated coverage includes all 44 answer paths, every question as an initial
selection, every permitted next-question selection, no immediate repeat on
Retry, one selection per run, and reset during unanswered/feedback states.
See QUESTION-BANK.md for the bank and FAA references.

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
