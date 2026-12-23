# Where to pick up
1. Read PROGRESS.md, then KNOWN_ISSUES.md.
2. `npm install && npm run build && npm test`. All green is the starting point.
3. Work on TASKS.md from the top.

## Ten-minute check on a real device
1. Open the address in Safari, add it to the Home Screen, open it from there.
2. Play a dialogue. Lock the screen halfway, unlock, play again.
3. Settings → download HSK 1 audio. Turn on airplane mode, close the app fully, reopen. Do a lesson.
4. Pronunciation lab → record. Is the permission prompt sensible? Does your recording play back?
5. Write 谢谢 with a finger, and on the iPad with the Pencil. Then set **Write with → Pencil only** and rest your palm on the screen.
6. Settings → Back up. Does the share sheet offer Save to Files? Restore that file.
7. Turn the iPad sideways, and try it in Split View.

## Making audio again
Only needed after changing Chinese text. Models: Matcha `zh-baker` with the Vocos 22 kHz vocoder, Kokoro `multi-lang-v1_1` and SenseVoice, all from the k2-fsa/sherpa-onnx releases, unpacked into one folder (`m/` for Matcha). Python needs `sherpa-onnx numpy onnx`; `ffmpeg` must be installed.
```
npm run content && npm run audio
python tools/patch-narrator.py <models>      # once
python tools/tts.py --models <models>        # makes only what's missing
python tools/audio-report.py                 # updates TEST_REPORT.md
```

## Traps
- `src/lib/db.ts`: add a new version, never edit a shipped one, or existing progress is lost.
- Audio file names are a hash of speaker and text. Change a sentence and its clip has to be made again.
- `content/readings/*.txt` fixes apply to the whole project, not one file.
- Don't write to the database inside `useLive`.
- `docs/CONTENT_INVENTORY.md`, `CURRICULUM_MAP.md` and `COVERAGE_REPORT.md` are generated.
