# FlightLab

FlightLab is an interactive browser-based cockpit and final-approach study built
with TypeScript, Three.js, and Vite. It combines a detailed analog cockpit,
state-driven instruments, a physical lap checklist, and a simplified flight and
landing model. It began as a personal project to explore landing practice and
aircraft configuration decisions.

This package contains the latest approved **simulator**: the detailed cockpit
restored from V1.8, followed by the physical lap-checklist update and an 11-question
randomized procedure checkpoint. It is
a complete standalone project, not a patch. The separate engineering-notebook
portfolio website and main portfolio are not included. Experiments that were
subsequently rolled back have not been reintroduced. No public deployment or
historical GitHub activity is claimed by this package.

## Features

- A locally loaded, adapted C172P cockpit presented as a C172N-inspired analog
  training configuration, with textured landscape and airport scenery.
- A 120 Hz fixed-step simplified flight model with lift, drag, thrust, banked
  turns, fuel/mixture effects, flap travel, trim, and stall behavior.
- Live airspeed, attitude, altitude, turn, heading, vertical-speed, and RPM
  instruments, plus compass and supporting fuel/oil indications.
- Six clickable cockpit controls: carburetor heat, throttle, mixture, flaps,
  fuel selector, and restraint buckle.
- A spiral-bound 3D lap checklist with four manual confirmations tied to correct
  aircraft state and physical control use. Flaps and airspeed are separate
  landing-configuration targets.
- One randomly selected four-choice procedure question per run from an 11-item
  bank. Retry avoids an immediate repeat; each answer has feedback. See
  docs/QUESTION-BANK.md for topics and references.
- Three-point gear contact, runway-boundary checks, rollout evaluation, and
  successful/rough/failed landing debriefs.
- Synthesized stall warning, pause/reset, mouse look, and inspection presets.

Flight dynamics, ground contact, instruments, and training thresholds are
simplifications. This project is not a certified flight simulator or a substitute
for instruction or aircraft procedures. Decorative radio digits are not a radio
tuning system. No runtime API, account, analytics service, or backend is required.

## Requirements

- Node.js **24.x** (the package pins this major version for Vercel).
- npm, included with Node.js; commands below fetch pinned pnpm **11.25.0**.
- A desktop browser with WebGL 2 and hardware acceleration. A keyboard and mouse
  are needed for the full control scheme. Small-screen layouts are retained,
  but there is no complete touch-only flight-control scheme.

## Extract and run locally

1. Extract `FlightLab_Final.zip` using **Extract All**. Open its `FlightLab`
   folder; this is the folder containing `package.json` and `vercel.json`.
2. Open a terminal in that folder. Run:

```sh
npx --yes pnpm@11.25.0 install --frozen-lockfile
npm test
npm run build
npm run preview
```

Open **http://127.0.0.1:4173/** while the preview command is running. If that port
is occupied, use `npm run preview -- --port 4188`. Stop the server with Ctrl+C.
For development, use `npm run dev` and open http://127.0.0.1:5173/.
Do not open `index.html` directly with a `file://` URL.

`npm run build` creates `dist/`, including the model, textures, licensing notices,
and downloadable corresponding source. `dist/` is intentionally generated rather
than committed. Dependency packages are downloaded from the lockfile; portable
source packages do not bundle `node_modules/`.

## Deploy through your Vercel account

This is a static **Vite** project served at the root of its own deployment.
There is no server process, database, runtime secret, or simulator sub-route to
configure. The included `vercel.json` sets:

| Setting | Value |
| --- | --- |
| Framework Preset | Vite |
| Root Directory | The folder containing `package.json` |
| Node.js | 24.x, also set in `package.json` |
| Install Command | `npx --yes pnpm@11.25.0 install --frozen-lockfile` |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Application environment variables | None |

### Option A: deploy the extracted folder, without GitHub

From the extracted `FlightLab` directory:

```sh
npx --yes vercel@latest login
npx --yes vercel@latest
```

Sign in to your own account when prompted. Select your account/team, create a
new project (or deliberately select your intended existing simulator project),
and use `./` as the code directory. Keep the Vite settings above. This creates a
preview deployment; open its URL and test the cockpit. When ready to publish:

```sh
npx --yes vercel@latest --prod
```

