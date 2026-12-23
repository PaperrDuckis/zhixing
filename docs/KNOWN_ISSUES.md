# Known issues and limits

## Content
- **No native-speaking teacher has reviewed any of this.** It was written with AI assistance and then read by separate AI reviewers, who corrected thousands of lines. Their logs are in `docs/review/`, and each ends with points for a human to judge. When a teacher or friend disagrees with the app, believe them.
- The word and grammar lists come from a community transcription. The official PDF couldn't be opened from the machine this was built on.
- Prices, ticket rules, visa and residence rules, app behavior and public holidays change. Texts about them are for language practice. Check anything you'll rely on. Two that change soon: Shanghai's green-plate policy is due to end on 31 December 2026, and new railway refund rules start on 28 December 2026.
- Pinyin is generated from the text, with about a thousand hand-made corrections. A character with several readings can still be wrong somewhere.
- Neutral tones follow the dictionary in most places (知道 zhīdao, 朋友 péngyou). Dictionaries differ on some words (说法, 太阳, 心里), and so does the app.
- Practice papers are built from course material and have text where the real exam has pictures. A pass here doesn't predict a pass there.

## Audio
- All voices are synthesized. A recognizer checked every clip, but it can't hear a slightly wrong tone. See TEST_REPORT.md for the measured error rate.
- The narrator voice comes from a corpus licensed for non-commercial use.
- Some short collocations have no clip and use the device's Mandarin voice, so the voice changes. An iPhone without a Chinese voice installed stays silent there (Settings → Accessibility → Spoken Content → Voices → Chinese).

## App
- Tested in Chromium at iPhone and iPad sizes. **Not yet tried on a real iPhone or iPad**, so Safari's own habits with sound, the microphone and storage are untested.
- Sync is tested against a simulated server, not a live Supabase project.
- The AI tutor's checks and error paths are tested. No real conversation has been run, because that needs your key.
- Study time per day merges by taking the larger number, so studying on two devices on the same day before a sync undercounts.
- If the same card is reviewed on two offline devices, the newer review wins. The other stays in the history.
- iOS doesn't let web apps send reliable reminders at a set time, so there are none.
- Open answers (speaking, long writing) are self-checked against a model. The app doesn't pretend to grade them.
