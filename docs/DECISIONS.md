# Decisions
| Decision | Why |
|---|---|
| HSK 3.0 syllabus of November 2025, not the 2021 standard or HSK 2.0 | It's the newest official list. The old level is kept as a separate field per word |
| Text files as the source of all content | Anyone can correct a sentence without touching code, and changes show up clearly in version control |
| Static site with hash routes | Free hosting anywhere, works offline, no server to maintain |
| One review card per word per skill | The brief asks for active and passive vocabulary to be told apart. Averages would hide the gap |
| Generated exercises counted separately from written ones | Multiplying templates to reach 12,000 would have been inflation |
| No pronunciation score | Browser tools can't score Mandarin pronunciation reliably. The app shows pitch and, if you turn it on, what a recognizer heard |
| Pinyin forced into the speech engine | Speech models misread characters with several readings. The app's own pinyin decides, so text and audio agree |
| Every audio clip checked by a speech recognizer | Listening to nearly 30,000 clips by hand wasn't possible |
| Repaired narrator model | The clearest narrator voice had never learned most neutral-tone syllables (the 生 in 学生). `tools/patch-narrator.py` estimates them from the ones it did learn. Misheard syllables on a hard set fell from 10.0% to 0.9% |
| "Familiar" and "known" are different | Familiar means the card is past learning, and is used to hide pinyin. Known means right answers at least a week apart, and is what the statistics count |
| Study time is stored per day and device | Two devices used on the same day add up instead of overwriting each other |
| Listening scores are kept apart from reading scores | Doing well on a text you read says little about hearing it |
| Narrator voice from a non-commercial corpus | Clearest free Mandarin voice found, and this is for personal study. The other engine can replace it |
| Updates ask first | A page that reloads by itself could lose a half-typed answer |
| AI tutor off by default, behind a passcode | It costs money per message, and an open URL would let strangers spend it |
| Practice papers built from course items | Real papers are copyrighted. They're labeled unofficial everywhere |
| Speech recognition off by default | Some browsers send recordings to their maker |
| Lesson dialogues, stories and scenes share one cast and timeline | `STORY_BIBLE.md` settles facts, so units written separately agree |
