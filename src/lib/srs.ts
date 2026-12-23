import { createEmptyCard, fsrs, generatorParameters, Rating, State, type Card } from 'ts-fsrs'
import { db, type CardRow } from './db'
import type { Skill, Word } from './types'
import { DAY, uid } from './util'
export const F = fsrs(generatorParameters({ request_retention: 0.9, enable_fuzz: true, enable_short_term: true }))
export { Rating }
export const SKILLS: Skill[] = ['rec', 'lis', 'rcl', 'wri']
export const SKILL_NAME: Record<string, [string, string]> = { rec: ['Recognize', '认读'], lis: ['Hear', '听辨'], rcl: ['Produce', '说出'], wri: ['Write', '书写'], gra: ['Grammar', '语法'], rea: ['Reading', '阅读'], spk: ['Speaking', '口语'] }
const toCard = (r: CardRow): Card => ({ due: new Date(r.due), stability: r.s, difficulty: r.d, elapsed_days: 0, scheduled_days: 0, learning_steps: r.steps, reps: r.reps, lapses: r.lapses, state: r.state as State, last_review: r.last ? new Date(r.last) : undefined })
const fromCard = (id: string, word: string, skill: Skill, c: Card, now: number): CardRow => ({ id, word, skill, due: +c.due, s: c.stability, d: c.difficulty, reps: c.reps, lapses: c.lapses, state: c.state, last: c.last_review ? +c.last_review : 0, steps: c.learning_steps, updated: now })

export const cardId = (word: string, skill: Skill) => `${word}:${skill}`
export function schedule(row: CardRow | undefined, id: string, word: string, skill: Skill, rating: 1 | 2 | 3 | 4, now = Date.now()): CardRow {
  const { card } = F.next(row ? toCard(row) : createEmptyCard(new Date(now)), new Date(now), rating as any)
  return { ...fromCard(id, word, skill, card, now), ...(rating > 1 ? { ok: row?.ok ?? now } : {}) } // ok: first right answer since the last lapse
}
export async function review(word: string, skill: Skill, rating: 1 | 2 | 3 | 4, ms = 0) {
  const id = cardId(word, skill), now = Date.now(), row = await db.cards.get(id)
  await db.cards.put(schedule(row, id, word, skill, rating, now))
  const rev = uid(); await db.reviews.put({ id: rev, card: id, at: now, rating, ms, updated: now })
  return { id, word, skill, row, rev, ms }
}
export type Reviewed = Awaited<ReturnType<typeof review>>
/** The learner overruled the grader: put the card back and count one Good instead of the lapse. */
export async function regrade(r: Reviewed) {
  const now = Date.now(); await db.cards.put(schedule(r.row, r.id, r.word, r.skill, 3, now)); await db.reviews.put({ id: r.rev, card: r.id, at: now, rating: 3, ms: r.ms, updated: now })
}
export function preview(row: CardRow | undefined) { const now = new Date(), r = F.repeat(row ? toCard(row) : createEmptyCard(now), now) as any; return [1, 2, 3, 4].map(k => gap(+r[k].card.due - +now)) }
const gap = (ms: number) => ms < 36e5 ? `${Math.max(1, Math.round(ms / 6e4))}m` : ms < DAY ? `${Math.round(ms / 36e5)}h` : ms < 60 * DAY ? `${Math.round(ms / DAY)}d` : `${Math.round(ms / DAY / 30)}mo`
/** probability of recall right now, 0..1 */
export function strength(r: CardRow | undefined, now = Date.now()) { return r && r.last ? F.get_retrievability(toCard(r), new Date(now), false) as number : 0 }
/** probably remembered: enough to hide its pinyin, not enough to claim it is learned */
export const isFamiliar = (r: CardRow | undefined) => !!r && r.s >= 7 && strength(r) >= 0.8
/** "known" needs evidence that lasts: right answers at least a week apart with no lapse between, and likely recall now */
export const isKnown = (r: CardRow | undefined) => isFamiliar(r) && !!r!.ok && r!.last - r!.ok >= 7 * DAY
/** After placement: words at or below the tested level start as due reviews spread over the coming weeks, not as new cards. */
export function seedCards(words: Word[], levels: Record<Skill, number>, perDay: number, now = Date.now()): CardRow[] {
  const out: CardRow[] = []
  for (const k of SKILLS) {
    const ws = words.filter(w => w.l > 0 && w.l <= levels[k]).sort((a, b) => b.l - a.l), per = Math.max(5, Math.round(perDay / SKILLS.length))
    ws.forEach((w, i) => { const day = Math.floor(i / per); out.push({ id: cardId(w.id, k), word: w.id, skill: k, due: now + day * DAY, s: w.l < levels[k] ? 6 : 3, d: 5.5, reps: 1, lapses: 0, state: State.Review, last: now - 2 * DAY, steps: 0, seeded: true, updated: 1 }) // oldest possible stamp: a guess never replaces real reviews from another device
      })
  }
  return out
}
