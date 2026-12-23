// Compile content/*.txt → public/content/*.json, validating as it goes.
//   node tools/build-content.mjs            build everything, write coverage report
//   node tools/build-content.mjs --check h3 validate only files whose id starts with h3 (or: grammar, scenarios, library)
import fs from 'node:fs'
import path from 'node:path'
import { pinyin } from 'pinyin-pro'
import * as OpenCC from 'opencc-js'
import { ROOT, Lang, HAN, hanCount, loadSyllabus, variants, surface, plain, tonesOf, norm, NAMES } from './lang.mjs'
import { split } from './say.mjs'
import { parsePlan, parseGrammarIndex, parseUnit, parseGrammar, parseLessons, parseScenarios } from './parse.mjs'

const only = process.argv.includes('--check') ? process.argv[process.argv.indexOf('--check') + 1] : null
const errors = [], warns = []
const err = m => errors.push(m), warn = m => warns.push(m)
const P = (...a) => path.join(ROOT, ...a)
const list = d => fs.existsSync(P(d)) ? fs.readdirSync(P(d)).filter(f => f.endsWith('.txt')).sort() : []
const rd = p => fs.readFileSync(P(p), 'utf8')

const syl = loadSyllabus(), sylKey = new Map(syl.map(w => [w.level + ':' + w.raw, w]))
const plan = parsePlan(rd('content/plan.txt')), planById = new Map(plan.map(u => [u.id, u]))
const gIndex = parseGrammarIndex(rd('content/grammar-index.txt')), gIds = new Set(gIndex.map(g => g.id))
const units = list('content/units').map(f => parseUnit(f.slice(0, -4), rd('content/units/' + f), err))
const lessons = new Map(list('content/lessons').map(f => [f.slice(0, -4), parseLessons(f.slice(0, -4), rd('content/lessons/' + f), err)]))
const grammar = list('content/grammar').flatMap(f => parseGrammar(rd('content/grammar/' + f), err))
const scenarios = list('content/scenarios').flatMap(f => parseScenarios(rd('content/scenarios/' + f), err))
const library = list('content/library').map(f => parseUnit(f.slice(0, -4), rd('content/library/' + f), err))

