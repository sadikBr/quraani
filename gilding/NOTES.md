# التذهيب (Gilding)

**The idea.** The app is a rabʿa, the Quran bound in thirty volumes in an inlaid chest. Every ornament is already pressed blind into the leather; what you read, revise and memorize is gilded, from the right, piece by piece.

**Why it is better than the current design**
- Ornament now has weight and does work: gold is done, bare leather waits, enamel is what you press.
- The five goals are five gilded bands. Talqin is an inlaid pyramid: gold for the reciter, mother-of-pearl for your turn. «محفوظك» is the chest itself, one pattern running across thirty covers.
- Groups are held by materials (leather, leaf, walnut), not boxes.
- The twelve-fold pattern is constructed exactly; the lacing truly alternates over and under.

**How it is built in React Native**
- *Images (expo-image / Skia, WebP):* each object is drawn twice under the same light, blind and gilded: cover, five bands, star stamp, rosette, thirty covers, chest, book, clasp, bar.
- *Skia:* the gilded picture is shown through a clip made of the pattern's own pieces, so progress is live. The 114 calligraphic titles are small relief pictures made from the surah font.
- *Text, icons, buttons:* ordinary components.
- *Moves:* a new piece of gold settles when a portion is finished (Reanimated); a soft light crosses the gold as the phone tilts, by fading between two lit versions.

**Any colour theme.** The art is a grey light picture plus a material mask. A small Skia shader gives each material a dark-to-light ramp made from the theme's roles: leather from card/soft or main, leaf from bg/card, gold and walnut from gold, enamel from main, deepened until white reads on it. Screens A and F are the same render, coloured twice.

**Fonts (OFL).** Amiri for names and titles; Markazi Text for everything else and for all numbers; the app's own surah-name font on the cover.

In these mock-ups each page's art is one picture; the app would use separate pieces. `src/` holds the code; `shots/themes.png` shows one render in six themes.
