// Lists every clip the app can ask for → build/audio-jobs.json: [{id, text, who, pack, say}]. tools/tts.py turns that into mp3 files.
import fs from 'node:fs'
import path from 'node:path'
import { Lang } from './lang.mjs'
import { sayOf } from './say.mjs'
const ROOT = path.resolve(import.meta.dirname, '..'), J = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'))
/** must stay identical to hash() in src/lib/util.ts (test/audio.test.ts checks this) */
export function hash(s) { let a = 0x811c9dc5, b = 0x1234567; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ (c + i), 0x01000193) } return (a >>> 0).toString(36).padStart(7, '0') + (b >>> 0).toString(36).padStart(7, '0') }
const HAN = /[\u3400-\u9fff]/
const tk = l => /[（(【]/.test(l.zh) ? undefined : l.t // stage directions in brackets are not read aloud
export function jobs() {
  const out = new Map(), lang = new Lang(Object.fromEntries(J('public/content/lexicon.json').filter(w => w.w.length > 1).map(w => [w.w, w.py]))), bad = [], add = (pack, text, who = '', t) => { if (!text || !HAN.test(text)) return; if (who === '旁白') who = ''; const id = hash(`${who}|${text}`); if (out.has(id)) return; const r = sayOf(t ?? lang.tokens(text.replace(/[（(【][^）)】]*[）)】]/g, ''))); if (r.bad.length) bad.push(`${text}: ${r.bad}`); out.set(id, { id, text, who, pack, say: r.say }) }
  const C = 'public/content/', plan = J(C + 'plan.json'), words = J(C + 'lexicon.json')
  for (const w of words) { const p = w.l ? 'L' + w.l : 'F'; add(p, w.w, '', [[w.w, w.py]]); add(p, w.zh, '', w.tk); for (const m of w.more) add(p, m.zh, '', m.t) } // collocation chips fall back to the device voice: 4,500 more clips for two-word phrases aren't worth the download
  for (const { id, level, ready } of plan) { if (!ready) continue; const u = J(`${C}units/${id}.json`), p = level ? 'L' + level : 'F'; for (const l of [...Object.values(u.mini ?? {}).flatMap(m => m.lines), ...u.story, ...(u.reading?.lines ?? []), ...u.speak]) add(p, l.zh, l.who, tk(l)); for (const n of u.natural) { add(p, n.book); add(p, n.natural) } for (const x of u.translate) add(p, x.zh[0]); for (const x of u.fix) add(p, x.good[0]); for (const d of u.drills) add(p, d.zh, '', /[？。，！]/.test(d.zh) ? undefined : [[d.zh, d.py]]) }
  for (const g of J(C + 'grammar.json')) { const p = 'L' + g.level; for (const l of g.ex) add(p, l.zh, l.who, tk(l)); for (const d of g.drill) add(p, d.zh[0]); for (const c of g.cloze) add(p, c.t.map(t => t[0]).join('')); for (const o of g.order) add(p, o.parts.join('')) ; for (const w of g.wrong) add(p, w.good[0]) }
  for (const s of J(C + 'scenarios.json')) for (const n of Object.values(s.nodes)) { add('talk', n.zh, n.who, tk(n)); for (const c of n.choices) if (c.score > 0) add('talk', c.zh, '林安', tk(c)) }
  for (const m of J('content/missions.json')) for (const s of m.steps) for (const [k, , a, , , , say] of s.ex ?? []) { if (k === 'choice') { add('talk', say) } else add('talk', k === 'type' ? a[0] : k === 'order' ? a.join('') : a) }
  for (const x of J(C + 'library.json')) { for (const l of [...x.story, ...(x.reading?.lines ?? []), ...x.speak]) add('lib', l.zh, l.who, tk(l)); for (const w of x.terms) { add('lib', w.w, '', [[w.w, w.py]]); add('lib', w.zh, '', w.t) } for (const n of x.natural) { add('lib', n.book); add('lib', n.natural) } }
  if (bad.length) console.warn(bad.length + ' texts with unreadable pinyin:\n' + bad.slice(0, 40).join('\n'))
  return [...out.values()]
}
if (process.argv[1] === import.meta.filename) { const j = jobs(), n = {}; for (const x of j) { const k = n[x.pack] ??= { clips: 0, chars: 0 }; k.clips++; k.chars += [...x.text].length } fs.mkdirSync(path.join(ROOT, 'build'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'build/audio-jobs.json'), JSON.stringify(j)); console.table(n); console.log(j.length, 'clips') }
