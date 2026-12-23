import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Ex, Skill } from '../lib/types'
import { db, type MistakeRow } from '../lib/db'
import { grade, givenText, type Verdict } from '../lib/grade'
import { play, stop, canRecognize, recognize, canRecord, record } from '../lib/audio'
import { regrade, review, SKILLS, type Reviewed } from '../lib/srs'
import { hash, shuffle, today, uid } from '../lib/util'
import { set, t, useSettings } from '../lib/store'
import { Bar, Icon, IconBtn, nav } from './ui'
import { LineView, Speak, Zh, lookUp, refreshKnown } from './Zh'
import { Hand } from './Hand'
export interface Result { ex: Ex; ok: boolean; given: string; ms: number }
export interface RunOpts { exam?: boolean; unit?: string; log?: boolean; srs?: boolean; requeue?: boolean }
export async function record_(ex: Ex, v: Verdict, given: string, ms: number, o: RunOpts, hinted: boolean) {
  const now = Date.now(), aid = uid(); let rev: Reviewed | undefined, was: MistakeRow | undefined
  await db.attempts.put({ id: aid, at: now, day: today(), type: ex.type, skill: ex.skill, ok: v.ok, word: ex.word, gram: ex.gram, unit: o.unit, ms, updated: now })
  if (o.srs !== false && ex.word && (SKILLS as string[]).includes(ex.skill)) rev = await review(ex.word, ex.skill as Skill, !v.ok ? 1 : hinted ? 2 : ms < 3500 && ex.type !== 'choice' ? 4 : 3, ms)
  if (ex.type === 'match' || ex.type === 'open') return { aid, rev, was }
  const id = hash(ex.key), m = was = await db.mistakes.get(id)
  if (!v.ok) await db.mistakes.put({ id, ex, given, cat: v.cat ?? ex.cat, count: (m?.count ?? 0) + 1, okDays: [], first: m?.first ?? now, last: now, resolved: false, updated: now } as MistakeRow)
  else if (m && !m.resolved) { const okDays = [...new Set([...m.okDays, today()])]; await db.mistakes.put({ ...m, okDays, last: now, resolved: okDays.length >= 3, updated: now }) } // three different days, not three tries in a row
  return { aid, rev, was }
}
/** "Mine was right too": the attempt, the card and the mistake all go back to what a right answer would have left. */
export async function overrule(ex: Ex, x: Awaited<ReturnType<typeof record_>>) {
  const now = Date.now(), a = await db.attempts.get(x.aid); if (a) await db.attempts.put({ ...a, ok: true, updated: now })
  if (x.rev) await regrade(x.rev)
  const m = await db.mistakes.get(hash(ex.key)); if (m) await db.mistakes.put({ ...(x.was ?? { ...m, count: 0, resolved: true }), updated: now }) // kept as a cleared row, so a deleted one can't come back from another device
}
export function Runner({ items, onDone, opts = {}, title }: { items: Ex[]; onDone: (r: Result[]) => void; opts?: RunOpts; title?: string }) {
  const [q, sq] = useState(items), [i, si] = useState(0), res = useRef<Result[]>([]), first = useRef(new Set<string>())
  useEffect(() => { document.body.classList.add('focus-mode'); return () => { document.body.classList.remove('focus-mode'); stop(); refreshKnown() } }, [])
  const ex = q[i]
  if (!ex) return null
  const done = (ok: boolean, given: string, ms: number, v: Verdict) => {
    if (!first.current.has(ex.key)) { first.current.add(ex.key); res.current.push({ ex, ok, given, ms }) } // score counts the first try only
    if (opts.log !== false) logged.current = record_(ex, v, given, ms, opts, !!(v as any).hinted)
    if (!ok && opts.requeue !== false && ex.type !== 'open' && q.filter(x => x.key === ex.key).length < 3) sq([...q, ex])
  }
  const logged = useRef<Promise<Awaited<ReturnType<typeof record_>> | undefined>>(Promise.resolve(undefined))
  const override = async () => {
    const r = [...res.current].reverse().find(r => r.ex.key === ex.key); if (r && q.slice(0, i).every(x => x.key !== ex.key)) r.ok = true
    sq(q => { const at = q.map(x => x.key).lastIndexOf(ex.key); return at > i ? q.filter((_, k) => k !== at) : q })
    const x = await logged.current; if (x) await overrule(ex, x)
  }
  const next = () => { stop(); if (i + 1 >= q.length) onDone(res.current); else si(i + 1) }
  return <main id="main" tabIndex={-1} className="page flex min-h-dvh flex-col" style={{ paddingBottom: '1rem' }}>
    <div className="mb-4 flex items-center gap-3"><IconBtn n="x" label={t('Leave', '退出')} onClick={() => { if (!res.current.length || confirm(t('Leave this session? Answers so far are saved.', '退出练习？已答的会保存。'))) history.length > 1 ? history.back() : nav('#/') }} /><div className="flex-1"><Bar v={i / q.length} label={title ?? 'progress'} /></div><span className="small muted tabular-nums">{i + 1}/{q.length}</span></div>
    <Item key={ex.key + i} ex={ex} done={done} next={next} override={override} />
  </main>
}
export function Prompt({ ex, showEn, fill, locked, exam, onNone }: { exam?: boolean; onNone?: () => void; ex: Ex; showEn?: boolean; fill?: string; locked?: boolean }) {
  const [heard, sh] = useState(0), [note, sn] = useState(''), turn = useRef(0)
  const listen = ex.skill === 'lis' && (ex.say || ex.audio)
  const run = async (rate: number | undefined = exam ? 1 : undefined) => {
    const me = ++turn.current; sh(h => h + 1); sn(''); let r = 'clip'
    for (const l of ex.audio ?? [{ zh: ex.say!, who: ex.who }]) { r = await play(l.zh, { who: l.who, rate }); if (turn.current !== me) return; if (r !== 'clip' && r !== 'device') break; await new Promise(r => setTimeout(r, 250)); if (turn.current !== me) return }
    if (r === 'none') { sn(t('This clip isn’t on this device and there is no Mandarin voice to read it.', '没有音频，设备也没有中文语音。')); onNone?.() } else if (r === 'blocked') sh(0)
  }
  useEffect(() => { if (listen) run(); return () => { turn.current++; stop() } }, [])
  return <>
    {ex.ask && <p className="my-2 font-serif text-xl leading-snug">{ex.ask}</p>}
    {ex.passage && <div className="card mb-4 max-h-[42dvh] overflow-y-auto px-4 py-3">{ex.passage.map((l, i) => <span key={i}><Zh tk={l.t} aid="chars" locked /> </span>)}</div>}
    {listen && <div className="my-3 flex items-center gap-3"><button className="btn go" onClick={() => run()}><Icon n="play" />{t(heard > 1 ? 'Play again' : 'Play', '播放')}</button>{!exam && <button className="btn" onClick={() => run(.7)}>{t('Slower', '慢一点')}</button>}</div>}{note && <p className="small rounded-lg bg-goldbg px-3 py-2" role="status">{note}</p>}
    {ex.type === 'type' && ex.bad && <p className="my-2 rounded-xl bg-redbg px-4 py-3"><Zh x={ex.bad} locked aid="chars" /></p>}
    {ex.zh && <div className="my-2">{ex.t ? <Zh tk={ex.t} cls="big" aid="chars" locked={locked} hl={ex.blank} gap={ex.blank ? fill ?? '　' : undefined} /> : <Zh x={ex.zh} cls="big" />}</div>}
    {ex.en && (!ex.zh || showEn || ex.type === 'tone' || !!ex.blank) && <p className={ex.zh ? 'muted' : 'my-2 text-2xl leading-snug font-serif'}>{ex.en}</p>}
  </>
}
function Item({ ex, done, next, override: fix }: { override: () => void; ex: Ex; done: (ok: boolean, given: string, ms: number, v: Verdict) => void; next: () => void }) {
  const t0 = useRef(performance.now()), [a, sa] = useState<any>(ex.type === 'order' ? [] : ex.type === 'tone' ? [] : ''), [v, sv] = useState<Verdict | null>(null), [hint, shint] = useState(false), nextRef = useRef<HTMLButtonElement>(null), [stuck, sk] = useState(false), none = useCallback(() => sk(true), [])
  const submit = (ans: any, force?: Verdict) => { if (v) return; const r: any = { ...(force ?? grade(ex, ans)), hinted: hint }; sv(r); sa(ans); done(r.ok, givenText(ex, ans), Math.round(performance.now() - t0.current), r); if (ex.say && ex.skill !== 'lis') play(ex.say, { who: ex.who }) }
  useEffect(() => { if (v) nextRef.current?.focus({ preventScroll: true }) }, [v])
  const override = () => { sv({ ...v!, ok: true }); fix() }
  const ready = ex.type === 'type' || ex.type === 'pinyin' ? a.trim() : ex.type === 'order' ? a.length === ex.parts.length : ex.type === 'tone' ? a.filter(Boolean).length === ex.syllables.length : true
  return <>
    <div className="flex-1">
      <p className="small mb-1 font-semibold text-jade">{t(...ex.label)}</p>
      <Prompt ex={ex} onNone={none} showEn={!!v} locked={!v} fill={v ? ex.blank : ex.type === 'choice' && a !== '' ? ex.options[a]?.text : undefined} />
      <div className="mt-4">
        {ex.type === 'choice' && <div className="grid gap-2.5">{ex.options.map((o, i) => <button key={i} disabled={!!v} style={{ opacity: 1 }} className={'opt ' + (v ? i === ex.answer ? 'right' : i === a ? 'wrong' : '' : '')} onClick={() => submit(i)}>{/[\u4e00-\u9fff]/.test(o.text) ? (o.t ? <Zh tk={o.t} cls="sm" aid="chars" locked /> : <Zh x={o.text} cls="sm" />) : o.text}{v && o.sub && <span className="small muted block">{o.sub}</span>}</button>)}<button className="btn quiet justify-self-start" hidden={!!v} onClick={() => submit(-1)}>{t("I don't know", '不知道')}</button></div>}
        {(ex.type === 'type' || ex.type === 'pinyin') && <form onSubmit={e => { e.preventDefault(); if (v) next(); else if (ready) submit(a) }}><input autoFocus className="field text-xl" lang={ex.type === 'type' ? 'zh-CN' : 'en'} autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} value={a} readOnly={!!v} onChange={e => sa(e.target.value)} placeholder={ex.type === 'pinyin' ? 'ni3 hao3' : t('Type in Chinese', '用中文输入')} aria-label={t('Your answer', '你的答案')} /><p className="small muted mt-2">{ex.type === 'pinyin' ? t('Tone numbers or marks both work. v = ü.', '可用数字标声调，v 代表 ü。') : ''}{hint && ex.hint && <span className="text-gold">{ex.hint}</span>}</p></form>}
        {ex.type === 'order' && <Order ex={ex} a={a} sa={sa} locked={!!v} />}
        {ex.type === 'tone' && <div className="flex flex-wrap gap-5">{ex.syllables.map((s, i) => <div key={i} className="text-center"><p className="mb-1 text-xl">{s}</p><div className="flex gap-1">{[1, 2, 3, 4, 5].map(n => <button key={n} disabled={!!v} style={{ opacity: 1 }} aria-label={t(n === 5 ? 'neutral tone' : `tone ${n}`, n === 5 ? '轻声' : `第${n}声`)} className={'opt grid !w-11 place-items-center !p-0 ' + (v ? ex.tones[i] === n ? 'right' : a[i] === n ? 'wrong' : '' : a[i] === n ? 'sel' : '')} onClick={() => { const b = [...a]; b[i] = n; sa(b) }}><ToneMark n={n} /></button>)}</div></div>)}</div>}
        {ex.type === 'match' && <Match ex={ex} onEnd={ok => submit('', { ok })} />}
        {ex.type === 'write' && <Write ex={ex} onNone={none} onEnd={ok => submit('', { ok })} />}
        {ex.type === 'open' && <Open ex={ex} onEnd={(ok, text) => submit(text, { ok })} />}
      </div>
      {v && <Feedback ex={ex} v={v} given={a} />}
    </div>
    <div className="sticky bottom-0 flex gap-2 bg-bg pt-3 pb-3">
      {!v && stuck && <button className="btn" onClick={next}>{t('Skip, not counted', '跳过，不计分')}</button>}
      {!v && ex.hint && (ex.type === 'type') && !hint && <button className="btn" onClick={() => shint(true)}>{t('Hint', '提示')}</button>}
      {!v && ['type', 'pinyin', 'order', 'tone'].includes(ex.type) && <><button className="btn" onClick={() => submit(ex.type === 'type' || ex.type === 'pinyin' ? '' : [], { ok: false, best: ex.type === 'tone' ? undefined : (ex as any).accept[0] })}>{t("Don't know", '不会')}</button><button className="btn go flex-1" disabled={!ready} onClick={() => submit(a)}>{t('Check', '检查')}</button></>}
      {v && !v.ok && (ex.type === 'type' || ex.type === 'order') && a.length > 0 && !v.note && <button className="btn" onClick={override}>{t('Mine was right too', '我的也对')}</button>}
      {v && <button ref={nextRef} className="btn go flex-1" onClick={next}>{t('Continue', '继续')}</button>}
    </div>
  </>
}
export const ToneMark = ({ n }: { n: number }) => <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d={['', 'M4 6h14', 'M4 15L18 5', 'M4 8q6 12 7 7t7-9', 'M4 5l14 12', 'M11 11h.01'][n]} strokeWidth={n === 5 ? 5 : 2.2} /></svg>
function Order({ ex, a, sa, locked }: { ex: Extract<Ex, { type: 'order' }>; a: string[]; sa: (v: any) => void; locked: boolean }) {
  const bank = useMemo(() => { let s = shuffle(ex.parts.map((p, i) => ({ p, i }))); if (s.length > 1 && s.every((x, k) => x.i === k)) s = [...s.slice(1), s[0]]; return s }, []), [used, su] = useState<number[]>([]), long = ex.parts.some(p => p.length > 9)
  const put = (u: number[]) => { su(u); sa(u.map(i => ex.parts[i])) }
  // tap to place; drag a placed tile to reorder
  const drag = useRef<number | null>(null)
  return <><div className={`card flex min-h-[4.6rem] flex-wrap gap-2 p-3 ${long ? 'flex-col' : ''}`} aria-label={t('Your sentence', '你的句子')}>{used.map((i, k) => <button key={i} disabled={locked} style={{ opacity: 1, touchAction: 'none' }} className="tile" onPointerDown={() => { drag.current = k }} onPointerUp={e => { const from = drag.current; drag.current = null; if (from === null) return; const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-k]') as HTMLElement | null, to = el ? +el.dataset.k! : null; if (to !== null && to !== from) { const u = [...used]; u.splice(to, 0, u.splice(from, 1)[0]); put(u) } else if (to === from) put(used.filter(x => x !== i)) }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); put(used.filter(x => x !== i)) } }} data-k={k}>{ex.parts[i]}</button>)}</div>
    <div className={`mt-3 flex flex-wrap gap-2 ${long ? 'flex-col' : ''}`}>{bank.map(({ p, i }) => <button key={i} className="tile" disabled={locked || used.includes(i)} style={{ visibility: used.includes(i) ? 'hidden' : 'visible' }} onClick={() => put([...used, i])}>{p}</button>)}</div></>
}
function Match({ ex, onEnd }: { ex: Extract<Ex, { type: 'match' }>; onEnd: (ok: boolean) => void }) {
  const L = useMemo(() => shuffle(ex.pairs.map((_, i) => i)), []), R = useMemo(() => shuffle(ex.pairs.map((_, i) => i)), []), [l, sl] = useState<number | null>(null), [r, sr] = useState<number | null>(null), [ok, so] = useState<[number, number][]>([]), [bad, sb] = useState<[number, number] | null>(null), miss = useRef(0)
  useEffect(() => { if (l === null || r === null) return; const A = ex.pairs[l], B = ex.pairs[r]; if (A[0] === B[0] || A[1] === B[1]) { const n = [...ok, [l, r] as [number, number]]; so(n); sl(null); sr(null); if (n.length === ex.pairs.length) setTimeout(() => onEnd(miss.current <= 1), 350) } else { miss.current++; sb([l, r]); const k = setTimeout(() => { sb(null); sl(null); sr(null) }, 600); return () => clearTimeout(k) } }, [l, r])
  const c = (i: number, side: 0 | 1) => 'opt text-center ' + (ok.some(x => x[side] === i) ? 'right' : bad?.[side] === i ? 'wrong' : (side ? r : l) === i ? 'sel' : '')
  return <div className="grid grid-cols-[2fr_3fr] gap-2.5"><div className="grid content-start gap-2.5">{L.map(i => <button key={i} disabled={ok.some(x => x[0] === i)} className={c(i, 0)} onClick={() => { sl(i); play(ex.pairs[i][0]) }}><Zh x={ex.pairs[i][0]} cls="sm" /></button>)}</div><div className="grid content-start gap-2.5">{R.map(i => <button key={i} disabled={ok.some(x => x[1] === i)} className={c(i, 1)} onClick={() => sr(i)}>{ex.pairs[i][1]}</button>)}</div></div>
}
function Write({ ex, onEnd, onNone }: { onNone: () => void; ex: Extract<Ex, { type: 'write' }>; onEnd: (ok: boolean) => void }) {
  const cs = [...ex.chars], [k, sk] = useState(0), miss = useRef(0), tot = useRef(0), [fin, sf] = useState(false)
  const size = Math.min(300, innerWidth - 48)
  return <div>{ex.hint && <p className="muted mb-2 text-center">{ex.hint}</p>}{fin ? <p className="hero-zh text-center">{ex.chars}</p> : <><Hand key={k} c={cs[k]} mode="memory" onNone={onNone} size={size} onDone={(m, n) => { miss.current += m; tot.current += n; setTimeout(() => { if (k + 1 < cs.length) sk(k + 1); else { sf(true); onEnd(miss.current <= Math.max(1, tot.current * .2)) } }, 650) }} />{cs.length > 1 && <p className="small muted text-center">{k + 1}/{cs.length}</p>}<button className="btn quiet mx-auto flex" onClick={() => { sf(true); onEnd(false) }}>{t("I don't remember it", '忘了')}</button></>}</div>
}
export function Recorder({ onText, onBlob }: { onText?: (s: string) => void; onBlob?: (b: Blob) => void }) {
  const s = useSettings(), [on, so] = useState(false), [url, su] = useState(''), [err, se] = useState(''), rec = useRef<any>(null), sr = useRef<any>(null)
  const live = useRef(true), wait = useRef(false)
  useEffect(() => { live.current = true; return () => { live.current = false; rec.current?.cancel(); try { sr.current?.stop() } catch { } } }, [])
  const start = async () => { if (wait.current) return; wait.current = true; stop(); se(''); try { const r = await record(); if (!live.current) return r.cancel(); rec.current = r; so(true); if (onText && s.recog && canRecognize()) { try { sr.current = recognize(); sr.current.result.then((s: string) => s && onText(s), () => { }) } catch { } } } catch { se(t('No microphone access. You can still say it aloud and compare. To allow it, check Safari’s site settings.', '无法使用麦克风。可以直接大声说，再对比。')) } finally { wait.current = false } }
  const end = async () => { so(false); try { sr.current?.stop() } catch { } const b = await rec.current?.stop(); rec.current = null; if (b) { su(URL.createObjectURL(b)); onBlob?.(b) } }
  if (!canRecord()) return <p className="small muted">{t('This browser can’t record. Say it aloud, then compare with the audio.', '此浏览器无法录音，请大声说出来再对比。')}</p>
  return <div><div className="flex flex-wrap items-center gap-3"><button className={'btn ' + (on ? '' : 'go')} onClick={on ? end : start}><Icon n={on ? 'stop' : 'mic'} />{on ? t('Stop', '停止') : url ? t('Record again', '重录') : t('Record', '录音')}</button>{url && !on && <audio controls src={url} className="h-10 max-w-60" />}{on && <span className="small text-red" role="status">{t('Recording…', '录音中…')}</span>}</div>{err && <p className="small mt-2 text-red">{err}</p>}{onText && canRecognize() && !s.recog && <p className="small muted mt-2">{t('Want to see what a speech recognizer hears? Your browser may send the recording to its maker for that. ', '想看语音识别的结果？浏览器可能会把录音发送给其开发商。')}<button className="font-semibold text-jade underline" onClick={() => set({ recog: true })}>{t('Turn it on', '开启')}</button></p>}</div>
}
function Open({ ex, onEnd }: { ex: Extract<Ex, { type: 'open' }>; onEnd: (ok: boolean, text: string) => void }) {
  const [text, st] = useState(''), [shown, ss] = useState(false), [heard, sh] = useState(''), n = [...text].filter(c => /[\u4e00-\u9fff]/.test(c)).length
  return <div>
    {ex.mode === 'write' ? <><textarea className="field" rows={5} lang="zh-CN" value={text} onChange={e => st(e.target.value)} placeholder={t('Write in Chinese', '用中文写')} aria-label={t('Your text', '你的作文')} /><p className="small muted mt-1">{t(`${n} characters`, `${n} 字`)}</p></> : <><Recorder onText={sh} />{heard && <p className="small mt-3"><span className="muted">{t('Speech recognition heard: ', '语音识别：')}</span><Zh x={heard} cls="sm" /></p>}</>}
    {!shown ? <button className="btn mt-4" disabled={ex.mode === 'write' && n < 4} onClick={() => ss(true)}>{t('Show a model answer', '看参考答案')}</button> : <div className="card mt-4 p-4"><div className="flex items-start gap-1"><p className="flex-1">{ex.t && ex.zh === ex.model ? <Zh tk={ex.t} /> : <Zh x={ex.model} />}</p><Speak text={ex.model} small /></div><p className="small muted mt-2">{t('One good answer of many. Compare: did you cover the task, would a listener understand you, is there a phrase here worth stealing?', '参考答案之一。对比：任务完成了吗？别人听得懂吗？有值得学的表达吗？')}</p><div className="mt-3 flex gap-2"><button className="btn flex-1" onClick={() => onEnd(false, text)}>{t('Needs work', '还要练')}</button><button className="btn go flex-1" onClick={() => onEnd(true, text)}>{t('I got it across', '表达清楚了')}</button></div></div>}
  </div>
}
export function Feedback({ ex, v, given }: { ex: Ex; v: Verdict; given: any }) {
  const right = ex.type === 'type' || ex.type === 'order' ? v.best ?? ex.accept[0] : ex.type === 'pinyin' ? ex.accept[0] : ex.type === 'choice' ? ex.options[ex.answer].text : ''
  return <section aria-live="polite" className={'mt-5 rounded-xl p-4 ' + (v.ok ? 'bg-sage' : 'bg-redbg')}>
    <p className="font-semibold">{v.ok ? t('Correct', '正确') : v.note === 'tones' ? t('Right letters, wrong tones', '拼写对，声调不对') : v.note === 'pinyin' ? t('Answer in characters here', '请用汉字回答') : ex.type === 'open' ? t('Logged for more practice', '已记录') : t('Not quite', '不太对')}</p>
    {!v.ok && right && <p className="mt-1">{/[\u4e00-\u9fff]/.test(right) ? <button className="text-left" onClick={() => ex.word && lookUp([...right].length < 6 ? right : ex.blank ?? '')}><Zh x={right} /></button> : right}</p>}
    {!v.ok && v.diff && given && <p className="mt-1" aria-label={t('Compared with your answer', '对比')}><span className="small muted mr-2">{t('You', '你')}</span><span className="zh sm">{v.diff.map((d, i) => d.k === 'same' ? <span key={i}>{d.c}</span> : d.k === 'del' ? <s key={i} className="text-red">{d.c}</s> : <span key={i} className="border-b-2 border-jade text-jade">{d.c}</span>)}</span></p>}
    {v.ok && ex.type === 'type' && ex.accept.length > 1 && <p className="small mt-1">{t('Also right: ', '也可以：')}<span lang="zh">{ex.accept.filter(a => a !== v.best).join(' ')}</span></p>}
    {ex.why && <p className="small mt-2">{ex.why}</p>}
  </section>
}
export function Summary({ res, pass, children, again }: { res: Result[]; pass?: number; children?: any; again?: () => void }) {
  const ok = res.filter(r => r.ok).length, wrong = res.filter(r => !r.ok), s = res.length ? ok / res.length : 1
  return <main id="main" tabIndex={-1} className="page"><p className="muted mt-6">{pass === undefined ? t('Session finished', '练习完成') : s >= pass ? t('Passed', '通过') : t(`Not passed yet. You need ${Math.round(pass * 100)}%.`, `还没通过，需要 ${Math.round(pass * 100)}%。`)}</p><h1 className="text-5xl">{Math.round(s * 100)}%</h1><p className="muted mb-5">{t(`${ok} of ${res.length} right first time`, `首次答对 ${ok}/${res.length}`)}</p>
    {!!wrong.length && <><h2 className="mb-2 text-lg">{t('Worth another look', '需要再看')}</h2><div className="card rows">{wrong.slice(0, 20).map((r, i) => <div key={i} className="row"><div className="flex-1"><Zh x={r.ex.type === 'type' || r.ex.type === 'order' ? r.ex.accept[0] : r.ex.say ?? r.ex.zh ?? ''} cls="sm" />{r.ex.en && <p className="small muted">{r.ex.en}</p>}</div>{r.ex.say && <Speak text={r.ex.say} small />}</div>)}</div><p className="small muted mt-2">{t('Saved to your mistake notebook. Each clears after right answers on three different days.', '已存入错题本，在三个不同的日子答对后解决。')}</p></>}
    <div className="mt-6 flex flex-wrap gap-2">{children}{again && <button className="btn" onClick={again}>{t('Again', '再来一次')}</button>}<a className="btn" href="#/">{t('Today', '今日')}</a></div></main>
}
