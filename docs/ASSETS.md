# Asset provenance

The detailed cockpit uses selected c172p-team C172P assets at upstream commit
`63ba85273b7f44637eb4683dcdc8f97af7821653`, adapted to FlightLab's analog
172N-inspired presentation. The model is not an exact, dimensionally verified
1978 C172N replica. See `MODEL-LICENSES.md` and the preserved upstream credits,
license, editable AC3D/PNG files, and checksum manifest in `third_party/c172p/`.

The converted model, binary buffer, and 19 local texture atlases are in
`public/assets/v18/`. Conversion code is in `tools/`; the runtime appearance
adapter is in `src/scene/`. Run `node tools/convert-cockpit.mjs` after installing
dependencies to regenerate the model. FlightGear flight dynamics, systems,
sounds, and scripts were not imported.

`public/assets/v16/broadleaf-cluster.png` and `aviation-leather.png` were generated
for FlightLab on 2026-10-21 using image generation. They are artistic textures,
not photographs or calibrated material scans. Geometry, landscape placement,
instrument textures, labels, and the physical lap checklist are also generated
or drawn locally by application code. No runtime image-generation service is used.

The user's reference photographs were used for comparison only and are not
embedded in this simulator. Three.js and its imported helpers are MIT-licensed;
the license is retained in `licenses/Three.js-MIT.txt`. All attribution required
by upstream asset licenses is preserved. No blanket replacement license is
assigned to the project by this packaging step.
