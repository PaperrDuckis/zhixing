// node tools/preview.mjs → build/preview: the built app for hosts that run it in a frame without a service worker (a claude.ai page). The audio made so far is packed into a few files.
import fs from 'node:fs'
import path from 'node:path'
const O = 'build/preview'; fs.rmSync(O, { recursive: true, force: true })
fs.cpSync('dist', O, { recursive: true, filter: s => !/dist\/(audio|sw\.js|workbox-.*|.*\.webmanifest)(\/|$)/.test(s) })
const idx = JSON.parse(fs.readFileSync('public/audio/index.json')).packs, map = {}, packs = {}; fs.mkdirSync(O + '/audio')
let total = 0
for (const [p, ids] of Object.entries(idx)) {
  if (ids.length < 50) continue
  const parts = [], at = {}; let n = 0; packs[p] = []
  for (const id of ids) { const b = fs.readFileSync(`public/audio/${id.slice(0, 2)}/${id}.mp3`); if (total + b.length > 38e6 || n + b.length > 30e6) break; at[id] = [n, b.length]; parts.push(b); n += b.length; total += b.length; packs[p].push(id) }
  if (parts.length) { fs.writeFileSync(`${O}/audio/${p}.mp3`, Buffer.concat(parts)); map[p] = at }
}
fs.writeFileSync(O + '/audio/index.json', JSON.stringify({ packs })); fs.writeFileSync(O + '/audio/map.json', JSON.stringify(map))
const shim = `<script>
// This preview keeps its voices in a few large files. Clips are cut out of them here, so the app itself is unchanged.
{ const got = new Map(), D = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'src'); let last
  Object.defineProperty(HTMLMediaElement.prototype, 'src', { ...D, set(v) { const m = /audio\\/\\w\\w\\/(\\w+)\\.mp3$/.exec(v), g = m && got.get(m[1]); if (g) { if (last) URL.revokeObjectURL(last); v = last = URL.createObjectURL(new Blob([new Uint8Array(g[0], g[1], g[2])], { type: 'audio/mpeg' })) } D.set.call(this, v) } })
  const F = window.fetch; window.fetch = (u, o) => { const m = /audio\\/\\w\\w\\/(\\w+)\\.mp3$/.exec(u?.url ?? u), g = m && got.get(m[1]); return g ? Promise.resolve(new Response(new Uint8Array(g[0], g[1], g[2]), { headers: { 'content-type': 'audio/mpeg' } })) : F(u, o) }
  F('./audio/map.json').then(r => r.json()).then(async M => { for (const p in M) { const b = await (await F('./audio/' + p + '.mp3')).arrayBuffer(); for (const id in M[p]) got.set(id, [b, ...M[p][id]]) } }).catch(() => {}) }
</script>`
let h = fs.readFileSync(O + '/index.html', 'utf8').replace(/<link rel="manifest"[^>]*>/, '')
h = h.replace('</title>', '</title>\n<meta name="claude:search" content="A Mandarin Chinese course as an app: 80 units from first sounds to HSK 4, with a placement test, lessons, spaced-repetition flashcards, handwriting, pronunciation, 250 branching conversations, graded stories and practice papers. Calm, minimal look in light and dark. Similar to Duolingo, Du Chinese or HelloChinese. Progress is kept in the browser.">').replace('<script type="module"', () => shim + '\n<script type="module"')
fs.writeFileSync(O + '/index.html', h)
const list = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? list(path.join(d, e.name)) : [path.join(d, e.name)])
const fsz = list(O); console.log(fsz.length, 'files', Math.round(fsz.reduce((a, f) => a + fs.statSync(f).size, 0) / 1e6), 'MB, clips', Object.values(packs).map(x => x.length).join('+'))
