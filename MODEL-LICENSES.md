# V1.8 cockpit asset provenance

Selected **c172p-team C172P (detailed)** model assets come from the official FlightGear aircraft repository:
https://github.com/c172p-team/c172p/tree/63ba85273b7f44637eb4683dcdc8f97af7821653

License: **GNU General Public License, version 2 (GPL-2.0)**; full text at `third_party/c172p/LICENSE`. Complete upstream credits are preserved in `third_party/c172p/README.md`, including ludomotico, Gilberto Agostinho, Fernando Barbosa, Horacio and all other credited contributors. No claim of original authorship is made for these assets.

The selected editable AC3D meshes and PNG atlases are included at their original paths in `third_party/c172p/`. `SOURCE-MANIFEST.json` records the commit, Git blob hashes and SHA-256 checksums. All 39 included upstream files were verified against that commit's tree. No FlightGear flight dynamics, systems, sounds, Nasal scripts or commercial simulator files were imported.

`public/assets/v18/` contains the converted glTF, buffer, 19 local texture atlases and component manifest. Converted/modified model assets remain GPL-2.0. Preserve the credits and license; distribution of these assets or modified versions requires corresponding editable source and modification/conversion source under the GPL. This archive supplies the selected upstream source, conversion tools, visual adapter and complete FlightLab application source. Do not strip the source/license when redistributing the build or present the converted assets as proprietary.

Adaptations made for FlightLab on 2026-10-21:

- AC3D polygon triangulation, UV conversion, creased normals, baked hierarchy transforms and local glTF output.
- Two Loop subdivision levels on the two front seat upholstery meshes, preserving per-face UVs.
- Runtime coordinate fit, incompatible rudder-trim/alternative-state exclusion, and removal of imported static gauge indications.
- Live instrument faces/needles, new bezels/lenses, blank covers, call-sign plate and fixed read-only radio digits.
- Custom coaming, compass binnacle, webbing/buckle, garment surfaces, floor backing and pedal placement.
- Material adaptation, derived normal/roughness maps, lighting, animation pivots and batching.

After installing the existing project dependencies, rebuild the model with `node tools/convert-cockpit.mjs`. It uses bundled `third_party/c172p` source by default. The AC3D parser and upholstery helper are also supplied in `tools/`; Blender and FlightGear are not required.

The user's reference photographs were used only for comparison, not embedded or converted into simulator textures. No paid asset was purchased. Existing exterior assets retain their prior notices in `docs/ASSETS.md`.

The visual base is a **172P**, adapted to the existing analog 172N training configuration. It is not a dimensionally verified 1978 172N replica. Licensing does not certify aircraft accuracy or flight procedures.
