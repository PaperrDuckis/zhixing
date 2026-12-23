import type { ErrorCat, Ex } from './types'
import { HAN, samePinyin } from './util'
export const clean = (s: string) => s.replace(/[\s，。？！、；：“”‘’"'?!,.;:()（）…—《》\-~～]/g, '').replace(/妳/g, '你').toLowerCase()
export interface Verdict { ok: boolean; close?: string; cat?: ErrorCat; note?: string; diff?: { c: string; k: 'same' | 'add' | 'del' }[]; best?: string }
export function lcsDiff(given: string, want: string) {
  const a = [...given], b = [...want], n = a.length, m = b.length, t = Array.from({ length: n + 1 }, () => new Int16Array(m + 1))
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1])
  const out: { c: string; k: 'same' | 'add' | 'del' }[] = []; let i = 0, j = 0
  while (i < n || j < m) { if (i < n && j < m && a[i] === b[j]) { out.push({ c: a[i], k: 'same' }); i++; j++ } else if (j < m && (i === n || t[i][j + 1] >= t[i + 1][j])) out.push({ c: b[j++], k: 'add' }); else out.push({ c: a[i++], k: 'del' }) }
  return { out, common: t[0][0] }
}
const MW = '个本件条张只家口位间名次包杯碗双把辆层封页节段句台棵袋幅盒趟顿场斤块瓶份', PART = '的地得吗呢吧啊', ASP = '了过着'
export function classify(diff: { c: string; k: string }[], given: string, want: string): ErrorCat {
  const add = diff.filter(d => d.k === 'add').map(d => d.c), del = diff.filter(d => d.k === 'del').map(d => d.c)
  if ([...given].sort().join('') === [...want].sort().join('')) return 'order'
  const all = [...add, ...del]
  if (all.length && all.every(c => ASP.includes(c))) return 'aspect'
  if (all.length && all.every(c => PART.includes(c) || ASP.includes(c))) return 'particle'
  if (add.length && del.length && add.every(c => MW.includes(c)) && del.every(c => MW.includes(c))) return 'measure'
  if (add.length === 1 && del.length === 1) return 'character'
  return 'vocabulary'
}
/** `ear`: dictation, where 他 她 它 sound the same and any of them is right */
export function gradeText(given: string, accept: string[], ear = false): Verdict {
  const g = clean(given), same = (s: string) => ear ? s.replace(/[她它]/g, '他') : s; if (!g) return { ok: false }
  let best: { want: string; diff: ReturnType<typeof lcsDiff> } | undefined
  for (const a of accept) { const w = clean(a); if (same(w) === same(g) || same(w).replace(/儿/g, '') === same(g).replace(/儿/g, '') && !/女儿|儿子/.test(w)) return { ok: true, best: a }; const d = lcsDiff(g, w); if (!best || d.common / Math.max(w.length, g.length) > best.diff.common / Math.max(clean(best.want).length, g.length)) best = { want: a, diff: d } }
  if (!best) return { ok: false }
  if (!HAN.test(given)) return { ok: false, best: best.want, note: 'pinyin' }
  return { ok: false, best: best.want, diff: best.diff.out, cat: classify(best.diff.out, g, clean(best.want)) }
}
export function grade(ex: Ex, a: any): Verdict {
  switch (ex.type) {
    case 'choice': return { ok: a === ex.answer }
    case 'type': return gradeText(a, ex.accept, ex.skill === 'lis')
    case 'pinyin': { const r = ex.accept.map(x => samePinyin(a, x)); return r.includes('yes') ? { ok: true } : { ok: false, cat: r.includes('tones') ? 'tone' : 'pinyin', note: r.includes('tones') ? 'tones' : undefined, best: ex.accept[0] } }
    case 'order': { const s = clean(a.join('')); return { ok: ex.accept.some(x => clean(x) === s), best: ex.accept[0] } }
    case 'tone': return { ok: ex.tones.every((t, i) => a[i] === t) }
    default: return { ok: !!a }
  }
}
export const givenText = (ex: Ex, a: any): string => ex.type === 'choice' ? (a < 0 ? '—' : ex.options[a]?.text ?? '') : ex.type === 'order' ? a.join('') : ex.type === 'tone' ? a.join('-') : ex.type === 'type' || ex.type === 'pinyin' ? a : ''
/** A typed reply must agree with the scripted line on yes or no: 我要去 is not 我不要去. Question forms (去不去, 有没有) and set words with 不 / 没 / 别 inside don't count. */
export const sameSense = (a: string, b: string) => { const neg = (s: string) => (s.replace(/(.)不\1|有没有|不错|不过|不好意思|不客气|没关系|没事|没问题|特别|别的|别人|差不多|对不起/g, '').match(/[不没别]/g) ?? []).length; return neg(a) % 2 === neg(b) % 2 }
