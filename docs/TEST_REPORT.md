# Test report
Run on 23 December 2026 in a Linux container. Nothing here was run on a real iPhone or iPad.

| Check | Result | Command |
|---|---|---|
| Types | clean | `npm run typecheck` |
| Logic and content tests | 74 of 74 pass | `npm test` |
| Browser tests, Chromium at iPhone and iPad sizes | 18 of 18 pass | `npm run test:e2e` |
| Content validator | 0 errors, 14 warnings | `npm run content`. The warnings are texts slightly above their level and words whose neutral tone dictionaries disagree on; listed in `docs/validator-warnings.txt` |
| Independent code review | 25 findings, all addressed | |

**The live site** (https://paperrduckis.github.io/zhixing/) was opened in Chromium at iPhone size: it loads, plays a clip, and reopens with the network off, with no errors.

## What the browser tests do
Take a whole lesson from first word to result and reload it. Take the placement test. Sit an exam and reload halfway. Play a conversation to its end. Write characters with a simulated pencil, including the same one twice in a row. Overrule the grader and check no mistake is left behind. Record and see a pitch curve (with a simulated microphone). Use the pledge and its way out. Look up words by keyboard. Back up and restore. Work with the network off. Open every page at six screen sizes, light and dark, and check nothing is cut off.

## What the logic tests cover
Review scheduling, what counts as known, grading of typed Chinese and pinyin, tone changes in speech text, backup round trips and damaged files, two devices syncing after both were offline, sign-out during a sync, the tutor function's checks, every exercise for every unit having an answer, four options per question, exam assembly, and every conversation being reachable to an ending.

## Voices
Every clip is transcribed by a speech recognizer (SenseVoice) and compared with the intended syllables, ignoring tones. **A wrong tone would not be caught.**

<!-- audio -->
Still being made. Missing clips play in the device's own Mandarin voice.

| Pack | Clips made | Needed |
|---|---|---|
| Foundations | 191 | 191 |
| HSK 1 | 2,240 | 2,240 |
| HSK 2 | 2,170 | 2,170 |
| HSK 3 | 1,137 | 4,098 |
| HSK 4 | 3 | 6,499 |
| Conversations | 0 | 7,180 |
| Library | 1 | 6,798 |
| **All** | **5,742** | **29,176** |

| Voice | Length | Clips checked | Syllables misheard |
|---|---|---|---|
| Narrator | 4 or more syllables | 3,637 | 0.1% |
| Narrator | 1 to 3 | 891 | 4.2% |
| Characters | 4 or more syllables | 1,160 | 1.1% |
| Characters | 1 to 3 | 30 | 18.3% |

**Choosing the engine.** On 40 lines the first narrator garbled, the character engine (Kokoro) misheard 0.3% of syllables and the narrator engine (Matcha) 14.1%. The cause was neutral-tone syllables the narrator had never learned. After estimating them (`tools/patch-narrator.py`), on 80 lines full of such syllables:

| Narrator | Syllables misheard, of 658 |
|---|---|
| As downloaded | 66 (10.0%) |
| Repaired | 6 (0.9%) |

Some of the six are the recognizer writing a different character for the same sound (他 for 她).

Clips of one to three syllables are hard for the recognizer even when they're fine, so their numbers are less reliable.

## Not tested
- Safari on a real iPhone or iPad: installing, sound with the screen locked, microphone, Apple Pencil, storage over weeks.
- Sync against a live Supabase project. The tests use a simulated server.
- The AI tutor with a real key.
- Whether a native-speaking teacher agrees with the content.
