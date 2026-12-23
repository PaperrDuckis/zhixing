# Architecture
A static site. Everything needed to study is in the build, runs in the browser and works offline. Two optional pieces need a server: sync (your own Supabase project) and the AI tutor (one serverless function).

```
content/*.txt, *.json   what authors write
      │  tools/build-content.mjs   parses, validates, adds pinyin, writes docs/COVERAGE_REPORT.md
      ▼
public/content/*.json   what the app reads        public/audio/**.mp3   made by tools/tts.py
      │
src/lib   data and rules (no React)  →  src/ui  shared parts  →  src/pages  screens
      │
IndexedDB (Dexie)  ⇄  optional Supabase table `records`
```

| Part | File | Job |
|---|---|---|
| Content | `src/lib/content.ts` | Loads the JSON, caches it in memory |
| Database | `src/lib/db.ts` | Tables: cards, reviews, attempts, mistakes, progress, notes, time, kv |
| Scheduler | `src/lib/srs.ts` | FSRS. One card per word **and skill** (recognize, hear, recall, pinyin, tones, write), so "I can read it" never counts as "I can say it" |
| Exercises | `src/lib/exercises.ts` | Builds items from reviewed sentences |
| Grading | `src/lib/grade.ts` | Accepts listed alternatives, traditional characters, punctuation differences, tone numbers or marks |
| Daily plan | `src/lib/study.ts` | Picks today's blocks from what's due, the path and the minutes available |
| Placement | `src/lib/placement.ts` | Adaptive check of nine skills, each with its own level. Speaking and handwriting are self-rated or optional |
| Exams | `src/lib/exam.ts` | Twenty fixed papers (seeded), timed, resumable |
| Audio | `src/lib/audio.ts` | Clip by hash of speaker and text; falls back to the device's Mandarin voice |
| Pitch | `src/lib/pitch.ts` | Draws the pitch of your recording over the model's. Gives no score |
| Backup, sync | `src/lib/backup.ts`, `sync.ts` | Merge row by row, newest wins, never delete |
| Tutor | `api/tutor.ts` | Holds the API key and a passcode. The browser never sees the key |

**Routes** are hashes (`#/unit/h2-05/a`), so the build works from any folder of any static host.

**Updates.** The service worker keeps the old version until the learner taps "Update". Study data is in IndexedDB, which updates don't touch. Schema changes go through Dexie versions.

**Offline.** The first visit stores the app, lessons, dictionary and stroke order (about 19 MB, a third of that over the network). Audio is stored as it's played, or in packs from Settings.

**Adding content** needs no code: write a text file as described in CONTENT_STANDARDS.md, run `npm run content`, fix what the validator reports, then `npm run audio`.
