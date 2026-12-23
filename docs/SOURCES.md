# Sources and licenses
Everything the app ships that didn't start here, where it came from, and what the license asks.

| What | Used for | Source | License |
|---|---|---|---|
| HSK 3.0 word, character, handwriting and grammar lists (Nov 2025) | The syllabus (`syllabus/`) | [krmanik/HSK-3.0](https://github.com/krmanik/HSK-3.0), a community transcription of the official PDF 《新版HSK考试大纲（词汇、汉字、语法）》 | The repository states no license. Used as factual lists. **The official PDF could not be opened during development**, so the transcription hasn't been checked against it |
| complete-hsk-vocabulary | Dictionary, readings, legacy HSK 2.0 level (`data-src/complete.json`) | [drkameleon/complete-hsk-vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary) | MIT for the project; its definitions come from CC-CEDICT, CC BY-SA 4.0 |
| Make Me a Hanzi | Character structure and origins (`data-src/mmh.txt`) | [skishore/makemeahanzi](https://github.com/skishore/makemeahanzi) | See its COPYING: Unihan, CJKlib and CC-CEDICT data (dictionary), Arphic Public License (graphics) |
| hanzi-writer, hanzi-writer-data | Stroke order and handwriting | [chanind/hanzi-writer](https://github.com/chanind/hanzi-writer) | MIT code; stroke data Arphic Public License |
| Kokoro-82M v1.1-zh | Character voices in the audio files | hexgrad/kokoro, packaged by k2-fsa/sherpa-onnx | Apache 2.0 |
| Matcha-TTS "zh-baker" and Vocos vocoder | Narrator voice in the audio files | shivammehta25/Matcha-TTS, packaged by k2-fsa/sherpa-onnx | MIT code. Missing neutral-tone syllables were estimated by `tools/patch-narrator.py`. The voice was trained on the DataBaker corpus, **which is for non-commercial use**. Fine for personal study; replace the narrator (`FORCE=cast`) before any commercial use |
| SenseVoice | Checking the audio (not shipped) | FunAudioLLM/SenseVoice | Its own model license |
| React, Dexie, ts-fsrs, pinyin-pro, OpenCC (opencc-js), Tailwind, Vite | Code | npm | MIT or Apache 2.0 |

Lessons, stories, conversations, drills, grammar explanations and example sentences were written for this project with AI assistance. No textbook, test paper or reading library was copied.

## Practice papers
The number of items and the timing in `src/lib/exam.ts` follow third-party descriptions of the 2026 format, which don't agree on every detail: [Chill Chinese](https://chill-chinese.com/blog/new-hsk/), [HSK Story](https://hskstory.com/guides/what-is-hsk-30), [DigMandarin](https://www.digmandarin.com/new-hsk.html), [HanziMind](https://hanzimind.com/blog/new-hsk-3-0-guide). They are not official papers. Check chinesetest.cn before you sit a real exam.

## Privacy
All study data stays on the device unless you turn on sync. The AI tutor, if you set it up, sends the messages you type to Anthropic. Speech recognition is off until you turn it on, because some browsers send the recording to their maker.
