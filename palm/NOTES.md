# النخلة · The Palm

**Idea.** The mushaf is one palm. Every surah is a frond with exactly as many leaflets as it has ayahs (6,214 in Warsh, from the app's own copy), each leaflet's length following its ayah's; what is read or memorized turns to gold.

**The six views.** *Today*: the palm from the front, read from right to left. Page 294 is almost the middle of 604, so half is gold, half waits, and al-Kahf stands upright with its first ten leaflets gilded. *Goals*: one frond each; a leaflet is a hizb, ayah, page, night or Friday. *Talqin*: seedlings with one pair of leaflets, then two, then three; gold is the reciter, blue is you. *Memorized*: the crown from above, al-Fatiha and the short surahs in its heart, al-Baqarah outermost, so gold spreads outward; the coral leaflets are page 583. *Khatma*: the whole palm gold.

**Better than the current design.** Real light, metal and depth instead of flat line ornament; pictures that say something true about this user; no boxes: the stem, the frond and the ground hold what belongs together.

**In React Native.** Images: grey light maps of the palm and crown, each with a small map saying which surah and ayah a pixel belongs to. One Skia shader paints gold or waiting leaves from the user's progress, so any state needs no new picture. Smaller fronds, for any count: one rendered leaflet placed along a curve with Skia `drawAtlas`. SVG: hill, pointer, icons. Moves (Reanimated): a leaflet turns gold when its ayah is read; seedlings open stage by stage; on a khatma, gold runs through the crown. About 2 MB in all. The pictures here are finished stills of that system; the shader itself is not built yet.

**Colours.** Two ramps (waiting, gilded) worked out from the theme's own roles colour the grey maps: `shots/themes.jpg` shows six themes from one render.

**Fonts (OFL).** Aref Ruqaa for page titles, Almarai for everything else; `surah_name.ttf` for the surah's name.

**Rebuild.** `tools/` (Blender's `bpy`, then `art.py`, `build.py`).
