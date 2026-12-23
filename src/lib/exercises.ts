import type { Ex, Grammar, Quiz, Skill, Unit, Word } from './types'
import { C } from './content'
import { HAN, sample, shuffle, syllables } from './util'
type R = () => number
const near = (w: Word, n: number, r: R, ok: (x: Word) => boolean = () => true) => { // distractors: same part of speech and level first
  const pool = C.words.filter(x => x.w !== w.w && x.en !== w.en && !overlap(x.en, w.en) && ok(x)), a = pool.filter(x => x.pos === w.pos && Math.abs(x.l - w.l) <= 1)
  const out: Word[] = [], add = (ws: Word[]) => { for (const x of shuffle(ws, r)) { if (out.length === n) break; if (!out.some(y => y.w === x.w || y.en === x.en)) out.push(x) } }
  add(a); if (out.length < n) add(pool); if (out.length < n) add(C.words.filter(x => x.w !== w.w && !overlap(x.en, w.en)))
  return out
}
const overlap = (a: string, b: string) => { const s = (x: string) => new Set(x.toLowerCase().replace(/\(.*?\)|^to /g, '').split(/[;,]\s*/).map(y => y.replace(/^(to|a|an|the) /, '').trim())); const B = s(b); return [...s(a)].some(x => B.has(x)) }
const pick = (opts: { text: string; sub?: string; t?: any }[], right: { text: string; sub?: string; t?: any }, r: R) => { const o = shuffle([right, ...opts], r); return { options: o, answer: o.indexOf(right) } }
/** meaning options for a word, for the placement test */
export const pick2 = (w: Word, r: R) => pick(near(w, 3, r).map(x => ({ text: x.en })), { text: w.en }, r)
/** the word stands alone, once, as its own piece of the example, so it can be blanked out */
export const inSentence = (w: Word) => w.zh.split(w.w).length === 2 && w.tk.some(t => t[0] === w.w)
/** One exercise that trains `skill` for `w`. `hard` prefers free recall over recognition. */
export function wordEx(w: Word, skill: Skill, r: R = Math.random, hard = true): Ex {
  const base = { word: w.id, skill, why: `${w.w} ${w.py}: ${w.en}. ${w.zh}` }
  const v = r()
  if (skill === 'rec') {
    if (v < .45) return { ...base, key: `${w.id}/zh-en`, type: 'choice', label: ['What does it mean?', '这是什么意思？'], zh: w.w, cat: 'vocabulary', ...pick(near(w, 3, r).map(x => ({ text: x.en })), { text: w.en }, r) }
    if (v < .7 && syllables(w.py).length === [...w.w].filter(c => HAN.test(c)).length) return { ...base, key: `${w.id}/tones`, type: 'tone', label: ['Set the tones', '标声调'], zh: w.w, en: w.en, say: w.w, syllables: syllables(w.py).map(x => x.s), tones: syllables(w.py).map(x => x.tone), cat: 'tone' }
    if (inSentence(w)) return { ...base, key: `${w.id}/ctx`, type: 'choice', label: ['Which word fits?', '选词填空'], zh: w.zh, t: w.tk, blank: w.w, en: w.ex, say: w.zh, cat: 'vocabulary', ...pick(near(w, 3, r, x => [...x.w].length === [...w.w].length).map(x => ({ text: x.w })), { text: w.w }, r) }
    return { ...base, key: `${w.id}/py`, type: 'pinyin', label: ['Type the pinyin', '写拼音'], zh: w.w, accept: w.w === '嗯' ? [w.py, 'ǹ', 'èn', 'ēn', 'en'] : [w.py], cat: 'pinyin', say: w.w }
  }
  if (skill === 'lis') {
    if (v < .4) return { ...base, key: `${w.id}/aud-zh`, type: 'choice', label: ['Which word do you hear?', '听音选词'], say: w.w, cat: 'listening', ...pick(near(w, 3, r, x => [...x.w].length === [...w.w].length).map(x => ({ text: x.w })), { text: w.w }, r) }
    if (v < .7 || !hard) return { ...base, key: `${w.id}/aud-en`, type: 'choice', label: ['Listen. What was said?', '听句子，选意思'], say: w.zh, zh: undefined, cat: 'listening', ...pick(sample(C.words.filter(x => x.l === w.l && x.id !== w.id), 3, r).map(x => ({ text: x.ex })), { text: w.ex }, r), why: `${w.zh} ${w.ex}` }
    return { ...base, key: `${w.id}/dict`, type: 'type', label: ['Write what you hear', '听写'], say: w.zh, accept: [w.zh], cat: 'listening', why: w.ex }
  }
  if (skill === 'rcl') {
    if (v < .5 || !inSentence(w)) return { ...base, key: `${w.id}/en-zh`, type: 'type', label: ['Say it in Chinese', '用中文说'], en: w.en, hint: w.py, accept: [w.w, ...C.words.filter(x => x.w !== w.w && overlap(x.en, w.en)).map(x => x.w)], cat: 'vocabulary', say: w.w }
    if (v < .8) return { ...base, key: `${w.id}/gap`, type: 'type', label: ['Fill the gap from memory', '填空'], en: w.ex, zh: w.zh, t: w.tk, blank: w.w, hint: w.py, accept: [w.w], cat: 'vocabulary', say: w.zh }
    return sentenceOrder(w, r)
  }
  return { ...base, key: `${w.id}/hand`, type: 'write', label: ['Write it by hand', '手写'], en: w.en, hint: w.py, chars: [...w.w].filter(c => HAN.test(c)).join(''), cat: 'character', say: w.w }
}
export function sentenceOrder(w: Word, _r: R = Math.random): Ex {
  const parts: string[] = []; for (const [t, p] of w.tk) { if (!p && !/[A-Za-z0-9]/.test(t)) { if (parts.length && !/[“《（]/.test(t)) parts[parts.length - 1] += t } else parts.push(t) }
  return { key: `${w.id}/order`, word: w.id, skill: 'rcl', type: 'order', label: ['Build the sentence', '连词成句'], en: w.ex, parts, accept: [w.zh], cat: 'order', say: w.zh, why: `${w.zh} Other orders are sometimes possible; this is the sentence we were after.` }
}
export const measureEx = (w: Word, r: R): Ex | null => w.mw.length && w.mw[0].length === 1 && w.pos.startsWith('n') ? { key: `${w.id}/mw`, word: w.id, skill: 'rec', type: 'choice', label: ['Which measure word?', '选量词'], zh: `一＿${w.w}`, en: w.en, cat: 'measure', why: `${w.w} takes ${w.mw.join(' or ')}.`, ...pick(sample([...'个本件条张只家口位间杯碗双把辆封台棵'].filter(m => !w.mw.includes(m) && m !== '个'), 3, r).map(text => ({ text })), { text: w.mw[0] }, r) } : null
export const matchEx = (ws: Word[]): Ex => ({ key: 'match/' + ws.map(w => w.id).join(), skill: 'rec', type: 'match', label: ['Match the pairs', '配对'], pairs: ws.map(w => [w.w, w.en]), cat: 'vocabulary' })
export const quizEx = (q: Quiz, key: string, r: R, extra: Partial<Ex> = {}): Ex => { const o = shuffle(q.options.map((o, i) => ({ text: o.zh, sub: o.en, t: o.t, right: i === q.answer })), r); return { key, skill: 'rea', type: 'choice', label: ['Comprehension', '理解'], zh: q.zh, t: q.t, en: q.en, why: q.why, cat: 'reading', options: o.map(({ right, ...x }) => x), answer: o.findIndex(x => x.right), ...extra } as Ex }
export function grammarEx(g: Grammar, r: R = Math.random): Ex[] {
  const b = { gram: g.id, skill: 'gra' as const }
  const particle = /的|地|得|了|过|着|吗|呢/.test(g.title)
  return [
    ...g.cloze.map((c, i): Ex => ({ ...b, key: `${g.id}/c${i}`, type: 'choice', label: ['Which one fits?', '选择'], zh: c.zh, say: c.zh.replace(/_+/, c.answer), cat: particle ? 'particle' : 'vocabulary', why: c.why || g.compare, ...pick(c.wrong.map(text => ({ text })), { text: c.answer }, r) })),
    ...g.order.map((o, i): Ex => ({ ...b, key: `${g.id}/o${i}`, type: 'order', label: ['Build the sentence', '连词成句'], en: o.en, parts: o.parts, accept: [o.parts.join('')], cat: 'order', say: o.t.map(t => t[0]).join(''), why: g.pattern })),
    ...g.wrong.map((w, i): Ex => ({ ...b, key: `${g.id}/w${i}`, type: 'type', label: ['Correct the sentence', '改错'], bad: w.bad, accept: w.good, cat: particle ? 'aspect' : 'order', say: w.good[0], why: w.why })),
    ...g.drill.map((d, i): Ex => ({ ...b, key: `${g.id}/d${i}`, type: 'type', label: ['Say it in Chinese', '翻译成中文'], en: d.en, accept: d.zh, cat: 'vocabulary', say: d.zh[0], why: g.pattern })),
  ]
}
export const fixEx = (u: Unit): Ex[] => u.fix.map((f, i) => ({ key: `${u.id}/fix${i}`, skill: 'gra', type: 'type', label: ['Correct the sentence', '改错'], bad: f.bad, accept: f.good, cat: 'order', why: f.why, say: f.good[0] }))
export const transEx = (u: Unit): Ex[] => u.translate.map((f, i) => ({ key: `${u.id}/tr${i}`, skill: 'rcl', type: 'type', label: ['Say it in Chinese', '翻译成中文'], en: f.en, accept: f.zh, cat: 'vocabulary', say: f.zh[0], why: f.zh.length > 1 ? `Also right: ${f.zh.slice(1).join(' ')}` : '' }))
export const storyEx = (u: Unit, r: R): Ex[] => {
  const out: Ex[] = [], ls = u.story.filter(l => l.who !== '旁白' && l.zh.length >= 6 && l.zh.length <= 22)
  for (const l of sample(ls, 2, r)) out.push({ key: `${u.id}/dict/${l.zh}`, skill: 'lis', type: 'type', label: ['Write what you hear', '听写'], say: l.zh, who: l.who, accept: [l.zh], cat: 'listening', why: l.en })
    const speakers = [...new Set(ls.map(l => l.who!))]
  if (speakers.length >= 2 && ls.length) { const l = ls[Math.floor(r() * ls.length)]; out.push({ key: `${u.id}/who/${l.zh}`, skill: 'rea', type: 'choice', label: ['Who said this?', '这句话是谁说的？'], zh: l.zh, t: l.t, say: l.zh, who: l.who, cat: 'reading', why: l.en, ...pick(speakers.filter(s => s !== l.who).slice(0, 3).map(text => ({ text })), { text: l.who! }, r) }) }
  const at = Math.floor(r() * Math.max(1, u.story.length - 4)), four = u.story.slice(at, at + 4)
  if (four.length === 4 && new Set(four.map(l => l.zh)).size === 4) out.push({ key: `${u.id}/seq/${at}`, skill: 'rea', type: 'order', label: ['Put these lines in order', '排列顺序'], parts: four.map(l => l.zh), accept: [four.map(l => l.zh).join('')], cat: 'reading', why: 'Follow the replies: each line answers the one before.' })
  return out
}
/** Mixed drill for a list of words: recognition first, then listening, recall and writing. */
export function wordDrill(ws: Word[], r: R = Math.random, hand = true): Ex[] {
  const out: Ex[] = []
  for (let i = 0; i < ws.length; i += 5) { const g = ws.slice(i, i + 5); if (g.length >= 4 && new Set(g.map(w => w.w)).size === g.length) out.push(matchEx(g)); out.push(...shuffle(g.map(w => wordEx(w, 'rec', r)), r), ...shuffle(g.map(w => wordEx(w, 'lis', r, false)), r), ...shuffle(g.map(w => wordEx(w, 'rcl', r)), r)); const m = g.map(w => measureEx(w, r)).find(Boolean); if (m) out.push(m); if (hand && g[0] && [...g[0].w].every(c => HAN.test(c))) out.push(wordEx(g[Math.floor(r() * g.length)], 'wri', r)) }
  return out
}
