# Progress
Words used here: **tested** has an automated test or was checked in a browser. **Implemented** works in a browser but has no test of its own. **Needs a service** is written and tested against a stand-in, never against the real thing.

| Part | State | Notes |
|---|---|---|
| Foundations and HSK 1–4, 80 units, 312 lessons | Tested | Validator: format, pinyin, level, answer keys. AI-reviewed, no human review |
| Word and grammar coverage | Tested | 2,026 of 2,026 words, 339 of 339 grammar items; COVERAGE_REPORT.md |
| 250 conversations | Tested | Every turn reachable, every path ends. One played to its end in the browser test |
| Stories, everyday texts, listening library | Tested | Format and questions by the validator |
| Placement, up to nine skills scored separately | Tested | Handwriting and speaking are optional; speaking is self-rated. A thin sample per skill: a starting point, not a certificate |
| Daily plan, recovery / structured / immersion paths | Tested | |
| Spaced review, four skills per word | Tested | FSRS |
| Lessons, exercises, grading, mistake notebook | Tested | |
| Handwriting with stroke check | Tested | With a simulated pencil. Not with a real Apple Pencil |
| Pronunciation lab: recording, pitch curve, tone pairs | Tested | No score on purpose. Not on a real iPhone microphone |
| Practice papers, 20 | Tested | Unofficial |
| Shanghai map and 14 missions | Implemented | Drawn map, no live data |
| Business course, culture | Implemented | |
| Language pledge, emergency English, countdown | Tested | |
| Statistics | Tested | |
| Backup, restore | Tested | |
| Offline after one visit | Tested | In Chromium |
| Update button when a new version is out | Implemented | Not tried across two published versions |
| Sync between devices | Needs a service | Supabase project |
| AI tutor | Needs a service | Anthropic key. Works without it as a prompt to copy |
| Audio | See TEST_REPORT.md | Missing clips use the device's Mandarin voice |
| Published on the web | GitHub Pages | https://paperrduckis.github.io/zhixing/ , rebuilt by every push to `main` |
