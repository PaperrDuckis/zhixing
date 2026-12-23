// The audio (about 30,000 files) lives on its own branch, "audio", so the code stays small. This puts it in public/audio. Without that branch the app uses the device's voice.
import { execSync } from 'node:child_process'
import fs from 'node:fs'
const run = c => execSync(c, { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1e9 }).toString()
if (!run('git ls-remote --heads origin audio').trim()) { console.log('No audio branch: speech will use the device voice'); process.exit() }
run('git fetch --depth 1 origin audio')
fs.mkdirSync('public/audio', { recursive: true })
run('git archive FETCH_HEAD | tar -x -C public/audio')
console.log(fs.readdirSync('public/audio').length, 'folders of audio')
