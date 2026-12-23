import Dexie, { type Table } from 'dexie'
import type { Ex, ErrorCat, Skill } from './types'
import { today, uid } from './util'
export interface CardRow { id: string; word: string; skill: Skill; due: number; s: number; d: number; reps: number; lapses: number; state: number; last: number; steps: number; seeded?: boolean; ok?: number; updated: number }
export interface ReviewRow { id: string; card: string; at: number; rating: number; ms: number; updated: number }
export interface AttemptRow { id: string; at: number; day: string; type: string; skill: string; ok: boolean; word?: string; gram?: string; unit?: string; ms: number; updated: number }
export interface MistakeRow { id: string; ex: Ex; given: string; cat: ErrorCat; count: number; okDays: string[]; first: number; last: number; resolved: boolean; updated: number }
export interface ProgressRow { id: string; score: number; best: number; times: number; at: number; updated: number }
export interface TimeRow { id: string; seconds: number; updated: number }
export interface KvRow { id: string; value: any; updated: number }
export interface NoteRow { id: string; text: string; updated: number }
export interface DeckRow { id: string; deck: string; word: string; removed?: boolean; updated: number }
export interface ExamRow { id: string; paper: string; level: number; at: number; timed: boolean; seconds: number; sections: Record<string, [number, number]>; wrong: string[]; updated: number }
class DB extends Dexie {
  cards!: Table<CardRow, string>; reviews!: Table<ReviewRow, string>; attempts!: Table<AttemptRow, string>; mistakes!: Table<MistakeRow, string>
  progress!: Table<ProgressRow, string>; time!: Table<TimeRow, string>; kv!: Table<KvRow, string>; notes!: Table<NoteRow, string>; decks!: Table<DeckRow, string>; exams!: Table<ExamRow, string>
  constructor(name = 'zhixing') {
    super(name)
    // Add new versions below; never edit a shipped one, or existing learners lose data on update.
    this.version(1).stores({ cards: 'id, word, due, updated', reviews: 'id, card, at, updated', attempts: 'id, at, day, updated', mistakes: 'id, last, updated', progress: 'id, updated', time: 'id, updated', kv: 'id, updated', notes: 'id, updated', decks: 'id, deck, word, updated', exams: 'id, at, updated' })
  }
}
export { DB }
export const db = new DB()
export const TABLES = ['cards', 'reviews', 'attempts', 'mistakes', 'progress', 'time', 'kv', 'notes', 'decks', 'exams'] as const
/** settings that belong to one device and are never synced or restored */
export const LOCAL_KEYS = ['sync', 'packs', 'device']
export async function getKv<T>(id: string, d: T): Promise<T> { return (await db.kv.get(id))?.value ?? d }
export const setKv = (id: string, value: any) => db.kv.put({ id, value, updated: Date.now() })
export interface Settings { ui: 'en' | 'zh'; theme: 'auto' | 'light' | 'dark'; size: number; aid: Aid; trad: boolean; serif: boolean; goal: number; path: 'recovery' | 'course' | 'immersion'; game: boolean; grid: 'tian' | 'mi' | 'blank'; rate: number; newPerDay: number; name: string; motion: boolean; contrast: boolean; hand: 'any' | 'pen'; recog: boolean }
export type Aid = 'chars' | 'pinyin' | 'smart' | 'english' | 'both'
export const DEFAULTS: Settings = { ui: 'en', theme: 'auto', size: 1, aid: 'smart', trad: false, serif: false, goal: 30, path: 'recovery', game: true, grid: 'mi', rate: 1, newPerDay: 12, name: '', motion: true, contrast: false, hand: 'any', recog: false }
/** Time is stored per day and device, so two devices used on one day add up when they sync. */
let dev = ''
export async function addTime(seconds: number) { if (!dev) { dev = await getKv('device', ''); if (!dev) await setKv('device', dev = uid().slice(-6)) } const id = `${today()}@${dev}`; await db.transaction('rw', db.time, async () => { const r = await db.time.get(id); await db.time.put({ id, seconds: (r?.seconds ?? 0) + seconds, updated: Date.now() }) }) }
export function byDay(rows: TimeRow[]) { const m = new Map<string, number>(); for (const r of rows) { const d = r.id.slice(0, 10); m.set(d, (m.get(d) ?? 0) + r.seconds) } return m }
export async function markProgress(id: string, score: number) { const r = await db.progress.get(id); await db.progress.put({ id, score, best: Math.max(score, r?.best ?? 0), times: (r?.times ?? 0) + 1, at: Date.now(), updated: Date.now() }) }
export const newId = uid
