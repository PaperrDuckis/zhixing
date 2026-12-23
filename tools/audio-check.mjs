// Compare build/audio-check.json (what a recognizer heard) with the syllables we asked for. Toneless edit distance per clip.
import fs from 'node:fs'
import { pinyin } from 'pinyin-pro'
const L = JSON.parse(fs.readFileSync(new URL('../build/audio-check.json', import.meta.url)))
const N = s => s.replace(/r?\d$/, '').replace('shui', 'shei').replace(/^lue$/, 'lve').replace(/^nue$/, 'nve')
const dist = (a, b) => { let p = b.map((_, i) => i + 1); p.unshift(0); a.forEach((x, i) => { const q = [i + 1]; b.forEach((y, j) => q.push(Math.min(q[j] + 1, p[j + 1] + 1, p[j] + (x === y ? 0 : 1)))); p = q }); return p[b.length] }
let syl = 0, bad = 0; const rows = [], by = {}
for (const x of L) {
  const want = x.say.filter(s => /^[a-z]+\d$/.test(s)).map(N), heard = pinyin(x.heard.replace(/[^\u3400-\u9fff]/g, ''), { type: 'array', toneType: 'none', v: true }).map(s => s.replace('ü', 'v')).map(N), hw = heard.filter((h, i) => !(h === 'er' && !want.includes('er')))
  const d = dist(want, hw), k = x.who ? 'cast' : 'narrator', len = want.length <= 2 ? 'short' : 'long'; const b = by[k + ' ' + len] ??= { clips: 0, syllables: 0, errors: 0, perfect: 0 }; b.clips++; b.syllables += want.length; b.errors += d; b.perfect += +(d === 0)
  if (d) rows.push([d / want.length, `${x.who || '-'}\t${x.text}\t→ ${x.heard}\t${x.id}`])
}
console.table(by)
rows.sort((a, b) => b[0] - a[0]); console.log(rows.slice(0, +(process.argv[2] ?? 25)).map(r => r[0].toFixed(2) + '\t' + r[1]).join('\n'))
