import { useMemo, useState } from 'react'
import RAW from '../../content/missions.json'
import { getLibrary, getScenarios } from '../lib/content'
import { db, markProgress } from '../lib/db'
import type { Ex } from '../lib/types'
import { t, useLive, useLoad } from '../lib/store'
import { rng, shuffle } from '../lib/util'
import { finishBlock } from '../lib/study'
import { H, Loading, Page, Row } from '../ui/ui'
import { Runner, Summary, type Result } from '../ui/Runner'
type Item = any[]
export interface Mission { id: string; zh: string; en: string; place: string; level: number; intro: string; steps: { zh: string; en: string; place: string; talk?: string; ex?: Item[] }[] }
export const MISSIONS = RAW as unknown as Mission[]
export const PLACES: [string, string, string, number, number][] = [['airport', 'Airport', '机场', 622, 372], ['campus', 'Campus', '大学', 128, 96], ['dorm', 'Dormitory', '宿舍', 62, 168], ['apartment', 'Apartment', '公寓', 118, 262], ['metro', 'Metro station', '地铁站', 268, 196], ['store', 'Shops', '商店', 208, 128], ['supermarket', 'Supermarket', '超市', 196, 318], ['restaurant', 'Restaurant', '饭馆', 172, 208], ['cafe', 'Café', '咖啡店', 246, 268], ['mall', 'Mall', '商场', 330, 258], ['hospital', 'Hospital', '医院', 96, 350], ['pharmacy', 'Pharmacy', '药店', 160, 384], ['bank', 'Bank', '银行', 320, 140], ['office', 'Offices', '公司', 522, 176], ['station', 'Railway station', '火车站', 272, 62], ['bund', 'The Bund', '外滩', 398, 176], ['lane', 'Old lanes', '弄堂', 290, 344]]
export function Shanghai() {
  const [at, sa] = useState<string>(sessionStorage.place ?? ''), { v: sc } = useLoad(getScenarios, []), { v: lib } = useLoad(getLibrary, []), done = useLive(async () => new Map((await db.progress.toArray()).map(r => [r.id, r.best])), [], new Map<string, number>())
  const here = PLACES.find(p => p[0] === at), n = (p: string) => (sc ?? []).filter(s => s.place === p), pick = (p: string) => { sa(p); sessionStorage.place = p; setTimeout(() => document.getElementById('here')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 30) }
  return <Page en="Life in Shanghai" zh="上海生活" up="#/immerse" wide><div className="grid gap-x-8 gap-y-5 lg:grid-cols-[3fr_2fr]"><div>
    <div className="card overflow-hidden"><svg viewBox="0 0 700 430" className="block w-full select-none" role="group" aria-label={t('Map of places', '地图')} style={{ fontFamily: 'var(--zhserif)' }}>
      <path d="M700 0H520C500 60 380 50 372 120c-6 60 90 70 92 130 2 70-70 90-60 180H700z" fill="var(--sage)" opacity=".55" />
      <path d="M520-6C496 58 382 52 374 122c-6 60 88 70 90 130 2 70-66 92-58 184" fill="none" stroke="var(--sage)" strokeWidth="30" /><path d="M520-6C496 58 382 52 374 122c-6 60 88 70 90 130 2 70-66 92-58 184" fill="none" stroke="var(--jade)" strokeWidth="1" opacity=".35" transform="translate(4 0)" />
      <g fill="none" stroke="var(--line)" strokeWidth="3"><path d="M20 196h240l130-22 134 0 110 200M272 20v176l62 62-46 172M128 96l144-34M118 262l78 56 100 26M62 168l66-72M96 350l64 34M20 300l98-38 150-66" /></g>
      <text x="470" y="352" fontSize="19" fill="var(--jade)" opacity=".75" transform="rotate(-62 470 352)">{t('Huangpu River', '黄浦江')}</text>
      {PLACES.map(([id, en, zh, x, y]) => <a key={id} href="#/shanghai" role="button" aria-pressed={at === id} aria-label={t(en, zh)} onClick={e => { e.preventDefault(); pick(id) }} style={{ cursor: 'pointer' }}><rect x={x - 46} y={y - 20} width="92" height="48" fill="transparent" /><circle cx={x} cy={y - 8} r={at === id ? 9 : 6} fill={at === id ? 'var(--red)' : 'var(--jade)'} /><text x={x} y={y + 18} textAnchor="middle" fontSize="19" fontWeight="600" fill="var(--ink)" stroke="var(--card)" strokeWidth="4" paintOrder="stroke">{zh}</text></a>)}</svg></div>
    <p className="small muted mt-2">{t('A sketch for practice, not a street map. Shops and people are fictional.', '练习用示意图，商店和人物均为虚构。')}</p>
    <div id="here">{here ? <><H en={here[1]} zh={here[2]} /><div className="card rows">{!sc ? <Loading /> : n(at).sort((a, b) => a.level - b.level).map(s => <Row key={s.id} href={`#/talk/${s.id}`} title={t(s.en, s.zh)} sub={`HSK ${s.level} · ${s.goal}`} right={done.has('talk:' + s.id) ? <span className="small text-jade">{Math.round(done.get('talk:' + s.id)! * 100)}%</span> : undefined} />)}{(lib ?? []).filter(x => x.kind === 'realia' && (x as any).place === at).map(x => <Row key={x.id} href={`#/item/${x.id}`} title={x.reading?.zh} sub={x.reading?.en} />)}</div></> : <p className="mt-4">{t('Tap a place to see what happens there.', '点一个地方，看看会发生什么。')}</p>}</div></div>
    <div><H en="Missions" zh="任务" /><div className="card rows">{MISSIONS.map(m => { const k = m.steps.filter((_, i) => stepDone(done, m, i)).length; return <Row key={m.id} href={`#/mission/${m.id}`} title={t(m.en, m.zh)} sub={`HSK ${m.level} · ${t(`${k} of ${m.steps.length} steps`, `${k}/${m.steps.length} 步`)}`} /> })}</div></div></div></Page>
}
const stepDone = (d: Map<string, number>, m: Mission, i: number) => (d.get(m.steps[i].talk ? 'talk:' + m.steps[i].talk : `mission:${m.id}:${i}`) ?? 0) >= .6
export function toEx(it: Item, key: string): Ex {
  const [k, en, a, b, c, d, say] = it, base = { key, skill: 'spk' as const, cat: 'vocabulary' as const, en }
  if (k === 'choice') { const o = shuffle((b as string[]).map((text, i) => ({ text, i })), rng(key.length * 31 + key.charCodeAt(key.length - 1))); return { ...base, skill: say ? 'lis' : 'rea', type: 'choice', cat: say ? 'listening' : 'reading', label: say ? ['Listen', '听一听'] : ['What do you do?', '怎么办？'], ask: en, en: undefined, zh: a || undefined, say, why: d, options: o.map(x => ({ text: x.text })), answer: o.findIndex(x => x.i === c) } as Ex }
  if (k === 'type') return { ...base, skill: 'rcl', type: 'type', label: ['Say it in Chinese', '用中文说'], accept: a, say: a[0] } as Ex
  if (k === 'order') return { ...base, skill: 'gra', type: 'order', cat: 'order', label: ['Build the sentence', '连词成句'], parts: a, accept: [a.join('')], say: a.join('') } as Ex
  return { ...base, type: 'open', mode: k === 'write' ? 'write' : 'speak', label: k === 'write' ? ['Write', '写一写'] : ['Say it out loud', '开口说'], model: a, say: k === 'write' ? undefined : a } as Ex
}
export function MissionPage({ id, step }: { id: string; step?: string }) {
  const m = MISSIONS.find(x => x.id === id), i = step === undefined ? -1 : +step, [res, sr] = useState<Result[] | null>(null), done = useLive(async () => new Map((await db.progress.toArray()).map(r => [r.id, r.best])), [], new Map<string, number>()), items = useMemo(() => (m?.steps[i]?.ex ?? []).map((x, k) => toEx(x, `${id}/${i}/${k}`)), [id, i])
  if (!m) return <Page en="Not found" zh="没有找到" up="#/shanghai"><p /></Page>
  if (res) return <Summary res={res} pass={.6}><a className="btn go" href={`#/mission/${id}`}>{t('Back to the mission', '回到任务')}</a></Summary>
  if (items.length) return <Runner items={items} title={m.steps[i].en} opts={{ requeue: false, srs: false }} onDone={async r => { sr(r); await markProgress(`mission:${id}:${i}`, r.filter(x => x.ok).length / r.length); await finishBlock('speak') }} />
  const k = m.steps.filter((_, j) => stepDone(done, m, j)).length, nx = m.steps.findIndex((_, j) => !stepDone(done, m, j)), link = (j: number) => m.steps[j].talk ? `#/talk/${m.steps[j].talk}` : `#/mission/${id}/${j}`
  return <Page en={m.en} zh={m.zh} up="#/shanghai"><p className="mb-5">{m.intro}</p><ol className="card rows">{m.steps.map((s, j) => <li key={j} className={j ? 'border-t border-line' : ''}><Row href={link(j)} title={t(s.en, s.zh)} sub={t(s.zh, '')} lead={<span className={'grid h-7 w-7 flex-none place-items-center rounded-full border-2 text-sm ' + (stepDone(done, m, j) ? 'border-jade bg-jade text-bg' : j === nx ? 'border-jade' : 'border-line')}>{stepDone(done, m, j) ? '✓' : j + 1}</span>} right={<span className="small muted">{PLACES.find(p => p[0] === s.place)?.[t('1', '2') === '1' ? 1 : 2]}</span>} /></li>)}</ol>
    {nx >= 0 ? <a className="btn go mt-4 w-full" href={link(nx)}>{k ? t('Next step', '下一步') : t('Begin', '开始')}</a> : <p className="mt-4 rounded-xl bg-sage px-4 py-3">{t('Mission complete.', '任务完成！')}</p>}</Page>
}
