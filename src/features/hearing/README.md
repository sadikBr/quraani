# التسميع بالصوت

The reciter recites from memory; the phone listens and says of each word whether it was recited.

- `modules/hearing` (Kotlin, Android only): the microphone, cut at pauses, read by a speech model on the phone. Nothing is recorded or sent.
- The model: `Abdou/quran-asr-small` (MIT, 36 MB), copied to this repository's release `hearing-model-1` and downloaded when the feature is turned on (`model.ts`). It writes letters without marks, in Hafs and Warsh.
- `follow.ts` (pure): follows the recitation through the mushaf as a teacher would. It goes on only over words that were said, and holds at a word left out or changed until it is said right, or the reciter says it was. A word not made out is a doubt (`unclear`): it holds nothing, unless three come in a row.
- `results.ts` (pure): what a recitation comes to. `live.tsx`, `result.tsx`: the two pages.
- `hearing-screen.tsx`: choosing what to recite, the recitation, and its result. Nothing reaches the user's record until they say so.

## Turning it off

- For one user: the switch on the screen itself (it removes the model too).
- For everyone, without a new version: set `"enabled": false` in `remote/hearing.json` on `main`. The app reads it when the feature is opened (`store.ts`).

## How good it is

`.github/workflows/voice-check.yml` runs the model over seven Warsh reciters it was not trained on (run it by hand from Actions), and `tools/voice-check/measure.ts` measures the judging. December 2026, correct recitations held at a mistake that was not one, and planted mistakes held at:

| | words to a false stop | a word left out | a word changed | an ayah left out |
|---|---|---|---|---|
| studio recordings | 211 | 78% | 69% | 97% |
| the same, noisy, as in a room | 127 | 67% | 63% | 97% |
| the same, a third higher | 123 | 72% | 64% | 96% |

In Hafs, over seven reciters (some of whom the model may have been trained on): 433 words to a false stop, a word left out 72%, changed 67%, an ayah 97%; noisy 261, 69%, 61%, 96%; a third higher 122, 77%, 64%, 96%. (`voice-check.yml`, with the riwayah.)

Nearly all the other planted mistakes come out `unclear`. A few recitations in a hundred lose their last word, and end a few seconds later. All of them are professional reciters: ordinary voices are not measured. Vowels, madd and tajweed are not judged.

After a change to `modules/hearing`, run `.github/workflows/voice-emulator.yml` by hand: it turns the feature on in the released app on an emulator, and has it hear a recorded surah.
