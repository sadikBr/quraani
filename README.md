# Design library

Three complete designs drawn for the app in December 2026. Each folder holds six screens
(`*.dc.html`), their pictures (`assets/`), the notes on how to build it (`NOTES.md`), the code
that made the pictures (`source/`), and one picture of all six screens (`overview.jpg`).

- `gilding/` (التذهيب): built into the app as its second design.
- `palm/` (النخلة): kept for later.
- `valley/` (الوادي): kept for later.

## The gilding pieces in the app

`gilding/source/pieces.py` models each object once blind and once gilded, `light.py` lights them
(Blender's Python module, in `env/`), and `export.py` writes the pictures into the app's
`assets/gilding/`. The scripts work in `/tmp/craft`: copy the folder there, then run
`./pieces.sh <piece> ...` and `python3 export.py bands cover chest inlays wood leather lens book`.
