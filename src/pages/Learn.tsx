import { useMemo, useRef, useState } from 'react'
import { db, markProgress, setKv } from '../lib/db'
import { C, LEVEL, getUnit } from '../lib/content'
import { PASS, finishBlock, readCheck, stepDrill, stepWords, stepsOf } from '../lib/study'
import { review } from '../lib/srs'
import { useLive, useLoad, t } from '../lib/store'
import { play } from '../lib/audio'
import type { Ex, Unit, Word } from '../lib/types'
import { Bar, Fail, H, Icon, Loading, Page, Row, Seg, nav } from '../ui/ui'
import { LineView, Speak, WordCard, Zh } from '../ui/Zh'
import { Runner, Summary, type Result, Recorder } from '../ui/Runner'
import { Player } from '../ui/Player'
import { GrammarBody } from './Library'
export const useDone = () => useLive(async () => new Map((await db.progress.toArray()).map(r => [r.id, r.best])), [], new Map<string, number>())
export default function Learn() {
  const done = useDone(), [lv, sl] = useState(() => +(sessionStorage.lv ?? 1)), us = C.plan.filter(u => u.level === lv)
  return <Page en="Learn" zh="学习"><Seg label={t('Level', '级别')} v={lv} set={v => { sl(v); sessionStorage.lv = v }} opts={[0, 1, 2, 3, 4].map(l => [l, l ? `HSK ${l}` : t('Basics', '基础')])} />
    <div className="card rows mt-4">{us.map((u, i) => { const st = stepsOf(u), n = st.filter(([s]) => (done.get(`${u.id}:${s}`) ?? 0) >= PASS).length; return <Row key={u.id} href={u.ready ? `#/unit/${u.id}` : undefined} lead={<span className={'grid h-10 w-10 flex-none place-items-center rounded-lg text-lg ' + (n === st.length ? 'bg-jade text-bg' : 'bg-sage')} style={{ fontFamily: 'var(--serif)' }}>{n === st.length ? <Icon n="check" s={18} /> : i + 1}</span>} title={<>{t(u.en, u.zh)} <span className="muted ml-1 font-normal" lang="zh">{t(u.zh, '')}</span></>} sub={u.ready ? <>{u.story}{n > 0 && n < st.length && <span className="mt-1.5 block"><Bar v={n / st.length} /></span>}</> : t('Not written yet', '尚未编写')} /> })}</div>
    <div className="card rows mt-6"><Row href="#/storyline" title={t('The story so far', '故事线')} sub={t('Episodes, cast and places', '剧集、人物、地点')} /><Row href="#/business" title={t('Business Chinese', '商务中文')} sub={t('Optional course beyond the HSK list', '超纲选修课')} /></div></Page>
}
export function UnitPage({ id }: { id: string }) {
  const { v: u, err } = useLoad(() => getUnit(id), [id]), done = useDone()
  if (err) return <Fail err={err} />; if (!u) return <Loading />
  const ws = C.byUnit.get(id) ?? [], st = stepsOf(u)
  return <Page en={u.en} zh={u.zh} up="#/learn"><p className="small muted -mt-3 mb-4">{t(...LEVEL(u.level))} · {id}</p>
    <p className="text-lg">{u.scene}</p><ul className="mt-3 list-disc pl-5">{u.goals.map(g => <li key={g}>{g}</li>)}</ul>
    <H en="Lessons" zh="课程" /><div className="card rows">{st.map(([s, en, zh], i) => { const b = done.get(`${id}:${s}`); return <Row key={s} href={`#/unit/${id}/${s}`} lead={<span className={'grid h-8 w-8 flex-none place-items-center rounded-full border-2 ' + ((b ?? 0) >= PASS ? 'border-jade bg-jade text-bg' : 'border-line')}>{(b ?? 0) >= PASS ? <Icon n="check" s={16} /> : i + 1}</span>} title={t(en, zh)} sub={[b !== undefined && t(`Best ${Math.round(b * 100)}%`, `最高 ${Math.round(b * 100)}%`), s === 'd' && t('Reading, speaking, writing and the unit test', '阅读、口语、写作与单元测试')].filter(Boolean).join(' · ')} /> })}</div>
    {!!u.grammar.length && <><H en="Grammar here" zh="本单元语法" /><div className="card rows">{u.grammar.map(g => C.gById.get(g)).filter(Boolean).map(g => <Row key={g!.id} href={`#/grammar/${g!.id}`} title={g!.title} />)}</div></>}
    {!!ws.length && <><H en={`${ws.length} words`} zh={`${ws.length} 个生词`} right={<a className="small text-jade" href={`#/cards/unit-${id}`}>{t('Flashcards', '卡片')}</a>} /><WordRows ws={ws} /></>}
    {u.culture.map(c => <section key={c.title} className="mt-8"><h2 className="mb-1 text-xl">{c.title}</h2><p>{c.text}</p></section>)}</Page>
}
export const WordRows = ({ ws }: { ws: Word[] }) => <div className="card rows">{ws.map(w => <div className="row !py-1.5" key={w.id}><Speak text={w.w} small /><span className="w-24 flex-none"><Zh tk={[[w.w, w.py]]} cls="sm" aid="chars" /></span><span className="min-w-0 flex-1 small"><span className="text-jade">{w.py}</span> {w.en}</span></div>)}</div>
/* ------------ lesson flow: teach → practice → result ------------ */
export function StepPage({ id, step }: { id: string; step: string }) {
  const { v: u, err } = useLoad(async () => { const u = await getUnit(id); setKv('last', { href: `#/unit/${id}/${step}`, title: u.en }); return u }, [id, step])
  if (err) return <Fail err={err} />; if (!u) return <Loading />
  return <Flow key={id + step} u={u} step={step} />
}
type Stage = { k: 'mini' | 'words' | 'grammar' | 'story' | 'natural' | 'reading' | 'rq' | 'produce' | 'teach' | 'drills' | 'run' }
function Flow({ u, step }: { u: Unit; step: string }) {
  const ws = useMemo(() => stepWords(C.byUnit.get(u.id) ?? [], step), []), g = C.gById.get(u.grammar[step === 'a' ? 0 : Math.min(1, u.grammar.length - 1)])
  const mini = u.mini?.[step], M: Stage[] = mini ? [{ k: 'mini' }] : []
  const stages: Stage[] = u.level === 0 ? step === 'a' ? [{ k: 'teach' }, { k: 'drills' }, { k: 'run' }] : step === 'b' ? [{ k: 'drills' }, { k: 'run' }] : [{ k: 'story' }, { k: 'produce' }, { k: 'run' }]
    : step === 'a' ? [{ k: 'words' }, ...(g ? [{ k: 'grammar' as const }] : []), ...M, { k: 'run' }] : step === 'b' ? [{ k: 'story' }, { k: 'run' }] : step === 'c' ? [{ k: 'words' }, ...(g ? [{ k: 'grammar' as const }] : []), ...M, { k: 'natural' }, { k: 'run' }] : [{ k: 'reading' }, { k: 'rq' }, { k: 'produce' }, { k: 'run' }]
  const [i, si] = useState(0), [res, sr] = useState<Result[] | null>(null), [round, srd] = useState(0), st = stages[i]
  const items = useMemo<Ex[]>(() => u.level === 0 ? foundationEx(u, step) : stepDrill(u, step), [round]), rq = useMemo(() => readCheck(u), []), next = () => { scrollTo(0, 0); si(i + 1) }
  const finish = async (r: Result[]) => { sr(r); const s = r.filter(x => x.ok).length / (r.length || 1); await markProgress(`${u.id}:${step}`, s); await finishBlock('lesson'); if (step === 'b') await finishBlock('listen'); if (step === 'd') await finishBlock('read') }
  if (res) return <Summary res={res} pass={PASS} again={() => { sr(null); srd(round + 1) }}><NextBtn u={u} step={step} /></Summary>
  if (st.k === 'run') return <Runner key={'run' + round} items={items} onDone={finish} opts={{ unit: u.id, requeue: step !== 'd' }} />
  if (st.k === 'rq') return <Runner key="rq" items={rq} onDone={next} opts={{ unit: u.id, requeue: false }} />
  const st0 = stepsOf(u).find(s => s[0] === step)!, go = <button className="btn go mt-7 w-full" onClick={next}>{stages[i + 1].k === 'run' ? step === 'd' ? t('Take the unit test', '单元测试') : t('Practice', '开始练习') : t('Continue', '继续')}</button>
  return <Page en={st0[1]} zh={st0[2]} up={`#/unit/${u.id}`}>
    {st.k === 'words' && <Intro ws={ws} done={next} />}
    {st.k === 'grammar' && g && <><h2 className="mb-3 text-2xl">{g.title}</h2><GrammarBody g={g} brief />{go}</>}
    {st.k === 'story' && <><p className="mb-4">{u.scene}</p><Player lines={u.story} first />{go}</>}
    {st.k === 'mini' && mini && <><h2 className="mb-1 text-xl">{t('Hear it in use', '听一听')}</h2><p className="mb-4">{mini.scene}</p><Player lines={mini.lines} first />{go}</>}
    {st.k === 'natural' && <><h2 className="text-xl">{t('What the textbook says, what people say', '课本说法与地道说法')}</h2><Naturals n={u.natural} />{go}</>}
    {st.k === 'reading' && u.reading && <><h2 className="text-2xl" lang="zh">{u.reading.zh}</h2><p className="muted mb-3">{u.reading.en} · {u.reading.type}</p><Player lines={u.reading.lines} prose />{go}</>}
    {st.k === 'produce' && <><Produce title={['Say it', '说一说']} ls={u.speak} speak />{!!u.write.length && <Produce title={['Write it', '写一写']} ls={u.write} />}{go}</>}
    {st.k === 'teach' && <>{u.teach.map((p, i) => <section key={i} className="mb-5">{p.h && <h2 className="mb-1 text-xl">{p.h}</h2>}<p>{p.x}</p></section>)}{go}</>}
    {st.k === 'drills' && <><Drills d={u.drills} />{go}</>}
  </Page>
}
function NextBtn({ u, step }: { u: Unit; step: string }) { const st = stepsOf(u), i = st.findIndex(s => s[0] === step), n = st[i + 1], nu = C.plan.filter(x => x.ready)[C.plan.filter(x => x.ready).findIndex(x => x.id === u.id) + 1]; return n ? <button className="btn go" onClick={() => nav(`#/unit/${u.id}/${n[0]}`)}>{t(`Next: ${n[1]}`, `下一步：${n[2]}`)}</button> : nu ? <button className="btn go" onClick={() => nav(`#/unit/${nu.id}`)}>{t(`Next unit: ${nu.en}`, `下一单元：${nu.zh}`)}</button> : null }
export const Naturals = ({ n }: { n: Unit['natural'] }) => <div className="mt-3 grid gap-3">{n.map(x => <div key={x.book} className="card p-4"><p className="small muted">{t('Textbook', '课本')}</p><div className="flex items-start"><p className="flex-1"><Zh tk={x.bt} cls="sm" /></p><Speak text={x.book} small /></div><p className="small mt-1 font-semibold text-jade">{t('Everyday', '口语')}</p><div className="flex items-start"><p className="flex-1"><Zh tk={x.nt} /></p><Speak text={x.natural} small /></div><p className="small mt-1">{x.en}</p><p className="small muted mt-1">{x.note}</p></div>)}</div>
const Produce = ({ title, ls, speak }: { title: [string, string]; ls: Unit['speak']; speak?: boolean }) => <section className="mb-7"><h2 className="mb-2 text-xl">{t(...title)}</h2>{ls.map((l, i) => <Task key={i} l={l} speak={speak} />)}</section>
export function Task({ l, speak }: { l: Unit['speak'][0]; speak?: boolean }) { const [open, so] = useState(false), [x, sx] = useState(''); return <div className="mb-4"><p className="mb-3">{l.en}</p>{speak ? <Recorder /> : <textarea className="field" rows={4} lang="zh-CN" value={x} onChange={e => sx(e.target.value)} aria-label={t('Your text', '你的作文')} />}{open ? <div className="card mt-3 p-3"><LineView l={{ zh: l.zh, en: '', t: l.t }} /></div> : <button className="btn sm mt-3" onClick={() => so(true)}>{t('Compare with a model', '对比参考')}</button>}</div> }
/** meet each word: see it, hear it, use it, then say whether it was already yours */
export function Intro({ ws, done }: { ws: Word[]; done: () => void }) {
  const [i, si] = useState(0), w = ws[i], busy = useRef(-1)
  if (!w) return <button className="btn go" onClick={done}>{t('Continue', '继续')}</button>
  const go = async (known: boolean) => { if (busy.current === i) return; busy.current = i; if (known) { await review(w.id, 'rec', 4); await review(w.id, 'lis', 3) } if (i + 1 < ws.length) { si(i + 1); scrollTo(0, 0); play(ws[i + 1].w) } else done() }
  return <><div className="mb-4 flex items-center gap-3"><div className="flex-1"><Bar v={i / ws.length} /></div><span className="small muted">{i + 1}/{ws.length}</span></div><WordCard key={w.id} w={w} /><div className="sticky bottom-[calc(var(--nav)+env(safe-area-inset-bottom))] mt-5 flex gap-2 bg-bg py-3 lg:bottom-0"><button className="btn flex-1" onClick={() => go(true)}>{t('Knew it already', '早就会')}</button><button className="btn go flex-1" onClick={() => go(false)}>{t('New or forgotten', '生词 / 忘了')}</button></div></>
}
export const Drills = ({ d }: { d: Unit['drills'] }) => { const sets = [...new Set(d.map(x => x.set))]; return <>{sets.map(s => <section key={s} className="mb-6"><h2 className="mb-2 text-lg">{s}</h2><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{d.filter(x => x.set === s).map((x, i) => <button key={i} className="card flex items-center gap-3 p-3 text-left" onClick={() => play(x.zh)}><span className="text-jade"><Icon n="play" s={16} /></span><span><span className="zh sm" lang="zh">{x.zh}</span> <span className="text-jade">{x.py}</span><span className="small muted block">{x.en}</span></span></button>)}</div></section>)}</> }
function foundationEx(u: Unit, step: string): Ex[] {
  const pick = <T,>(a: T[], n: number) => [...a].sort(() => Math.random() - .5).slice(0, n), out: Ex[] = []
  if (step !== 'c') for (const d of pick(u.drills.filter(d => d.zh.length <= 4), 14)) { const same = u.drills.filter(x => x.set === d.set && x.zh !== d.zh && x.py !== d.py); if (same.length < 1) continue; const o = pick(same, 3), all = pick([d, ...o], 4); out.push({ key: `${u.id}/${d.zh}`, skill: 'lis', type: 'choice', label: ['Which one do you hear?', '听音选择'], say: d.zh, cat: 'tone', why: `${d.zh} ${d.py}: ${d.en}`, options: all.map(x => ({ text: x.py, sub: `${x.zh} ${x.en}` })), answer: all.indexOf(d) }) }
  if (step !== 'a') u.check.forEach((q, i) => out.push({ key: `${u.id}/q${i}`, skill: 'rea', type: 'choice', label: ['Check', '检查'], zh: q.zh, t: q.t, en: q.en, why: q.why, cat: 'reading', options: q.options.map(o => ({ text: o.zh, sub: o.en, t: o.t })), answer: q.answer }))
  return out
}
