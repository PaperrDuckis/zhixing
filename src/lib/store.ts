import { useEffect, useState, useSyncExternalStore } from 'react'
import { liveQuery } from 'dexie'
import { DEFAULTS, getKv, setKv, type Settings } from './db'
let S: Settings = DEFAULTS, pledge = 0, sos = 0
const subs = new Set<() => void>(), emit = () => { snap = { ...S }; subs.forEach(f => f()) }
let snap: Settings = { ...S }
export const settings = () => S
export async function bootSettings() { S = { ...DEFAULTS, ...(await getKv('settings', {})) }; pledge = await getKv('pledge', 0); apply(); emit() }
export async function set(p: Partial<Settings>) { S = { ...S, ...p }; apply(); emit(); await setKv('settings', S) }
export function useSettings() { return useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f) }, () => snap) }
function apply() {
  const r = document.documentElement, dark = S.theme === 'dark' || S.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches
  r.classList.toggle('dark', dark); r.classList.toggle('still', !S.motion); r.classList.toggle('contrast', S.contrast); r.style.setProperty('--zh', String(S.size)); r.lang = zhUi() ? 'zh-CN' : 'en'
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#101916' : '#F8F7F3')
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { apply(); emit() })
/* Language pledge: the whole interface and all support turn Chinese until the timer ends. `sos` shows English for 30 seconds. */
export const pledged = () => pledge > Date.now()
export const pledgeEnd = () => pledge
export const helping = () => sos > Date.now()
export async function setPledge(until: number) { pledge = until; await setKv('pledge', until); apply(); emit() }
export function callHelp() { sos = Date.now() + 30_000; apply(); emit(); setTimeout(() => { apply(); emit() }, 30_100) }
export const zhUi = () => !helping() && (pledged() || S.ui === 'zh')
export const t = (en: string, zh: string) => zhUi() ? zh : en
setInterval(() => { if (pledge && pledge <= Date.now()) { pledge = 0; setKv('pledge', 0); apply(); emit() } }, 5000)
/** re-render on any change to the tables the query touches */
export function useLive<T>(q: () => Promise<T> | T, deps: any[], init: T): T { const [v, sv] = useState(init); useEffect(() => { const s = liveQuery(q).subscribe({ next: sv, error: e => console.error(e) }); return () => s.unsubscribe() }, deps); return v }
export function useLoad<T>(f: () => Promise<T>, deps: any[]): { v?: T; err?: Error } { const [s, ss] = useState<{ v?: T; err?: Error }>({}); useEffect(() => { let on = true; ss({}); f().then(v => on && ss({ v }), err => on && ss({ err })); return () => { on = false } }, deps); return s }
