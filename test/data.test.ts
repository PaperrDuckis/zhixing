import { beforeEach, describe, expect, it, vi } from 'vitest'
import { files } from './setup'
import { addTime, byDay, DB, db, type CardRow } from '../src/lib/db'
import { exportAll, mergeRows, restore } from '../src/lib/backup'
import { resetPush, signIn, signOut, syncNow, syncState } from '../src/lib/sync'
import { isFamiliar, isKnown, regrade, review, schedule, seedCards, strength } from '../src/lib/srs'
import { DAY, today } from '../src/lib/util'
let n = 0
const fresh = () => new DB('t' + n++)
const card = (id: string, updated: number, reps = 1) => ({ id, word: id.split(':')[0], skill: 'rec', due: updated, s: 1, d: 5, reps, lapses: 0, state: 2, last: updated, steps: 0, updated }) as CardRow
describe('review scheduling', () => {
  it('orders the four ratings and lengthens with success', () => {
    const now = Date.UTC(2026, 0, 1), first = [1, 2, 3, 4].map(r => schedule(undefined, 'a:rec', 'a', 'rec', r as any, now).due - now)
    expect(first[0]).toBeLessThanOrEqual(first[1]); expect(first[1]).toBeLessThanOrEqual(first[2]); expect(first[2]).toBeLessThan(first[3])
    let c = schedule(undefined, 'a:rec', 'a', 'rec', 3, now), gaps: number[] = []; for (let i = 0; i < 6; i++) { const at = c.due; c = schedule(c, 'a:rec', 'a', 'rec', 3, at); gaps.push(c.due - at) }
    expect(gaps[5]).toBeGreaterThan(20 * DAY); expect(gaps[5]).toBeGreaterThan(gaps[2])
    const forgot = schedule(c, 'a:rec', 'a', 'rec', 1, c.due); expect(forgot.lapses).toBe(1); expect(forgot.due - c.due).toBeLessThan(DAY)
  })
  it('keeps skills separate', async () => { await review('w', 'rec', 4); expect(await db.cards.get('w:rec')).toBeTruthy(); expect(await db.cards.get('w:rcl')).toBeUndefined(); expect(await db.reviews.count()).toBe(1) })
  it('does not call one success known', () => { const now = Date.now(), c = schedule(undefined, 'x:rec', 'x', 'rec', 3, now); expect(isKnown(c)).toBe(false); expect(strength(c, now + 60 * DAY)).toBeLessThan(strength(c, now + DAY)) })
  it('calls a word known only after right answers a week or more apart', () => {
    const now = Date.now(), ago = (d: number) => now - d * DAY, next = (c: any, r: any, at: number) => schedule(c, 'x:rec', 'x', 'rec', r, at)
    const easy = next(undefined, 4, ago(0)); expect(isFamiliar(easy)).toBe(true); expect(isKnown(easy)).toBe(false) // "Knew it already" is a claim, not evidence
    expect(isKnown(next(next(undefined, 4, ago(9)), 3, now))).toBe(true)
    expect(isKnown(next(next(next(undefined, 4, ago(20)), 1, ago(3)), 3, now))).toBe(false) // a lapse starts the week again
  })
  it('undoes the lapse when a rejected answer was right', async () => {
    await review('u', 'rec', 3); const before = (await db.cards.get('u:rec'))!, r = await review('u', 'rec', 1); await regrade(r); const c = (await db.cards.get('u:rec'))!
    expect(c.lapses).toBe(before.lapses); expect(c.s).toBeGreaterThanOrEqual(before.s); expect((await db.reviews.where('card').equals('u:rec').toArray()).map(x => x.rating)).toEqual([3, 3])
  })
  it('adds up the time spent on two devices in one day', async () => { await addTime(30); await addTime(30); const mine = await db.time.toArray(); expect(mine.length).toBe(1); await mergeRows('time', [{ id: today() + '@other', seconds: 100, updated: 1 }]); expect(byDay(await db.time.toArray()).get(today())).toBe(160) })
  it('spreads seeded words over days instead of dumping them at once', () => { const ws = Array.from({ length: 300 }, (_, i) => ({ id: 'w' + i, l: 1 })) as any, cs = seedCards(ws, { rec: 1, lis: 1, rcl: 0, wri: 0 } as any, 60), now = Date.now(); expect(cs.length).toBe(600); expect(cs.filter(c => c.due <= now + DAY / 2).length).toBeLessThanOrEqual(60); expect(cs.every(c => c.seeded)).toBe(true) })
})
describe('backup', () => {
  it('round-trips everything except device-only settings', async () => {
    const a = fresh(), b = fresh(); await a.cards.put(card('a:rec', 5)); await a.notes.put({ id: 'a', text: '笔记', updated: 5 }); await a.kv.bulkPut([{ id: 'settings', value: { ui: 'zh' }, updated: 5 }, { id: 'sync', value: { access: 'secret' }, updated: 5 }])
    const f = JSON.parse(JSON.stringify(await exportAll(a))); expect(JSON.stringify(f)).not.toContain('secret'); expect(await restore(f, b)).toBe(3); expect((await b.notes.get('a'))?.text).toBe('笔记'); expect(await b.kv.get('sync')).toBeUndefined()
  })
  it('never replaces newer progress with older', async () => { const b = fresh(); await b.cards.put(card('a:rec', 9, 7)); await restore({ app: 'zhixing', version: 1, at: 0, data: { cards: [card('a:rec', 5, 1), card('b:rec', 1)] } }, b); expect((await b.cards.get('a:rec'))?.reps).toBe(7); expect(await b.cards.count()).toBe(2) })
  it('refuses foreign files and survives junk rows', async () => { const b = fresh(); await expect(restore({ hello: 1 }, b)).rejects.toThrow(/not a Zhixing/); await expect(restore({ app: 'zhixing', version: 9, data: {} }, b)).rejects.toThrow(/newer/); expect(await restore({ app: 'zhixing', version: 1, data: { cards: [null, 3, { id: 4 }] } }, b)).toBe(0) })
  it('keeps the longer study time for a day', async () => { const b = fresh(); await b.time.put({ id: '2026-01-01', seconds: 600, updated: 9 }); await mergeRows('time', [{ id: '2026-01-01', seconds: 900, updated: 1 }], b); await mergeRows('time', [{ id: '2026-01-01', seconds: 100, updated: 99 }], b); expect((await b.time.get('2026-01-01'))?.seconds).toBe(900) })
})
/** in-memory stand-in for Supabase auth + the records table with its server-side stamp */
function server() {
  const rows = new Map<string, any>(); let clock = 0, exp = 3600, refreshed = 0
  const j = (b: any, status = 200) => new Response(b === null ? '' : JSON.stringify(b), { status })
  const f = async (u: any, init: any = {}) => {
    const url = new URL(String(u)), h = init.headers ?? {}, tok = { access_token: 'T', refresh_token: 'R', expires_in: exp, user: { id: 'U' } }
    if (h.apikey !== 'anon') return j({ message: 'bad key' }, 401)
    if (url.pathname === '/auth/v1/token') { if (url.searchParams.get('grant_type') === 'refresh_token') { refreshed++; return j(tok) } return JSON.parse(init.body).password === 'pw' ? j(tok) : j({ error_description: 'Invalid login credentials' }, 400) }
    if (h.authorization !== 'Bearer T') return j({ message: 'no auth' }, 401)
    if (init.method === 'POST') { for (const r of JSON.parse(init.body)) { if (r.user_id !== 'U') return j({ message: 'rls' }, 403); rows.set(r.tbl + '/' + r.id, { ...r, synced_at: new Date(1e12 + ++clock * 1000).toISOString() }) } return j(null, 201) }
    const since = url.searchParams.get('synced_at')!.slice(4), off = +url.searchParams.get('offset')!, lim = +url.searchParams.get('limit')!
    return j([...rows.values()].filter(r => r.synced_at >= since).sort((a, b) => a.synced_at < b.synced_at ? -1 : 1).slice(off, off + lim))
  }
  return { f, rows, expire: () => { exp = 0 }, get refreshed() { return refreshed } }
}
describe('sync between two devices', () => {
  let s: ReturnType<typeof server>, ipad: DB, phone: DB
  beforeEach(async () => { s = server(); vi.stubGlobal('fetch', s.f); ipad = fresh(); phone = fresh(); for (const d of [ipad, phone]) await signIn('https://x.example', 'anon', 'a@example.com', 'pw', false, d); return () => { vi.stubGlobal('fetch', files) } })
  it('carries progress both ways and settles', async () => {
    const t = Date.now(); await ipad.cards.put(card('a:rec', t, 1)); await syncNow(ipad); await syncNow(phone); expect((await phone.cards.get('a:rec'))?.reps).toBe(1)
    const u = Date.now() + 5; await phone.cards.put(card('a:rec', u, 2)); await phone.notes.put({ id: 'n', text: 'hi', updated: u }); await syncNow(phone); await syncNow(ipad)
    expect((await ipad.cards.get('a:rec'))?.reps).toBe(2); expect((await ipad.notes.get('n'))?.text).toBe('hi')
  })
  it('keeps the newest version when both changed offline, whichever syncs first', async () => {
    const t = Date.now(); await ipad.cards.put(card('a:rec', t + 50, 5)); await phone.cards.put(card('a:rec', t + 20, 2)); await phone.cards.put(card('b:rec', t + 20, 1))
    await syncNow(ipad); await syncNow(phone); await syncNow(ipad); await syncNow(phone)
    for (const d of [ipad, phone]) { expect((await d.cards.get('a:rec'))?.reps).toBe(5); expect(await d.cards.count()).toBe(2) } expect(s.rows.get('cards/a:rec').data.reps).toBe(5)
  })
  it('pages through a large first sync', async () => { const t = Date.now(); await ipad.cards.bulkPut(Array.from({ length: 2300 }, (_, i) => card(`w${i}:rec`, t))); await syncNow(ipad); await syncNow(phone); expect(await phone.cards.count()).toBe(2300) })
  it('uploads a restored backup even though its rows are old', async () => { await syncNow(ipad); await restore({ app: 'zhixing', version: 1, data: { cards: [card('old:rec', 1000)] } }, ipad); await syncNow(ipad); expect(s.rows.has('cards/old:rec')).toBe(true) })
  it('never lets a placement guess replace reviews made elsewhere', async () => {
    const real = { ...card('w1:rec', Date.now() - 9 * DAY, 6) }; await phone.cards.put(real); await syncNow(phone)
    await syncNow(ipad); await ipad.cards.clear(); await ipad.cards.bulkPut(seedCards([{ id: 'w1', l: 1 }, { id: 'w2', l: 1 }] as any, { rec: 1, lis: 0, rcl: 0, wri: 0 } as any, 60)); await resetPush(ipad); await syncNow(ipad)
    s.rows.get('cards/w1:rec').data.reps === 6 || expect.unreachable('server copy replaced'); await phone.kv.update('sync', { value: { ...(await syncState(phone))!, pulled: '' } }); await syncNow(phone); expect((await phone.cards.get('w1:rec'))?.reps).toBe(6); expect(s.rows.has('cards/w2:rec')).toBe(true)
  })
  it('runs one sync at a time and stays signed out if you sign out during it', async () => { await ipad.cards.put(card('a:rec', Date.now())); const p = syncNow(ipad); expect(syncNow(ipad)).toBe(p); await signOut(ipad); await p; expect(await syncState(ipad)).toBeUndefined() })
  it('picks up a row whose server stamp was slightly late', async () => { await ipad.cards.put(card('a:rec', Date.now())); await syncNow(ipad); await syncNow(phone); s.rows.set('cards/late:rec', { user_id: 'U', tbl: 'cards', id: 'late:rec', data: card('late:rec', 5), synced_at: new Date(1e12 - 60_000).toISOString() }); await syncNow(phone); expect(await phone.cards.get('late:rec')).toBeTruthy() })
  it('never uploads the sign-in tokens', async () => { await ipad.kv.put({ id: 'settings', value: 1, updated: Date.now() }); await syncNow(ipad); expect([...s.rows.keys()]).toEqual(['kv/settings']) })
  it('refreshes an expired session and reports a wrong password', async () => { s.expire(); await signIn('https://x.example', 'anon', 'a@example.com', 'pw', false, ipad); await syncNow(ipad); expect(s.refreshed).toBe(1); await expect(signIn('https://x.example', 'anon', 'a', 'no', false, phone)).rejects.toThrow('Invalid login') })
  it('leaves local data alone when the server is down', async () => { await phone.cards.put(card('a:rec', Date.now())); vi.stubGlobal('fetch', async () => { throw new TypeError('offline') }); await expect(syncNow(phone)).rejects.toThrow(); expect(await phone.cards.count()).toBe(1) })
})
