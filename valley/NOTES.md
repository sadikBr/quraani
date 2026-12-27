# الوادي (The Valley)

**Idea.** The app is one place, an earthen village in the High Atlas, and light means one thing everywhere: a lit window is something you have recited. The hour changes from page to page (first light, night by the pool, moonlight, sunrise); the meaning never does.

**Why it beats the current design.** Progress is a picture you read at once, not a ring or a bar: a goal is a house with a window for each part; memorization is thirty houses with a window for each page; a khatma ends with all 604 alight at sunrise. In «التلقين» each tower adds an ayah, and the water repeats it: that is your turn. No cards; things belong together because they share a wall, and a stone ledge parts the groups.

**Built in React Native**
- *Images:* one light map per scene, at 1170 px. All pictures here together: about 2 MB. The scenes are 3D (own terrain, path tracer, code in `art/`), so new views and seasons can be rendered.
- *Skia:* a short shader tints the light maps with the theme. Every window has known coordinates (`art/ksar.py` writes them), so windows, glow and the numbers are drawn live from the user's data and can be tapped. Long lists repeat the wall; the village can be zoomed.
- *SVG:* buttons, icons, ledge marker. *Text:* real text, always.
- *Moves (Reanimated):* a window lights when a page is done; the pool ripples; the sky drifts slightly on scroll; sunrise plays once.

**Colours.** The scenes are rendered as separate greyscale layers (sky light, first sun, lamps, mist) and coloured by role: `bg` to `main` for air and shade, `gold` for light. Dark themes get the hour before dawn, light themes the same valley in morning sun. The pictures here were graded with those layers in Python; the shader is still to be written.

**Fonts (OFL).** Aref Ruqaa for titles and numbers, IBM Plex Sans Arabic for the rest, the app's surah calligraphy.