Use the resulting production URL for your application. Open it in a signed-out
or private browser window to confirm it is publicly accessible; adjust your
project's Deployment Protection settings if your chosen account restricts it.
No Vercel account or project has been accessed as part of preparing this ZIP.

### Option B: GitHub and the Vercel dashboard

1. Create your repository and upload/commit the **contents** of the extracted
   `FlightLab` folder, including dotfiles, `public/`, `third_party/`, `tools/`,
   and the lockfile. If you instead commit the enclosing folder, select
   `FlightLab` as the Vercel Root Directory.
2. In your Vercel dashboard choose **Add New → Project**, import that repository,
   select **Vite**, and confirm the settings in the table.
3. Leave application environment variables empty and choose **Deploy**.
4. Test the resulting URL in a signed-out browser before submitting it.

The `.gitignore` excludes dependencies, local builds, account-linking files,
environment files, and logs. No Git history, remote repository, account tokens,
or invented commits are supplied. Do not upload older patches over this release.

Official references: [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite),
[Vercel CLI deployments](https://vercel.com/docs/cli/deploy),
[build configuration](https://vercel.com/docs/project-configuration/vercel-json),
and [Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions).

## First flight and controls

The configuration challenge deliberately starts **paused**, with an unlatched
restraint and incomplete aircraft configuration. This is not a loading failure.
Use **? → Lap** or **? → Checklist detail** to inspect the physical checklist,
click the belt buckle to secure it, and use **Space / Forward** to recenter.
The restraint must be physically secured before resuming. Use the physical
fuel selector, red mixture knob, and carburetor-heat control, then click the
corresponding printed checklist lines to confirm the correct states. Accessible
controls change the aircraft state but do not award physical-interaction credit.

| Input | Action |
| --- | --- |
| W / S | Elevator |
| A / D | Bank |
| Q / E | Rudder / ground steering |
| + / − | Throttle |
| [ / ] | Flap command in 10-degree steps |
| I / K | Elevator trim |
| P | Pause / resume |
| R | Reset approach |
| C | Show / hide lap checklist |
| Space | Recenter forward view |
| Mouse drag / right-drag | Look around / free-cursor look |
| Click highlighted controls | Operate cockpit configuration |

The help panel documents the current controls and view presets. Pointer lock
may require a click and browser permission; drag look remains available when
pointer lock is refused. Browser audio also requires a user gesture. The traffic
exercise pauses the simulation until answered and continued. Changing browser
tabs pauses active flight.

## Source structure and asset licenses

```text
src/             Application, flight model, cockpit, input, UI, audio
tests/           Automated regression tests and retained browser fixtures
public/assets/   Runtime model and local textures
third_party/     Original editable cockpit model, license, credits, checksums
tools/           Model conversion and deployment-source packaging tools
licenses/        Third-party license texts
docs/            Asset provenance and release verification
```

The cockpit is based on **c172p-team C172P** assets at commit
`63ba85273b7f44637eb4683dcdc8f97af7821653`, under **GPL-2.0**. Converted/modified
assets retain that license and attribution. The selected editable AC3D/PNG
source, conversion code, runtime adapters, and complete application source are
included. Preserve these notices and source when redistributing. See
`MODEL-LICENSES.md`, `third_party/c172p/README.md`, and `docs/ASSETS.md`.
Three.js and its imported helpers are MIT-licensed; its license is in `licenses/`.
No blanket replacement license is assigned by this packaging step.

Before bundling, the build generates `public/source/FlightLab-source.zip` from
the current source, assets, lockfile, and notices. It excludes dependencies,
build output, account files, secrets, and itself. Vite copies it into the deployed
site at **`/source/FlightLab-source.zip`**; notices are at **`/LICENSES.txt`**.
This keeps corresponding source available alongside the licensed model even
before you publish a GitHub repository. Do not remove these deployed files.
After installing dependencies, `node tools/convert-cockpit.mjs` can regenerate
the cockpit assets; Blender and FlightGear are not required.

## Verification and limitations

See `docs/VERIFICATION.md` for the checks actually completed for this package.
The release is prepared for deployment; a live Vercel deployment must still be
checked by you. Performance depends on browser/GPU, and the detailed WebGL scene
can be demanding. A large Three.js vendor-chunk build advisory is retained;
it is not a build failure. No usage analytics or measured learning outcomes are
claimed in this package.
