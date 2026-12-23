// Parsers for the plain-text authoring formats described in docs/CONTENT_STANDARDS.md
const lines = t => t.replace(/\r/g, '').split('\n').map(s => s.trim()).filter(s => s && !s.startsWith('//'))
const cut = s => s.split('|').map(x => x.trim())

export function parsePlan(t) {
  return lines(t).filter(l => !l.startsWith('#')).map(l => { const [id, zh, en, story, g] = cut(l); return { id, level: id[0] === 'f' ? 0 : +id[1], zh, en, story, grammar: (g || '').split(/\s+/).filter(Boolean) } })
}
export function parseGrammarIndex(t) { return lines(t).filter(l => !l.startsWith('#')).map(l => { const [id, level, title] = cut(l); return { id, level: +level, title } }) }

function quiz(ls, err, where) {
  const out = []; let q
  for (const l of ls) {
    const k = l[0], [zh, en] = cut(l.slice(1))
    if (k === '?') { q = { zh, en, options: [], answer: -1, why: '' }; out.push(q) }
    else if (!q) err(`${where}: line before first question: ${l}`)
    else if (k === '+') { if (q.answer >= 0) err(`${where}: two correct options: ${q.zh}`); q.answer = q.options.length; q.options.push({ zh, en }) }
    else if (k === '-') q.options.push({ zh, en })
    else if (k === '=') q.why = l.slice(1).trim()
    else err(`${where}: bad quiz line: ${l}`)
  }
  for (const q of out) { if (q.answer < 0) err(`${where}: no correct option: ${q.zh}`); if (q.options.length < 3) err(`${where}: needs 3+ options: ${q.zh}`); if (!q.why) err(`${where}: no explanation: ${q.zh}`); if (!q.en) err(`${where}: no English: ${q.zh}`) }
  return out
}
const alts = s => s.split(/\s\/\s|\/\s|\s\//).map(x => x.trim()).filter(Boolean)

export function parseUnit(id, t, err) {
  const sec = {}; let cur
  for (const l of lines(t)) { if (l.startsWith('## ')) { cur = l.slice(3).trim(); sec[cur] = [] } else if (l.startsWith('# ')) continue; else if (!cur) err(`${id}: text before first section: ${l}`); else sec[cur].push(l) }
  const u = { id, goals: sec.goals ?? [], scene: (sec.scene ?? []).join(' ') }
  const need = (arr, n, l, what) => { const f = cut(l); if (f.length < n || f.slice(0, n).some(x => !x)) err(`${id} ${what}: expected ${n} fields: ${l}`); return f }
  u.words = (sec.words ?? []).map(l => { const [raw, py, pos, gloss, zh, en, col] = need(0, 6, l, 'words'); return { raw, py, pos, gloss, zh, en, col: (col || '').split(/[,，]/).map(s => s.trim()).filter(Boolean) } })
  u.story = (sec.story ?? []).map(l => { const m = l.match(/^([^:：|]{1,8})[:：]\s*(.+)$/); if (!m) { err(`${id} story: no speaker: ${l}`); return null } const [zh, en] = need(0, 2, m[2], 'story'); return { who: m[1], zh, en } }).filter(Boolean)
  u.check = quiz(sec.check ?? [], err, id + ' check')
  u.natural = (sec.natural ?? []).map(l => { const [a, b, en, note] = need(0, 4, l, 'natural'); return { book: a, natural: b, en, note } })
  u.fix = (sec.fix ?? []).map(l => { const [bad, good, why] = need(0, 3, l, 'fix'); return { bad, good: alts(good), why } })
  u.translate = (sec.translate ?? []).map(l => { const [en, zh] = need(0, 2, l, 'translate'); return { en, zh: alts(zh) } })
  u.culture = (sec.culture ?? []).map(l => { const [title, text] = need(0, 2, l, 'culture'); return { title, text } })
  u.speak = (sec.speak ?? []).map(l => { const [en, zh] = need(0, 2, l, 'speak'); return { en, zh } })
  u.write = (sec.write ?? []).map(l => { const [en, zh] = need(0, 2, l, 'write'); return { en, zh } })
  if (sec.reading) { const [h, ...rest] = sec.reading; const m = h.match(/^title:\s*(.+)$/); if (!m) err(`${id} reading: first line must be title:`); const [zh, en, type] = cut(m?.[1] ?? '||'); u.reading = { zh, en, type, lines: rest.map(l => { const [zh, en] = need(0, 2, l, 'reading'); return { zh, en } }), check: quiz(sec.readcheck ?? [], err, id + ' readcheck') } }
  // foundations only
  u.teach = (sec.teach ?? []).map(l => { const [h, x] = cut(l); return x ? { h, x } : { x: h } })
  u.drills = (sec.drills ?? []).map(l => { const [set, zh, py, en] = need(0, 4, l, 'drills'); return { set, zh, py, en } })
  const known = ['goals', 'scene', 'words', 'story', 'check', 'natural', 'fix', 'translate', 'culture', 'speak', 'write', 'reading', 'readcheck', 'teach', 'drills']
  for (const k of Object.keys(sec)) if (!known.includes(k)) err(`${id}: unknown section ${k}`)
  return u
}

/** content/lessons/<unit>.txt: one short dialogue for lesson 1 (## a) and one for lesson 3 (## c) */
export function parseLessons(id, t, err) {
  const out = {}; let k, qs
  for (const l of lines(t)) {
    if (l.startsWith('## ')) { k = l.slice(3).trim(); if (!'ac'.includes(k)) err(`lessons ${id}: section must be a or c`); out[k] = { scene: '', lines: [], check: [] }; qs = []; out[k].qs = qs; continue }
    if (!k) { if (!l.startsWith('#')) err(`lessons ${id}: text before ## a`); continue }
    if (l.startsWith('scene:')) out[k].scene = l.slice(6).trim()
    else if ('?+-='.includes(l[0])) qs.push(l)
    else { const m = l.match(/^([^:：|]{1,8})[:：]\s*(.+)$/), [zh, en] = cut(m?.[2] ?? ''); if (!m || !zh || !en) err(`lessons ${id} ${k}: bad line: ${l}`); else out[k].lines.push({ who: m[1], zh, en }) }
  }
  for (const [k, x] of Object.entries(out)) { x.check = quiz(x.qs, err, `lessons ${id} ${k}`); delete x.qs; if (!x.scene) err(`lessons ${id} ${k}: no scene`); if (x.lines.length < 6) err(`lessons ${id} ${k}: needs 6+ lines`); if (x.check.length < 2) err(`lessons ${id} ${k}: needs 2+ questions`) }
  for (const k of ['a', 'c']) if (!out[k]) err(`lessons ${id}: section ${k} missing`)
  return out
}

export function parseGrammar(t, err) {
  const out = []; let g
  for (const l of lines(t)) {
    if (l.startsWith('# ')) { g = { id: l.slice(2).trim(), pattern: '', explain: [], seg: [], ex: [], wrong: [], compare: '', drill: [], cloze: [], order: [], related: [], syllabus: [] }; out.push(g); continue }
    const m = l.match(/^(\w+):\s*(.*)$/); if (!m || !g) { err(`grammar ${g?.id}: bad line: ${l}`); continue }
    const [, k, v] = m, f = cut(v)
    if (k === 'pattern') g.pattern = v
    else if (k === 'explain') g.explain.push(v)
    else if (k === 'compare') g.compare = (g.compare + ' ' + v).trim()
    else if (k === 'seg') g.seg = v.split(/\s+/).map(x => { const i = x.lastIndexOf('='); return { t: x.slice(0, i), role: x.slice(i + 1) } })
    else if (k === 'ex') g.ex.push({ zh: f[0], en: f[1] })
    else if (k === 'wrong') g.wrong.push({ bad: f[0], good: alts(f[1] ?? ''), why: f[2] })
    else if (k === 'drill') g.drill.push({ en: f[0], zh: alts(f[1] ?? '') })
    else if (k === 'cloze') g.cloze.push({ zh: f[0], answer: f[1], wrong: (f[2] || '').split(/[,，]/).map(s => s.trim()).filter(Boolean), why: f[3] ?? '' })
    else if (k === 'order') g.order.push({ parts: f[0].split(' / ').map(s => s.trim()), en: f[1] })
    else if (k === 'related') g.related = v.split(/[,\s]+/).filter(Boolean)
    else if (k === 'syllabus') g.syllabus = v.split(/[,\s]+/).filter(Boolean)
    else err(`grammar ${g.id}: unknown field ${k}`)
  }
  return out
}

export function parseScenarios(t, err) {
  const out = []; let s, n
  for (const l of lines(t)) {
    if (l.startsWith('# ')) { s = { id: l.slice(2).trim(), nodes: {} }; n = null; out.push(s); continue }
    if (!s) { err(`scenario: text before header: ${l}`); continue }
    if (l[0] === '@') {
      const m = l.match(/^@([\w-]+)(!?)\s+([^:：]+)[:：]\s*(.+)$/); if (!m) { err(`${s.id}: bad node ${l}`); continue }
      const [zh, en, outcome] = cut(m[4]); n = { who: m[3].trim(), zh, en, end: !!m[2], outcome, choices: [] }
      if (s.nodes[m[1]]) err(`${s.id}: duplicate node ${m[1]}`)
      s.nodes[m[1]] = n; if (n.end && !outcome) err(`${s.id}: ending ${m[1]} has no outcome`)
    } else if (l[0] === '>') { const [zh, en, score, next, fb] = cut(l.slice(1)); if (!fb) err(`${s.id}: choice needs 5 fields: ${l}`); n?.choices.push({ zh, en, score: +score, next, fb }) }
    else for (const part of l.split(/\s{2,}(?=\w+:)/)) { const m = part.match(/^(\w+):\s*(.*)$/); if (!m) { err(`${s.id}: bad line ${l}`); continue } const [, k, v] = m
      if (k === 'title') [s.zh, s.en] = cut(v); else if (k === 'words') s.words = v.split(/[,，]\s*/).map(x => { const [zh, en] = cut(x); return { zh, en } }); else if (k === 'level') s.level = +v; else s[k] = v }
  }
  for (const s of out) {
    if (!s.nodes.start) err(`${s.id}: no @start`)
    const seen = new Set(), go = k => { if (seen.has(k)) return; seen.add(k); const n = s.nodes[k]; if (!n) return err(`${s.id}: missing node ${k}`); if (!n.end && !n.choices.length) err(`${s.id}: dead end ${k}`); n.choices.forEach(c => go(c.next)) }
    go('start'); for (const k of Object.keys(s.nodes)) if (!seen.has(k)) err(`${s.id}: unreachable node ${k}`)
    if (Object.values(s.nodes).filter(n => n.end).length < 2) err(`${s.id}: needs 2+ endings`)
    for (const k of ['zh', 'en', 'place', 'cat', 'level', 'npc', 'background', 'goal', 'words']) if (!s[k]) err(`${s.id}: missing ${k}`)
  }
  return out
}
