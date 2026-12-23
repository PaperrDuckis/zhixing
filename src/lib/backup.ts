import { db, LOCAL_KEYS, TABLES, type DB } from './db'
import { C } from './content'
import { resetPush } from './sync'
export interface Backup { app: 'zhixing'; version: 1; at: number; data: Record<string, any[]> }
export async function exportAll(d: DB = db): Promise<Backup> { const data: Record<string, any[]> = {}; for (const t of TABLES) data[t] = (await d.table(t).toArray()).filter(r => t !== 'kv' || !LOCAL_KEYS.includes(r.id)); return { app: 'zhixing', version: 1, at: Date.now(), data } }
/** Newer row wins; rows only one side has are kept. Used by both restore and sync, so neither can lose progress. */
export async function mergeRows(table: string, rows: any[], d: DB = db): Promise<number> {
  const t = d.table(table); let n = 0
  await d.transaction('rw', t, async () => { const old = await t.bulkGet(rows.map(r => r.id)), put: any[] = []; rows.forEach((r, i) => { const o = old[i]; if (table === 'kv' && LOCAL_KEYS.includes(r.id)) return; if (table === 'time' && o) { if (r.seconds > o.seconds) put.push(r); return } if (!o || r.updated > o.updated) put.push(r) }); n = put.length; await t.bulkPut(put) })
  return n
}
export async function restore(b: any, d: DB = db): Promise<number> { if (b?.app !== 'zhixing' || !b.data) throw new Error('This is not a Zhixing backup file.'); if (b.version > 1) throw new Error('This backup comes from a newer version of the app. Update first.'); let n = 0; for (const t of TABLES) if (Array.isArray(b.data[t])) n += await mergeRows(t, b.data[t].filter((r: any) => r && typeof r.id === 'string'), d); await resetPush(d); return n } // restored rows carry old dates: make the next sync upload everything
const csv = (rows: (string | number)[][]) => '\ufeff' + rows.map(r => r.map(x => /[",\n]/.test(String(x)) ? `"${String(x).replace(/"/g, '""')}"` : x).join(',')).join('\n')
export async function wordsCsv() { const cs = await db.cards.toArray(), m = new Map<string, any>(); for (const c of cs) m.set(c.word, { ...m.get(c.word), [c.skill]: c }); return csv([['word', 'pinyin', 'meaning', 'hsk', 'recognize_stability_days', 'hear', 'produce', 'write', 'lapses'], ...[...m].map(([id, x]) => { const w = C.byId.get(id); return [w?.w ?? id, w?.py ?? '', w?.en ?? '', w?.l ?? '', ...['rec', 'lis', 'rcl', 'wri'].map(k => x[k] ? x[k].s.toFixed(1) : ''), Object.values<any>(x).reduce((a, c) => a + c.lapses, 0)] })]) }
/** false when the person closed the share sheet. An installed iPhone app can't download, so it shares the file instead. */
export async function saveFile(name: string, text: string, type: string): Promise<boolean> {
  const f = new File([text], name, { type }), app = matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone
  if (app && navigator.canShare?.({ files: [f] })) try { await navigator.share({ files: [f] }); return true } catch (e: any) { if (e?.name === 'AbortError') return false }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60_000); return true
}