const examples = new Map() // "level:raw" → [{zh,en,file}]
for (const f of list('content/examples')) for (const l of rd('content/examples/' + f).split('\n').map(s => s.trim()).filter(s => s && !s.startsWith('//'))) {
  const [raw, zh, en, x] = l.split('|').map(s => s.trim()), lv = +f[1], at = `examples ${f.slice(0, -4)} ${raw}`
  if (!sylKey.has(lv + ':' + raw)) { err(`${at}: not in syllabus/words-${lv}.txt`); continue }
  if (!zh || !en || x) { err(`${at}: expected word|sentence|English: ${l}`); continue }
  if (!variants(raw).some(v => zh.includes(v)) && !([...surface(raw)].length > 1 && [...surface(raw)].every(c => zh.includes(c)))) err(`${at}: sentence does not contain the word: ${zh}`)
  examples.set(lv + ':' + raw, [...(examples.get(lv + ':' + raw) ?? []), { zh, en, at }])
}
const extra = {}
/** "yǒushíhou" → [yǒu, shí, hou] keeping the marks */
const splitMarked = py => { const s = [1, 2, 3, 4, 5].map(n => split(py, n)).find(Boolean) ?? []; let r = py.replace(/['’\s]/g, ''); return s.map(x => { const L = x === 'r' ? 1 : x.length - 1, a = r.slice(0, L); r = r.slice(L); return a }) }
for (const u of [...units, ...library]) for (const w of u.words) for (const v of variants(w.raw)) if (!(v in extra)) { const n = [...v].length, ok = split(w.py, n) ?? (v.endsWith('儿') ? split(w.py, n - 1) : null); if (ok) extra[v] = w.py; else { const p = splitMarked(w.py), full = [...w.raw.replace(/[0-9]+$/, '').replace(/[（(）)]/g, '')], keep = []; let k = 0; for (const c of v) { while (full[k] !== c && k < full.length) k++; keep.push(p[k++] ?? '') } if (p.length === full.length) extra[v] = keep.join('') } }
extra['有一点儿'] = 'yǒuyìdiǎnr' // listed as 有（一）点儿 yǒudiǎnr
const lang = new Lang(extra)
const s2t = OpenCC.Converter({ from: 'cn', to: 't' }), t2s = OpenCC.Converter({ from: 't', to: 'cn' })
const cum = [new Set(Object.keys(NAMES)), null, null, null, null]
for (const l of [1, 2, 3, 4]) cum[l] = new Set([...cum[l - 1], ...syl.filter(w => w.level === l).flatMap(w => variants(w.raw))])
const cumChars = cum.map(s => new Set([...s].join('')))
const isKnown = (w, l) => cum[l].has(w) || ([...w].length > 1 && [...w].every(c => cumChars[l].has(c)))

const sentSeen = new Map()
function zhLine(where, zh, { level = 4, unique = false, force } = {}) {
  if (!zh) { err(`${where}: empty Chinese`); return [] }
  if (/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/.test(zh)) err(`${where}: pinyin inside Chinese: ${zh}`)
  if (/[,?!;]/.test(zh.replace(/\d,\d/g, ''))) err(`${where}: half-width punctuation: ${zh}`)
  if (t2s(zh) !== zh && !/[著乾]/.test(zh)) err(`${where}: traditional or variant character: ${zh} → ${t2s(zh)}`)
  if (unique) { if (sentSeen.has(zh)) (sentSeen.get(zh).startsWith('examples') ? warn : err)(`${where}: duplicate of ${sentSeen.get(zh)}: ${zh}`); else sentSeen.set(zh, where) }
  return lang.tokens(zh, force)
}
const unknownIn = (toks, l) => toks.filter(t => t[1] && !isKnown(t[0], l)).map(t => t[0])
const SIZES = { 1: [10, 60, 4, 2, 2, 3, 4], 2: [12, 150, 4, 3, 3, 3, 5], 3: [14, 300, 5, 3, 3, 4, 5], 4: [16, 450, 5, 4, 3, 4, 5] }

const exTok = new Map([...examples].map(([k, xs]) => [k, xs.map(x => { const t = zhLine(x.at, x.zh, { unique: true }), u = unknownIn(t, +k[0]); if (u.length > 2) warn(`${x.at}: ${u.length} words above level (${u.join(' ')}): ${x.zh}`); return { zh: x.zh, en: x.en, t } })]))
const cov = new Map(), outUnits = [], lexicon = []
for (const u of units) {
  const p = planById.get(u.id); if (!p) { err(`${u.id}: not in plan`); continue }
  const lv = p.level, L = Math.max(1, lv), need = (c, m) => { if (!c) err(`${u.id}: ${m}`) }
  need(u.goals.length, 'no goals'); need(u.scene, 'no scene')
  if (lv) {
    const [st, rc, ck, rk, na, fx, tr] = SIZES[lv]
    need(u.story.length >= st, `story has ${u.story.length} lines, needs ${st}`); need(u.check.length >= ck, `check has ${u.check.length}, needs ${ck}`)
    const n = (u.reading?.lines ?? []).reduce((a, l) => a + hanCount(l.zh), 0); need(n >= rc, `reading has ${n} characters, needs ${rc}`)
    need((u.reading?.check.length ?? 0) >= rk, `readcheck needs ${rk}`); need(u.natural.length >= na, `natural needs ${na}`); need(u.fix.length >= fx, `fix needs ${fx}`); need(u.translate.length >= tr, `translate needs ${tr}`)
    need(u.culture.length, 'no culture'); need(u.speak.length, 'no speak'); need(u.write.length, 'no write'); need(u.words.length, 'no words')
    if (u.check.length >= 4 && new Set(u.check.map(q => q.answer)).size === 1) err(`${u.id}: correct option always in the same position`)
  } else { need(u.teach.length >= 3, 'teach needs 3+'); need(u.drills.length >= 16, 'drills needs 16+'); need(u.story.length >= 6, 'story needs 6+') }
  for (const w of u.words) {
    const key = lv + ':' + w.raw, s = sylKey.get(key), at = `${u.id} ${w.raw}`
    if (!s) { err(`${at}: not in syllabus/words-${lv}.txt`); continue }
    if (cov.has(key)) err(`${at}: already taught in ${cov.get(key)}`); cov.set(key, u.id)
    const vs = variants(w.raw), text = vs.find(v => w.zh.includes(v)) ?? surface(w.raw)
    if (!vs.some(v => w.zh.includes(v)) && !([...text].length > 1 && [...text].every(c => w.zh.includes(c)))) err(`${at}: sentence does not contain the word: ${w.zh}`)
    const forms = lang.byWord.get(text)?.forms ?? []
    const auto = [pinyin(text, { type: 'array', toneSandhi: false }).join(''), ...pinyin([...text].length === 1 ? text : '', { multiple: true, type: 'array', toneSandhi: false }), ...forms.map(f => f.transcriptions.pinyin)].map(norm)
    const mine = norm(w.py)
    if (!auto.includes(mine) && !auto.map(a => a.replace(/er$|ér$/, 'r')).includes(mine)) { if (!auto.map(plain).map(a => a.replace(/er$/, 'r')).includes(plain(mine).replace(/er$/, 'r'))) err(`${at}: pinyin ${w.py} vs dictionary ${auto.slice(0, 4).join(' / ')}`); else warn(`${at}: tone differs: ${w.py} vs ${auto.slice(0, 3).join(' / ')}`) }
    const occurs = w.zh.split(text).length - 1
    const force = occurs === 1 ? { [text]: w.py } : {}
    const t = zhLine(at, w.zh, { unique: true, force })
    const unk = unknownIn(t, lv); if (unk.length > 2) warn(`${at}: ${unk.length} words above level (${unk.join(' ')}): ${w.zh}`)
    w.col.forEach(c => { if (!HAN.test(c)) err(`${at}: bad collocation ${c}`) })
    const src = lang.byWord.get(text), f = forms.find(f => norm(f.transcriptions.pinyin) === mine) ?? forms[0]
    lexicon.push({ id: `w${lv}-${w.raw}`, w: text, py: w.py, pos: w.pos, en: w.gloss, l: lv, u: u.id, tr: f?.traditional && [...f.traditional].length === [...text].length ? f.traditional : s2t(text), mw: f?.classifiers?.slice(0, 3) ?? [], old: +(src?.level.find(x => x.startsWith('old'))?.slice(4) ?? 0), col: w.col, zh: w.zh, tk: t, ex: w.en, more: exTok.get(key) ?? [], dict: forms.flatMap(f => f.meanings).slice(0, 6) })
  }
  const tk = (where, o, opt) => ({ ...o, t: zhLine(`${u.id} ${where}`, o.zh, opt) })
  const q = (where, qs) => qs.map(q => ({ ...q, t: zhLine(`${u.id} ${where}`, q.zh), options: q.options.map(o => ({ ...o, t: zhLine(`${u.id} ${where}`, o.zh) })) }))
  const story = u.story.map(l => tk('story', l)), reading = u.reading && { ...u.reading, lines: u.reading.lines.map(l => tk('reading', l)), check: q('readcheck', u.reading.check) }
  for (const [n, ls] of [['story', story], ['reading', reading?.lines ?? []]]) { const all = ls.flatMap(l => l.t).filter(t => t[1]), unk = unknownIn(all, L); if (all.length && unk.length / all.length > .1) warn(`${u.id} ${n}: ${(100 * unk.length / all.length).toFixed(0)}% above level: ${[...new Set(unk)].join(' ')}`) }
  const mini = {}
  for (const [k, x] of Object.entries(lessons.get(u.id) ?? {})) { const at = `lessons ${k}`; mini[k] = { scene: x.scene, lines: x.lines.map(l => tk(at, l)), check: q(at, x.check) }
    const all = mini[k].lines.flatMap(l => l.t).filter(t => t[1]), unk = unknownIn(all, L), half = Math.ceil(u.words.length / 2), ws = (k === 'a' ? u.words.slice(0, half) : u.words.slice(half)).map(w => variants(w.raw)), txt = x.lines.map(l => l.zh).join(''), used = ws.filter(v => v.some(y => txt.includes(y))).length
    if (unk.length / (all.length || 1) > .1) warn(`lessons ${u.id} ${k}: ${(100 * unk.length / all.length).toFixed(0)}% above level: ${[...new Set(unk)].join(' ')}`); if (used < Math.min(6, ws.length)) warn(`lessons ${u.id} ${k}: uses only ${used} of its ${ws.length} new words`) }
  outUnits.push({ ...p, ...u, mini, words: u.words.map(w => `w${lv}-${w.raw}`), story, check: q('check', u.check), reading,
    natural: u.natural.map(n => { zhLine(u.id + ' natural', n.book); zhLine(u.id + ' natural', n.natural); return { ...n, bt: lang.tokens(n.book), nt: lang.tokens(n.natural) } }),
    fix: u.fix.map(f => { f.good.forEach(g => zhLine(u.id + ' fix', g)); if (f.good.includes(f.bad)) err(`${u.id} fix: identical: ${f.bad}`); return { ...f, t: lang.tokens(f.good[0]) } }),
    translate: u.translate.map(x => { x.zh.forEach(z => zhLine(u.id + ' translate', z)); return { ...x, t: lang.tokens(x.zh[0]) } }),
    speak: u.speak.map(x => tk('speak', x)), write: u.write.map(x => tk('write', x)), drills: u.drills })
}
// grammar
const syG = [1, 2, 3, 4].map(l => JSON.parse(rd(`syllabus/grammar-${l}.json`))), gCov = new Map()
const outG = grammar.map(g => {
  const ix = gIndex.find(x => x.id === g.id); if (!ix) { err(`grammar ${g.id}: not in index`); return null }
  const at = `grammar ${g.id}`, need = (c, m) => { if (!c) err(`${at}: ${m}`) }
  need(g.pattern, 'no pattern'); need(g.explain.length, 'no explain'); need(g.ex.length >= 5, 'needs 5+ ex'); need(g.wrong.length >= 2, 'needs 2+ wrong'); need(g.drill.length >= 3, 'needs 3+ drill'); need(g.cloze.length >= 3, 'needs 3+ cloze'); need(g.order.length >= 2, 'needs 2+ order'); need(g.compare, 'no compare'); need(g.seg.length > 1, 'no seg')
  g.related.forEach(r => need(gIds.has(r), `unknown related ${r}`))
  g.syllabus.forEach(s => { const [l, i] = s.split('-').map(Number); if (!syG[l - 1]?.[i - 1]) err(`${at}: bad syllabus ref ${s}`); else gCov.set(s, [...(gCov.get(s) ?? []), g.id]) })
  g.cloze.forEach(c => { need(/_+/.test(c.zh), `cloze has no blank: ${c.zh}`); need(c.wrong.length >= 2, `cloze needs 2+ distractors: ${c.zh}`); need(!c.wrong.includes(c.answer), `cloze distractor equals answer: ${c.zh}`) })
  g.wrong.forEach(w => { need(w.why, `wrong needs why: ${w.bad}`); need(!w.good.includes(w.bad), `wrong = right: ${w.bad}`) })
  const roles = 'subject time place verb object marker adverb modal measure number adjective complement particle question connector topic'.split(' ')
  g.seg.forEach(s => need(roles.includes(s.role), `bad seg role ${s.role}`))
  return { ...ix, ...g, ex: g.ex.map(x => { need(x.en, `ex without English: ${x.zh}`); return { ...x, t: zhLine(at, x.zh) } }), wrong: g.wrong.map(w => ({ ...w, t: zhLine(at, w.good[0]) })), drill: g.drill.map(d => ({ ...d, t: zhLine(at, d.zh[0]) })), cloze: g.cloze.map(c => ({ ...c, t: zhLine(at, c.zh.replace(/_+/, c.answer)) })), order: g.order.map(o => ({ ...o, t: zhLine(at, o.parts.join('')) })) }
}).filter(Boolean)
{ const seen = new Set(); for (const g of grammar) { if (seen.has(g.id)) err(`grammar ${g.id}: defined twice`); seen.add(g.id) } }
const outS = scenarios.map(s => ({ ...s, nodes: Object.fromEntries(Object.entries(s.nodes).map(([k, n]) => [k, { ...n, t: zhLine(s.id, n.zh), choices: n.choices.map(c => ({ ...c, t: zhLine(s.id, c.zh) })) }])) }))
const outL = library.map(u => { const m = u.id.match(/^(\w+)-(\d)-/); if (!m) err(`library ${u.id}: name must be kind-level-slug`); const q = qs => qs.map(q => ({ ...q, t: zhLine(u.id, q.zh), options: q.options.map(o => ({ ...o, t: zhLine(u.id, o.zh) })) }))
  if (m?.[1] === 'audio' && !u.reading) err(`library ${u.id}: audio pieces need a reading section`)
  if (!u.reading && !u.story.length) err(`library ${u.id}: needs reading or story`)
  return { id: u.id, kind: m?.[1], level: +(m?.[2] ?? 4), scene: u.scene, goals: u.goals, culture: u.culture, terms: u.words.map(w => ({ w: w.raw, py: w.py, en: w.gloss, zh: w.zh, ex: w.en, t: zhLine(u.id + ' ' + w.raw, w.zh), inHsk: cum[4].has(w.raw) })), story: u.story.map(l => ({ ...l, t: zhLine(u.id, l.zh) })), check: q(u.check), reading: u.reading && { ...u.reading, lines: u.reading.lines.map(l => { const s = m?.[1] === 'audio' && l.zh.match(/^([^:：，。？！]{1,6})[:：]\s*(.+)$/), z = s ? s[2] : l.zh; return { ...l, zh: z, ...(s ? { who: s[1] } : {}), t: zhLine(u.id, z) } }), check: q(u.reading.check) }, natural: u.natural.map(n => ({ ...n, bt: lang.tokens(n.book), nt: lang.tokens(n.natural) })), write: u.write.map(x => ({ ...x, t: zhLine(u.id, x.zh) })), speak: u.speak.map(x => ({ ...x, t: zhLine(u.id, x.zh) })) } })

// coverage
const missing = syl.filter(w => !cov.has(w.level + ':' + w.raw)), missU = plan.filter(p => !units.find(u => u.id === p.id)), missG = gIndex.filter(g => !grammar.find(x => x.id === g.id))
const gAll = syG.flatMap((a, i) => a.map((x, j) => ({ ref: `${i + 1}-${j + 1}`, x }))), gMiss = gAll.filter(g => !gCov.has(g.ref))
const hit = s => !only || s.startsWith(only)
if (only) {
  const E = errors.filter(hit), W = warns.filter(hit)
  if (/^h\d/.test(only)) { const l = +only[1], m = missing.filter(w => w.level === l); console.log(`Level ${l}: ${cov.size ? [...cov.keys()].filter(k => k.startsWith(l + ':')).length : 0} words mapped, ${m.length} missing${m.length ? ': ' + m.map(w => w.raw).join(' ') : ''}`) }
  if (only.startsWith('examples')) { const lv = +(only.match(/L(\d)/)?.[1] ?? 0); const lack = syl.filter(w => (!lv || w.level === lv) && (examples.get(w.level + ':' + w.raw)?.length ?? 0) < 2); console.log(`Words with fewer than 2 extra examples (${lack.length}): ` + lack.map(w => w.raw).join(' ')) }
  if (only === 'grammar') { console.log(`${grammar.length}/${gIndex.length} entries. Missing: ${missG.map(g => g.id).join(' ')}`); console.log(`Official items unmapped (${gMiss.length}): ` + gMiss.map(g => `${g.ref} ${g.x.类别名称}/${g.x.细目} ${g.x.语法内容}`).join(' ; ')) }
  console.log(E.length ? `\n${E.length} ERRORS\n` + E.join('\n') : 'No errors.'); console.log(W.length ? `\n${W.length} warnings\n` + W.slice(0, 60).join('\n') : 'No warnings.'); process.exit(E.length ? 1 : 0)
}
fs.mkdirSync(P('public/content/units'), { recursive: true })
const wr = (f, o) => fs.writeFileSync(P('public/content', f), JSON.stringify(o))
for (const u of outUnits) wr(`units/${u.id}.json`, u)
const order = new Map(plan.map((p, i) => [p.id, i])); lexicon.sort((a, b) => order.get(a.u) - order.get(b.u))
// characters: decomposition + stroke data packs per level
const mmh = new Map(rd('data-src/mmh.txt').split('\n').filter(Boolean).map(l => { const o = JSON.parse(l); return [o.character, o] }))
const lvChars = {}, chars = {}; for (const l of [1, 2, 3, 4]) for (const c of rd(`syllabus/hanzi-${l}.txt`).split('\n').map(s => s.trim()).filter(s => HAN.test(s))) if (!lvChars[c]) lvChars[c] = l
for (const w of lexicon) for (const c of w.w) if (HAN.test(c) && !lvChars[c]) lvChars[c] = w.l
const hand = new Set([2, 3, 4].flatMap(l => rd(`syllabus/handwritten-${l}.txt`).split('\n').map(s => s.trim()).filter(Boolean)))
for (const l of [1, 2, 3, 4]) { const pack = {}; for (const [c, cl] of Object.entries(lvChars)) if (cl === l) { const m = mmh.get(c), f = P('node_modules/hanzi-writer-data', c + '.json'); if (fs.existsSync(f)) pack[c] = JSON.parse(fs.readFileSync(f)); else warn(`no stroke data: ${c}`); chars[c] = { l, py: pinyin(c, { multiple: true, type: 'array', toneSandhi: false }).slice(0, 4), en: m?.definition ?? '', rad: m?.radical ?? '', dec: m?.decomposition ?? '', ety: m?.etymology, n: pack[c]?.strokes.length ?? 0, hand: hand.has(c) } } wr(`strokes-${l}.json`, pack) }
wr('chars.json', chars); wr('lexicon.json', lexicon); wr('grammar.json', gIndex.map(g => outG.find(x => x.id === g.id)).filter(Boolean)); wr('scenarios.json', outS); wr('library.json', outL)
wr('plan.json', plan.map(p => { const u = outUnits.find(x => x.id === p.id); return { ...p, ready: !!u, words: u?.words.length ?? 0, goals: u?.goals ?? [], reading: u?.reading && { zh: u.reading.zh, en: u.reading.en, type: u.reading.type, chars: u.reading.lines.reduce((a, l) => a + hanCount(l.zh), 0) }, storyChars: u?.story.reduce((a, l) => a + hanCount(l.zh), 0) ?? 0 } }))
const lexSet = new Set(lexicon.map(w => w.w))
const inDict = new Set(lang.dict.map(e => e.simplified)) // course words the open dictionary lacks (你好, 换乘 …)
wr('dict.json', [...[...new Map(lexicon.filter(w => !inDict.has(w.w)).map(w => [w.w, [w.w, [[w.py, w.en, w.tr === w.w ? '' : w.tr]], w.l]])).values()], ...lang.dict.map(e => [e.simplified, e.forms.slice(0, 3).map(f => [f.transcriptions.pinyin, f.meanings.slice(0, 4).join('; '), f.traditional === e.simplified ? '' : f.traditional]), +(e.level.find(x => x.startsWith('newest'))?.slice(7) ?? 0)])])
const pct = (a, b) => `${a}/${b} (${(100 * a / b).toFixed(1)}%)`
const nChar = [1, 2, 3, 4].flatMap(l => rd(`syllabus/hanzi-${l}.txt`).split('\n').map(s => s.trim()).filter(s => HAN.test(s)))
const authored = outUnits.reduce((a, u) => a + u.check.length + (u.reading?.check.length ?? 0) + u.fix.length + u.translate.length + u.speak.length + u.write.length, 0) + outG.reduce((a, g) => a + g.wrong.length + g.drill.length + g.cloze.length + g.order.length, 0) + outL.reduce((a, u) => a + u.check.length + (u.reading?.check.length ?? 0), 0)
const rep = `# Curriculum coverage report
Generated by \`npm run content\`. Do not edit by hand.
Syllabus: 新版HSK考试大纲, November 2025, levels 1-4 (community transcription of the official PDF, see SOURCES.md). Legacy HSK 2.0 levels are carried as a separate field on each word.

| | Covered |
|---|---|
| Units authored | ${pct(outUnits.length, plan.length)} |
${[1, 2, 3, 4].map(l => { const all = syl.filter(w => w.level === l); return `| HSK ${l} word entries taught with an example sentence | ${pct(all.filter(w => cov.has(l + ':' + w.raw)).length, all.length)} |` }).join('\n')}
| Syllabus characters with stroke data | ${pct(nChar.filter(c => chars[c]?.n).length, nChar.length)} |
| Grammar entries authored | ${pct(outG.length, gIndex.length)} |
| Official grammar items mapped to an entry | ${pct(gAll.length - gMiss.length, gAll.length)} |
| Words with three or more example sentences | ${pct(syl.filter(w => cov.has(w.level + ':' + w.raw) && (examples.get(w.level + ':' + w.raw)?.length ?? 0) >= 2).length, syl.length)} |
| Branching conversations | ${outS.length} |
| Extra library pieces | ${outL.length} |
| Individually authored exercise items | ${authored} |
| Sentences usable for generated drills | ${lexicon.length + [...exTok.values()].flat().length + outG.reduce((a, g) => a + g.ex.length, 0) + outUnits.reduce((a, u) => a + u.story.length, 0)} |

## Missing units
${missU.map(u => `- ${u.id} ${u.en}`).join('\n') || 'None.'}
## Missing words
${missing.map(w => `${w.raw} (${w.level})`).join('、') || 'None.'}
## Missing grammar entries
${missG.map(g => g.id).join(', ') || 'None.'}
## Official grammar items not mapped
${gMiss.map(g => `- ${g.ref} ${g.x.类别名称} ${g.x.细目} ${g.x.语法内容}`).join('\n') || 'None.'}
## Validator
${errors.length} errors, ${warns.length} warnings.
`
fs.writeFileSync(P('docs/COVERAGE_REPORT.md'), rep)
console.log(rep.split('## Missing units')[0]); if (errors.length) console.log(errors.length + ' ERRORS\n' + errors.slice(0, 80).join('\n')); console.log(warns.length + ' warnings'); fs.writeFileSync(P('docs/validator-warnings.txt'), warns.join('\n'))
process.exit(errors.length ? 1 : 0)
