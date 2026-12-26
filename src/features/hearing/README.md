# التسميع بالصوت

The reciter recites from memory; the phone listens and says of each word whether it was recited.

- `modules/hearing` (Kotlin, Android only): the microphone, cut at pauses, read by a speech model on the phone. Nothing is recorded or sent.
- The model: `Abdou/quran-asr-small` (MIT, 36 MB), copied to this repository's release `hearing-model-1` and downloaded when the feature is turned on (`model.ts`). It writes letters without marks, in Hafs and Warsh.
- `follow.ts` (pure): follows the recitation through the mushaf and judges each word: `ok`, `wrong`, `missed`, or `unclear` (a doubt, never told as a mistake).
- `hearing-screen.tsx`: choosing what to recite, the recitation, and its result. Nothing reaches the user's record until they say so.

## Turning it off

- For one user: the switch on the screen itself (it removes the model too).
- For everyone, without a new version: set `"enabled": false` in `remote/hearing.json` on `main`. The app reads it when the feature is opened (`store.ts`).

## How good it is

`.github/workflows/voice-check.yml` runs the model over seven Warsh reciters it was not trained on (run it by hand from Actions), and `tools/voice-check/measure.ts` measures the judging. December 2026, share of correctly recited words told as mistakes, and of planted mistakes found:

| | false alarms | a word left out | a word changed | an ayah left out |
|---|---|---|---|---|
| studio recordings | 1.2% | 77% | 64% | 95% |
| the same, noisy, as in a room | 1.5% | 66% | 59% | 90% |
| the same, a third higher | 1.6% | 73% | 62% | 88% |

Nearly all the other planted mistakes come out `unclear`. All of them are professional reciters: ordinary voices are not measured. Vowels, madd and tajweed are not judged.

After a change to `modules/hearing`, run `.github/workflows/voice-emulator.yml` by hand: it turns the feature on in the released app on an emulator, and has it hear a recorded surah.
