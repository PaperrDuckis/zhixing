import type { Ex } from './types'
import { C, getUnit } from './content'
import { grammarEx, pick2, quizEx, wordEx } from './exercises'
import { HAN, sample, shuffle, syllables } from './util'
export const AREAS: { id: string; en: string; zh: string; optional?: boolean }[] = [
  { id: 'rec', en: 'Recognising words', zh: '认读词语' }, { id: 'rcl', en: 'Recalling words', zh: '主动回忆' }, { id: 'pin', en: 'Pinyin and tones', zh: '拼音声调' }, { id: 'lis', en: 'Listening', zh: '听力' },
  { id: 'gra', en: 'Grammar', zh: '语法' }, { id: 'ord', en: 'Building sentences', zh: '造句' }, { id: 'rea', en: 'Reading', zh: '阅读' }, { id: 'wri', en: 'Handwriting', zh: '手写', optional: true }, { id: 'spk', en: 'Speaking', zh: '口语', optional: true }]
export const START: [string, string, string, number][] = [['new', 'Complete beginner', '零基础', 0], ['return', 'Returning learner', '重新开始', 2], ['h1', 'I once finished HSK 1', '学过 HSK 1', 1], ['h2', 'I once finished HSK 2', '学过 HSK 2', 2], ['h3', 'I once finished HSK 3', '学过 HSK 3', 3], ['h4', 'I once finished HSK 4', '学过 HSK 4', 4], ['unsure', 'Not sure', '不确定', 2]]
export const BLOCK = 4
export async function block(area: string, level: number, used: Set<string>): Promise<Ex[]> {
  const r = Math.random, ws = () => { const p = C.words.filter(w => w.l === level && w.en.length < 60 && [...w.w].every(c => HAN.test(c)) && !used.has(area + w.id)); const s = sample(p, BLOCK, r); s.forEach(w => used.add(area + w.id)); return s }
  const strip = (x: Ex): Ex => ({ ...x, hint: undefined })
  if (area === 'rec') return ws().map(w => ({ ...wordEx(w, 'rec', () => 0), ...pick2(w, r) }) as Ex)
  if (area === 'rcl') return ws().map(w => strip(wordEx(w, 'rcl', () => w.zh.split(w.w).length === 2 ? .6 : 0)))
  if (area === 'pin') return ws().map(w => syllables(w.py).length === [...w.w].length ? ({ key: 'p' + w.id, skill: 'rec', type: 'tone', label: ['Set the tones', '标声调'], zh: w.w, en: w.en, cat: 'tone', syllables: syllables(w.py).map(s => s.s), tones: syllables(w.py).map(s => s.tone) } as Ex) : ({ ...wordEx(w, 'rec', () => .99), type: 'pinyin', accept: [w.py], label: ['Type the pinyin', '写拼音'], zh: w.w, t: undefined, blank: undefined, say: undefined } as Ex))
  if (area === 'lis') return ws().map(w => ({ key: 'l' + w.id, skill: 'lis', type: 'choice', label: ['Listen. What was said?', '听句子，选意思'], say: w.zh, cat: 'listening', ...(o => ({ options: o.map(text => ({ text })), answer: o.indexOf(w.ex) }))(shuffle([w.ex, ...sample(C.words.filter(x => x.l === level && x.id !== w.id), 3, r).map(x => x.ex)], r)) } as Ex))
  if (area === 'gra') return sample(C.grammar.filter(g => g.level === level), BLOCK, r).map(g => sample(grammarEx(g, r).filter(x => x.type === 'choice'), 1, r)[0]).filter(Boolean)
  if (area === 'ord') return sample(C.grammar.filter(g => g.level === level), BLOCK, r).map(g => sample(grammarEx(g, r).filter(x => x.type === 'order'), 1, r)[0]).filter(Boolean)
  if (area === 'wri') return sample(C.words.filter(w => w.l === level && [...w.w].length === 1 && HAN.test(w.w)), 3, r).map(w => strip(wordEx(w, 'wri', r)))
  if (area === 'spk') return sample(C.words.filter(w => w.l === level), 3, r).map(w => ({ key: 's' + w.id, skill: 'spk', type: 'open', mode: 'speak', label: ['Say this in Chinese, out loud', '用中文说出来'], en: w.ex, model: w.zh, say: w.zh, cat: 'vocabulary' } as Ex))
  const us = sample(C.plan.filter(u => u.ready && u.level === level && !used.has('u' + u.id)), 1, r); if (!us[0]) return []; used.add('u' + us[0].id)
  const u = await getUnit(us[0].id); return (u.reading?.check ?? []).slice(0, BLOCK).map((q, i) => quizEx(q, `pl${u.id}${i}`, r, { passage: u.reading!.lines } as any))
}
/** Staircase: pass a level (75%) → go up; fail → go down; stop when the answer is bracketed. Returns next level or the final estimate. */
export function decide(results: Record<number, boolean>, level: number): { next: number } | { done: number } {
  const pass = results[level], up = level + 1, down = level - 1
  if (pass) return up > 4 || up in results ? { done: level } : { next: up }
  return down < 1 ? { done: 0 } : down in results ? { done: down } : { next: down }
}
/** Start where the weaker of recall and grammar says there is something to rebuild. */
export const startUnit = (lv: Record<string, number>) => { const l = Math.min(4, Math.max(1, Math.min(lv.rcl ?? 0, lv.gra ?? 0, lv.lis ?? 0) + (Math.min(lv.rcl ?? 0, lv.gra ?? 0) >= 4 ? 0 : 1))); return (lv.rec ?? 0) === 0 ? 'f01' : C.plan.find(u => u.level === l && u.ready)?.id ?? 'h1-01' }
