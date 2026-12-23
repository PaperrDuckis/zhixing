import { useEffect, useState, type ReactNode } from 'react'
import * as OpenCC from 'opencc-js/cn2t'
import type { Aid } from '../lib/db'
import { db } from '../lib/db'
import type { Line, Tok, Word } from '../lib/types'
import { C, getDict } from '../lib/content'
import { helping, pledged, t, useLive, useSettings } from '../lib/store'
import { play } from '../lib/audio'
import { cardId, isFamiliar, review, SKILL_NAME, SKILLS, strength } from '../lib/srs'
import { HAN } from '../lib/util'
import { Icon, IconBtn, Sheet } from './ui'
let conv: ((s: string) => string) | null = null
const trad = (s: string) => (conv ??= (OpenCC as any).Converter({ from: 'cn', to: 'tw' }))(s)
let known = new Set<string>()
/** words you probably remember; drives "pinyin for unfamiliar words only" */
export async function refreshKnown() { known = new Set((await db.cards.where('id').above('').toArray()).filter(c => c.skill === 'rec' && isFamiliar(c)).map(c => C.byId.get(c.word)?.w ?? '')) }
export const isKnownWord = (w: string) => known.has(w)
const openers = new Set<(w: string) => void>()
export const lookUp = (w: string) => openers.forEach(f => f(w))
/** keep closing punctuation on the same line as the word before it */
const CLOSE = /^[，。？！、；：”’）》…]/
function glue(els: ReactNode[], toks: Tok[]) { const out: ReactNode[] = []; for (let i = 0; i < els.length; i++) { let j = i + 1; while (j < els.length && CLOSE.test(toks[j][0])) j++; if (j > i + 1 && toks[i][1]) { out.push(<span key={i} className="whitespace-nowrap">{els.slice(i, j)}</span>); i = j - 1 } else out.push(els[i]) } return out }
export function Zh({ x, tk, cls = '', aid, locked, hl, gap, children }: { x?: string; tk?: Tok[]; cls?: string; aid?: Aid; locked?: boolean; hl?: string; gap?: ReactNode; children?: ReactNode }) {
  const s = useSettings(), a = pledged() && !helping() ? 'chars' : aid ?? s.aid, toks = tk ?? [[x ?? '']] as Tok[], f = (w: string) => s.trad ? trad(w) : w
  const showPy = (w: string) => a === 'pinyin' || a === 'both' || a === 'smart' && !known.has(w)
  const any = toks.some(k => k[1] && showPy(k[0]))
  const first = toks.findIndex(k => k[1])
  // one Tab stop per line; arrow keys move between its words, Enter looks one up
  const keys = (e: any) => { const at = e.target as HTMLElement; if (!at.classList?.contains('tok')) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); at.click() } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const all = [...e.currentTarget.querySelectorAll('.tok')] as HTMLElement[], to = all[all.indexOf(at) + (e.key === 'ArrowRight' ? 1 : -1)]; if (to) { e.preventDefault(); to.focus() } } }
  return <span onKeyDown={locked ? undefined : keys} lang={s.trad ? 'zh-Hant' : 'zh-Hans'} className={`zh ${cls} ${s.serif ? 'serif' : ''} ${any ? 'py' : ''}`}>{glue(toks.map(([w, p], i) => {
    if (gap !== undefined && w === hl) return <span key={i} className="gap">{gap}</span>
    if (!p) return <span key={i}>{f(w)}</span>
    const inner = showPy(w) ? <ruby>{f(w)}<rt>{p}</rt></ruby> : f(w), c = (w === hl ? ' hl' : '') + (!known.has(w) && a !== 'chars' && !locked ? ' new' : '')
    return locked ? <span key={i} className={c}>{inner}</span> : <span key={i} role="button" tabIndex={i === first ? 0 : -1} className={'tok' + c} onClick={e => { e.stopPropagation(); lookUp(w) }}>{inner}</span>
  }), toks)}{children}</span>
}
export const Speak = ({ text, who, small, slow }: { text: string; who?: string; small?: boolean; slow?: boolean }) => { const [none, sn] = useState(false); return <><IconBtn n={slow ? 'slow' : 'play'} s={small ? 18 : 22} label={slow ? t('Play slowly', '慢速播放') : t('Play', '播放')} onClick={async e => { e.stopPropagation(); sn(await play(text, { who, rate: slow ? .7 : undefined }) === 'none') }} />{none && <span className="small muted">{t('No audio on this device yet', '暂无音频')}</span>}</> }
/** a Chinese line with audio and optional English */
export function LineView({ l, on, showEn, aid, locked, hl }: { l: Line; on?: boolean; showEn?: boolean; aid?: Aid; locked?: boolean; hl?: string }) {
  const s = useSettings(), [open, so] = useState(false), en = !(pledged() && !helping()) && (showEn || open || (aid ?? s.aid) === 'english' || (aid ?? s.aid) === 'both')
  return <div className={'flex items-start gap-1 rounded-xl py-1.5 ' + (on ? 'bg-sage' : '')}><Speak text={l.zh} who={l.who} small /><div className="min-w-0 flex-1 pt-1.5">{l.who && l.who !== '旁白' && <span className="small mr-2 font-semibold text-jade">{l.who}</span>}<Zh tk={l.t} aid={aid} locked={locked} hl={hl} />{en && <p className="small muted">{l.en}</p>}</div>{!locked && !en && <IconBtn n="eye" s={17} label={t('Show English', '显示英文')} onClick={() => so(true)} />}</div>
}
export function WordCard({ w }: { w: Word }) {
  const s = useSettings(), cards = useLive(() => db.cards.where('word').equals(w.id).toArray(), [w.id], [] as any[]), saved = useLive(() => db.decks.get('personal:' + w.id), [w.id], undefined as any), note = useLive(() => db.notes.get(w.id), [w.id], undefined as any), [n, sn] = useState<string | null>(null)
  const save = () => db.decks.put({ id: 'personal:' + w.id, deck: 'personal', word: w.id, removed: !!saved && !saved.removed, updated: Date.now() })
  return <article>
    <div className="flex items-start gap-2"><div className="flex-1"><p className="hero-zh" lang="zh">{s.trad ? w.tr : w.w}</p><p className="text-lg text-jade">{w.py}</p></div><Speak text={w.w} /><IconBtn n="star" on={!!saved && !saved.removed} label={t('Save to my words', '收藏')} onClick={save} /></div>
    <p className="mt-1 text-lg">{w.en}</p>
    <p className="small muted mt-1">{[w.pos, w.l ? `HSK ${w.l} (3.0)` : t('Foundations', '基础'), w.old ? t(`old HSK ${w.old}`, `旧 HSK ${w.old}`) : '', w.tr !== w.w ? `${t('traditional', '繁体')} ${w.tr}` : '', w.mw.length ? `${t('measure word', '量词')} ${w.mw.join('、')}` : ''].filter(Boolean).join(' · ')}</p>
    {!!w.col.length && <p className="mt-3 flex flex-wrap gap-1.5">{w.col.map(c => <button className="chip" key={c} onClick={() => play(c)} lang="zh">{c}</button>)}</p>}
    <div className="mt-3">{[{ zh: w.zh, en: w.ex, t: w.tk }, ...w.more].map((x, i) => <LineView key={i} l={x} showEn hl={w.w} />)}</div>
    {w.dict.length > 1 && <details className="small muted mt-2"><summary className="cursor-pointer py-1">{t('More dictionary senses', '更多释义')}</summary><ul className="list-disc pl-5">{w.dict.map(d => <li key={d}>{d}</li>)}</ul></details>}
    <div className="mt-4 grid grid-cols-4 gap-2 text-center">{SKILLS.map(k => { const c = cards.find(c => c.skill === k); return <div key={k}><p className="text-lg font-semibold">{c?.last ? Math.round(strength(c) * 100) + '%' : '–'}</p><p className="small muted">{t(...SKILL_NAME[k])}</p></div> })}</div>
    <p className="small muted mt-1 text-center">{t('Chance you’d get it right now, estimated from your reviews', '根据复习记录估计的当前正确率')}</p>
    <div className="mt-4 flex flex-wrap gap-2"><button className="btn sm" onClick={async () => { for (const k of ['rec', 'lis'] as const) if (!cards.find(c => c.id === cardId(w.id, k))) await review(w.id, k, 4); await refreshKnown() }}>{t('I know this', '我认识')}</button><a className="btn sm" href={`#/write/${encodeURIComponent(w.w)}`}>{t('Write it', '手写')}</a><a className="btn sm" href={`#/say/${encodeURIComponent(w.w)}`}>{t('Practice saying it', '练发音')}</a></div>
    <label className="small muted mt-4 block">{t('My note', '我的笔记')}<textarea className="field mt-1 text-ink" rows={2} value={n ?? note?.text ?? ''} onChange={e => sn(e.target.value)} onBlur={() => n !== null && db.notes.put({ id: w.id, text: n, updated: Date.now() })} /></label>
  </article>
}
export function WordSheet() {
  const [q, sq] = useState<string | null>(null), [d, sd] = useState<any>(null)
  useEffect(() => { openers.add(sq); const h = () => sq(null); addEventListener('hashchange', h); return () => { openers.delete(sq); removeEventListener('hashchange', h) } }, [])
  useEffect(() => { sd(null); if (q && !C.byText.has(q)) getDict().then(m => sd(m.get(q) ?? 0), () => sd(0)) }, [q])
  if (!q) return null
  const ws = C.byText.get(q)
  return <Sheet close={() => sq(null)} label={q}><div className="-mt-1 flex justify-end"><IconBtn n="x" label={t('Close', '关闭')} onClick={() => sq(null)} /></div>
    {ws ? ws.map((w, i) => <div key={w.id} className={i ? 'mt-6 border-t border-line pt-5' : '-mt-8'}><WordCard w={w} /></div>)
      : d ? <><div className="-mt-8 flex items-start"><p className="hero-zh flex-1" lang="zh">{q}</p><Speak text={q} /></div>{d[1].map((f: string[], i: number) => <div key={i} className="mt-2"><p className="text-jade">{f[0]} {f[2] && <span className="muted">{f[2]}</span>}</p><p>{f[1]}</p></div>)}<p className="small muted mt-4">{d[2] ? `HSK ${d[2] > 6 ? '7–9' : d[2]} (3.0)` : t('Outside the HSK list', '不在 HSK 词表内')} · CC-CEDICT</p></>
        : d === 0 ? <><p className="hero-zh -mt-8">{q}</p><p className="muted mt-2">{t('No entry for this as one word. Look up its characters:', '没有词条，查单字：')}</p><p className="mt-2 flex gap-2">{[...q].filter(c => HAN.test(c)).map((c, i) => <button key={i} className="btn sm text-xl" onClick={() => sq(c)}>{c}</button>)}</p></> : <p className="muted p-6 text-center">…</p>}
  </Sheet>
}
export { Icon }
