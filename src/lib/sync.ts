import { db, LOCAL_KEYS, TABLES, type DB } from './db'
import { mergeRows } from './backup'
/* Sync against any Supabase project that has run supabase/migrations/001_records.sql. The anon key is public by design; row-level security keeps rows private. */
export interface SyncState { url: string; key: string; email: string; access: string; refresh: string; exp: number; uid: string; pushed: number; pulled: string; last: number; resets?: number }
const env = (import.meta as any).env ?? {}
export const DEFAULT_URL: string = env.VITE_SUPABASE_URL ?? '', DEFAULT_KEY: string = env.VITE_SUPABASE_ANON_KEY ?? ''
const load = async (d: DB) => (await d.kv.get('sync'))?.value as SyncState | undefined
const save = (d: DB, s: SyncState | null) => s ? d.kv.put({ id: 'sync', value: s, updated: Date.now() }) : d.kv.delete('sync')
export const syncState = (d: DB = db) => load(d)
/** write only while the same account is still signed in, so signing out during a sync sticks */
const patch = (d: DB, uid: string, p: Partial<SyncState>) => d.transaction('rw', d.kv, async () => { const s = await load(d); if (s?.uid === uid) await save(d, { ...s, ...p }) })
/** upload everything again next time (after a restore or placement, whose rows carry old dates) */
export async function resetPush(d: DB = db) { const s = await load(d); if (s) await patch(d, s.uid, { pushed: 0, resets: (s.resets ?? 0) + 1 }) }
const OVERLAP = 5 * 60_000 // rows committed late by another device can carry a slightly earlier stamp
async function call(s: { url: string; key: string; access?: string }, path: string, init: RequestInit = {}) {
  const r = await fetch(s.url.replace(/\/$/, '') + path, { ...init, headers: { apikey: s.key, 'content-type': 'application/json', ...(s.access ? { authorization: `Bearer ${s.access}` } : {}), ...(init.headers as any) } })
  const body = await r.text(), j = body ? JSON.parse(body) : null
  if (!r.ok) throw Object.assign(new Error(j?.error_description || j?.msg || j?.message || `Sync server said ${r.status}`), { status: r.status })
  return j
}
const take = (s: SyncState, j: any): SyncState => ({ ...s, access: j.access_token, refresh: j.refresh_token, exp: Date.now() + j.expires_in * 1000 - 60_000, uid: j.user.id })
export async function signIn(url: string, key: string, email: string, password: string, create: boolean, d: DB = db) {
  const base = { url, key, email, access: '', refresh: '', exp: 0, uid: '', pushed: 0, pulled: '', last: 0 } as SyncState
  const j = await call(base, create ? '/auth/v1/signup' : '/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password }) })
  if (!j?.access_token) throw new Error('Account created. Confirm the email Supabase sent you, then sign in.')
  await save(d, take(base, j))
}
export const signOut = (d: DB = db) => save(d, null)
const running = new Map<DB, Promise<{ up: number; down: number } | null>>()
/** one sync at a time; a second request joins the first */
export function syncNow(d: DB = db) { let p = running.get(d); if (!p) running.set(d, p = run(d).finally(() => running.delete(d))); return p }
async function run(d: DB): Promise<{ up: number; down: number } | null> {
  let s = await load(d); if (!s) return null
  if (Date.now() > s.exp) { s = take(s, await call({ url: s.url, key: s.key }, '/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: s.refresh }) })); await patch(d, s.uid, { access: s.access, refresh: s.refresh, exp: s.exp }) }
  const started = Date.now(); let down = 0, up = 0, cursor = s.pulled ? new Date(+new Date(s.pulled) - OVERLAP).toISOString() : '1970-01-01T00:00:00Z', off = 0
  for (;;) { // pull first so our own newer rows win on push
    const rows: any[] = await call(s, `/rest/v1/records?select=tbl,id,data,synced_at&synced_at=gte.${encodeURIComponent(cursor)}&order=synced_at.asc,tbl.asc,id.asc&limit=1000&offset=${off}`)
    const by = new Map<string, any[]>(); for (const r of rows) if ((TABLES as readonly string[]).includes(r.tbl)) by.set(r.tbl, [...(by.get(r.tbl) ?? []), r.data])
    for (const [t, rs] of by) down += await mergeRows(t, rs, d)
    if (rows.length) s.pulled = rows[rows.length - 1].synced_at
    if (rows.length < 1000) break; off += 1000
  }
  for (const t of TABLES) {
    const rows = (await d.table(t).where('updated').above(s.pushed).toArray()).filter(r => t !== 'kv' || !LOCAL_KEYS.includes(r.id))
    for (let i = 0; i < rows.length; i += 500) { const part = rows.slice(i, i + 500); await call(s, '/rest/v1/records?on_conflict=user_id,tbl,id', { method: 'POST', headers: { prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(part.map(r => ({ user_id: s!.uid, tbl: t, id: r.id, data: r, updated: r.updated }))) }); up += part.length }
  }
  // a restore or placement during the upload reset `pushed`: leave its 0 alone
  const now = await load(d); await patch(d, s.uid, { pulled: s.pulled, last: Date.now(), ...(now?.resets !== s.resets ? {} : { pushed: started - 1 }) })
  return { up, down }
}
