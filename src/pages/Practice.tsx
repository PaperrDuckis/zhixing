import { useEffect, useMemo, useRef, useState } from 'react'
import { db, type CardRow, type MistakeRow } from '../lib/db'
import { C, getChars, getUnit } from '../lib/content'
import { finishBlock, reviewQueue, skillMap } from '../lib/study'
import { SKILL_NAME, SKILLS, cardId, preview, review, strength } from '../lib/srs'
import { fixEx, grammarEx, inSentence, matchEx, measureEx, sentenceOrder, transEx, wordEx } from '../lib/exercises'
import type { Ex, Skill, Word } from '../lib/types'
import { t, useLive, useLoad, useSettings } from '../lib/store'
import { DAY, HAN, sample, shuffle } from '../lib/util'
import { play } from '../lib/audio'
import { Bar, Empty, Fail, H, IconBtn, Loading, Page, Row, Seg, back } from '../ui/ui'
import { Speak, WordCard, Zh } from '../ui/Zh'
import { Runner, Summary, type Result, type RunOpts } from '../ui/Runner'
import { Hand } from '../ui/Hand'
export function Session({ make, opts, onEnd, pass }: { make: () => Promise<Ex[]>; opts?: RunOpts; onEnd?: (r: Result[]) => void; pass?: number }) {
  const [k, sk] = useState(0), { v, err } = useLoad(make, [k]), [r, sr] = useState<Result[] | null>(null)
  if (err) return <Fail err={err} />; if (!v) return <Loading />
  if (r) return <Summary res={r} pass={pass} again={() => { sr(null); sk(k + 1) }} />
  if (!v.length) return <Page en="Nothing here yet" zh="暂无内容" up><Empty en="Nothing to practice in this set right now. Start a lesson or come back when more is due." zh="现在没有可练的内容。"><a className="btn go" href="#/learn">{t('Go to lessons', '去学习')}</a></Empty></Page>
  return <Runner items={v} opts={opts} onDone={x => { sr(x); onEnd?.(x) }} />
}
/** the words this learner has met, or a sensible start if none */
const met = async (): Promise<Word[]> => { const m = await skillMap(), w = C.words.filter(w => m.has(w.id)); return w.length >= 12 ? w : C.words.filter(w => w.l === 1) }
const DRILLS: Record<string, { en: string; zh: string; make: () => Promise<Ex[]> }> = {
  recall: { en: 'Recall from English', zh: '主动回忆', make: async () => sample(await met(), 15).map(w => wordEx(w, 'rcl')) },
  dictation: { en: 'Dictation', zh: '听写', make: async () => sample(await met(), 10).map(w => wordEx(w, 'lis', () => .9)) },
  tones: { en: 'Tones', zh: '声调', make: async () => sample((await met()).filter(w => [...w.w].length <= 3 && [...w.w].every(c => HAN.test(c)) && !w.w.includes('儿')), 15).map(w => wordEx(w, 'rec', () => .5)) },
  order: { en: 'Build sentences', zh: '连词成句', make: async () => sample((await met()).filter(w => w.tk.filter(x => x[1]).length >= 4), 12).map(w => sentenceOrder(w)) },
  measure: { en: 'Measure words', zh: '量词', make: async () => sample((await met()).map(w => measureEx(w, Math.random)).filter(Boolean) as Ex[], 15) },
  match: { en: 'Match pairs', zh: '配对', make: async () => { const w = shuffle(await met()), o: Ex[] = []; for (let i = 0; i + 5 <= w.length && o.length < 5; i += 5) if (new Set(w.slice(i, i + 5).map(x => x.w)).size === 5) o.push(matchEx(w.slice(i, i + 5))); return o } },
  context: { en: 'Words in context', zh: '选词填空', make: async () => sample((await met()).filter(inSentence), 15).map(w => wordEx(w, 'rec', () => .8)) },
  hand: { en: 'Handwriting from memory', zh: '默写', make: async () => sample((await met()).filter(w => [...w.w].length <= 2 && [...w.w].every(c => HAN.test(c))), 8).map(w => wordEx(w, 'wri')) },
  grammar: { en: 'Mixed grammar', zh: '语法综合', make: async () => { const m = await met(), l = Math.max(...m.map(w => w.l)); return sample(C.grammar.filter(g => g.level <= l), 10).flatMap(g => sample(grammarEx(g), 2)) } },
  fix: { en: 'Correct the mistake', zh: '改错', make: async () => { const l = Math.max(...(await met()).map(w => w.l)), us = await Promise.all(sample(C.plan.filter(u => u.ready && u.level > 0 && u.level <= l), 5).map(u => getUnit(u.id))); return shuffle(us.flatMap(fixEx)).slice(0, 12) } },
  translate: { en: 'Translate into Chinese', zh: '翻译', make: async () => { const l = Math.max(...(await met()).map(w => w.l)), us = await Promise.all(sample(C.plan.filter(u => u.ready && u.level > 0 && u.level <= l), 4).map(u => getUnit(u.id))); return shuffle(us.flatMap(transEx)).slice(0, 12) } },
}
export default function Practice() {
  const n = useLive(async () => ({ due: await db.cards.where('due').below(Date.now()).count(), bad: (await db.mistakes.toArray()).filter(m => !m.resolved).length }), [], { due: 0, bad: 0 })
  return <Page en="Practice" zh="练习"><div className="card rows"><Row href="#/review?min=10" title={t('Mixed review', '综合复习')} sub={t(`${n.due} cards due`, `${n.due} 张到期`)} /><Row href="#/decks" title={t('Flashcards', '词卡')} sub={t('Your decks, automatic decks, cram', '词卡组、自动分组、突击')} /><Row href="#/mistakes" title={t('Mistake notebook', '错题本')} sub={t(`${n.bad} to clear`, `${n.bad} 道待解决`)} /></div>
    <H en="Skills" zh="专项" /><div className="card rows"><Row href="#/sound" title={t('Pronunciation lab', '发音实验室')} sub={t('Tones, minimal pairs, tone-pair grid, pitch view', '声调、最小对立、声调组合、音高')} /><Row href="#/write" title={t('Character writing', '写字')} sub={t('Stroke order, tracing, from memory', '笔顺、描红、默写')} /><Row href="#/speak" title={t('Speaking prompts', '口语练习')} /><Row href="#/exams" title={t('HSK practice papers', 'HSK 模拟')} sub={t('20 papers, timed or untimed', '20 套，可计时')} /></div>
    <H en="Quick drills" zh="快速练习" /><div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">{Object.entries(DRILLS).map(([k, d]) => <a key={k} className="card px-4 py-3.5 font-medium" href={`#/drill/${k}`}>{t(d.en, d.zh)}<span className="small muted block font-normal" lang="zh">{t(d.zh, '')}</span></a>)}</div>
    <p className="small muted mt-4">{t('Drills use words you have already met.', '练习只用你学过的词。')}</p></Page>
}
export const Drill = ({ k }: { k: string }) => DRILLS[k] ? <Session make={DRILLS[k].make} onEnd={() => k === 'hand' ? finishBlock('write') : undefined} /> : null
export const Review = ({ min }: { min: number }) => <Session make={async () => { const q = await reviewQueue(Math.max(6, Math.round(min * 3.5))); if (!q.length) await finishBlock('review'); return q }} onEnd={() => finishBlock('review')} />
/* ---------------- decks and flashcards ---------------- */
export type Deck = { id: string; en: string; zh: string; note?: string; words: Word[] }
export async function decks(): Promise<Deck[]> {
  const m = await skillMap(), all = [...m].map(([id, c]) => ({ w: C.byId.get(id)!, c })).filter(x => x.w), now = Date.now(), mist = await db.mistakes.toArray(), pers = (await db.decks.toArray()).filter(d => !d.removed)
  const any = (c: Partial<Record<Skill, CardRow>>, f: (r: CardRow) => boolean) => Object.values(c).some(f), low = (k: Skill) => all.filter(x => x.c[k]?.last && strength(x.c[k]) < .8).map(x => x.w)
  const recent = (await db.attempts.where('at').above(now - 3 * DAY).toArray()).filter(a => a.word).map(a => a.word!), bad = mist.filter(x => !x.resolved && x.ex.word)
  const place = C.words.filter(w => /shop|metro|ticket|pay|rent|taxi|doctor|medicine|restaurant|order|airport|station|hotel|card|deliver|passport|toilet|map/i.test(w.en)), biz = C.words.filter(w => /business|manage|market|company|customer|product|price|meeting|report|contract|salary|plan|economy|trade|advert|supply|quality|invest|profit|sell|cost/i.test(w.en))
  const custom = [...new Set(pers.map(p => p.deck))].filter(d => d !== 'personal')
  return [
    { id: 'personal', en: 'My words', zh: '我的收藏', words: pers.filter(p => p.deck === 'personal').map(p => C.byId.get(p.word)!).filter(Boolean) },
    ...custom.map(d => ({ id: 'my:' + d, en: d, zh: d, words: pers.filter(p => p.deck === d).map(p => C.byId.get(p.word)!).filter(Boolean) })),
    { id: 'forgotten', en: 'Forgotten', zh: '遗忘', words: all.filter(x => any(x.c, r => r.lapses > 0 && strength(r) < .9)).map(x => x.w) },
    { id: 'confused', en: 'Often wrong', zh: '常错', words: [...new Set(bad.filter(b => b.count >= 2).map(b => b.ex.word!))].map(i => C.byId.get(i)!).filter(Boolean) },
    { id: 'passive', en: 'Recognize but can’t produce', zh: '会认不会说', words: all.filter(x => x.c.rec?.last && strength(x.c.rec) > .85 && (!x.c.rcl?.last || strength(x.c.rcl) < .7 || x.c.rcl.lapses > 0)).map(x => x.w) },
    { id: 'listening', en: 'Weak by ear', zh: '听力薄弱', words: low('lis') }, { id: 'hand', en: 'Weak by hand', zh: '手写薄弱', words: low('wri') },
    { id: 'recent', en: 'Seen in the last three days', zh: '最近三天', words: [...new Set(recent)].map(i => C.byId.get(i)!).filter(Boolean) },
    { id: 'shanghai', en: 'Shanghai survival', zh: '上海生存', words: place }, { id: 'business', en: 'Business words in HSK 1–4', zh: '商务词汇', words: biz },
    ...[1, 2, 3, 4].map(l => ({ id: 'hsk' + l, en: `All of HSK ${l}`, zh: `HSK ${l} 全部`, words: C.words.filter(w => w.l === l) })),
    ...[1, 2, 3, 4].map(l => ({ id: 'old' + l, en: `Old HSK ${l} (2.0)`, zh: `旧 HSK ${l}`, words: C.words.filter(w => w.old === l) })),
  ]
}
export function Decks() {
  const ds = useLive(decks, [], [] as Deck[]), [name, sn] = useState('')
  return <Page en="Flashcards" zh="词卡" up="#/practice"><div className="card rows">{ds.map(d => <Row key={d.id} href={d.words.length ? `#/cards/${encodeURIComponent(d.id)}` : undefined} title={t(d.en, d.zh)} sub={t(`${d.words.length} words`, `${d.words.length} 词`)} />)}</div>
    <form className="mt-5 flex gap-2" onSubmit={e => { e.preventDefault(); const [n, ...ws] = name.split(/[:：]/), list = ws.join('').split(/[\s,，、]+/).flatMap(w => C.byText.get(w) ?? []); if (!n.trim() || !list.length) return alert(t('Write a name, a colon, then words from HSK 1–4. Example: Interview: 经验 公司 工作', '格式：名称：词 词 词')); db.decks.bulkPut(list.map(w => ({ id: `${n.trim()}:${w.id}`, deck: n.trim(), word: w.id, updated: Date.now() }))); sn('') }}><input className="field" value={name} onChange={e => sn(e.target.value)} placeholder={t('New deck: 经验 公司 工作', '新词卡组：经验 公司')} aria-label={t('New deck', '新词卡组')} /><button className="btn">{t('Add', '添加')}</button></form>
    <p className="small muted mt-4">{t('The syllabus is the November 2025 HSK 3.0 outline. “Old HSK” decks group the same words by the 2.0 lists you may have studied from; they contain only words that are also in HSK 3.0 levels 1–4.', '以 2025 年 11 月 HSK 3.0 大纲为准。旧 HSK 分组仅含新大纲 1–4 级内的词。')}</p></Page>
}
export function Cards({ id }: { id: string }) {
  const { v: all } = useLoad(async () => id.startsWith('unit-') ? C.byUnit.get(id.slice(5)) ?? [] : (await decks()).find(d => d.id === id)?.words ?? [], [id])
  const [skill, ss] = useState<Skill>('rec'), [cram, sc] = useState(false), [q, sq] = useState<Word[] | null>(null), [flip, sf] = useState(false), [row, sr] = useState<CardRow | undefined>(), [n, sn] = useState(0), [t0, st] = useState(0), busy = useRef(-1), w = q?.[0]
  useEffect(() => { if (w) { db.cards.get(cardId(w.id, skill)).then(sr); sf(false); st(performance.now()); if (skill === 'lis') play(w.w) } }, [w, n])
  if (!all) return <Loading />
  const begin = async () => { busy.current = -1; if (cram) return sq(shuffle(all).slice(0, 30)); const cs = new Map((await db.cards.bulkGet(all.map(w => cardId(w.id, skill)))).filter(Boolean).map(c => [c!.word, c!])), due = all.filter(w => cs.has(w.id) && cs.get(w.id)!.due <= Date.now()), fresh = all.filter(w => !cs.has(w.id)); sq([...shuffle(due), ...fresh.slice(0, 12)].slice(0, 40)) }
  if (!q) return <Page en="Flashcards" zh="词卡" up="#/decks"><p className="mb-4">{t(`${all.length} words in this set.`, `共 ${all.length} 词。`)}</p><Seg label={t('Skill', '技能')} v={skill} set={ss} opts={SKILLS.map(k => [k, t(...SKILL_NAME[k])])} /><label className="my-5 flex items-center gap-3"><input type="checkbox" className="h-5 w-5 accent-[var(--jade)]" checked={cram} onChange={e => sc(e.target.checked)} /><span>{t('Cram: practice anything now without changing the review schedule', '突击：不影响复习计划')}</span></label><button className="btn go w-full" onClick={begin}>{t('Start', '开始')}</button></Page>
  if (!w) return <Page en="Done" zh="完成" up="#/decks"><Empty en={n ? `${n} cards reviewed.` : 'Nothing is due in this set. Turn on cram to practice anyway.'} zh={n ? `复习了 ${n} 张。` : '没有到期的卡片。'}><button className="btn go" onClick={() => { sq(null); sn(0) }}>{t('Set up another round', '再来一轮')}</button></Empty></Page>
  const rate = async (r: 1 | 2 | 3 | 4) => { if (busy.current === n) return; busy.current = n; if (!cram) await review(w.id, skill, r, Math.round(performance.now() - t0)); sn(n + 1); sq(r === 1 ? [...q.slice(1), w] : q.slice(1)) }, pv = preview(row)
  return <main id="main" tabIndex={-1} className="page flex min-h-[calc(100dvh-var(--nav))] flex-col"><div className="flex items-center gap-3"><IconBtn n="x" label={t('Leave', '退出')} onClick={back} /><div className="flex-1"><Bar v={n / (n + q.length)} /></div><span className="small muted">{q.length}</span></div>
    <div className="grid flex-1 place-items-center py-6" onClick={() => !flip && sf(true)}>{!flip ? <div className="text-center">{skill === 'rec' && <p className="hero-zh" lang="zh">{w.w}</p>}{skill === 'lis' && <button className="btn go" onClick={e => { e.stopPropagation(); play(w.w) }}>{t('Play again', '再听一次')}</button>}{(skill === 'rcl' || skill === 'wri') && <p className="font-serif text-3xl">{w.en}</p>}{skill === 'wri' && <p className="muted mt-2">{t('Write it on paper or in the air, then turn the card', '写一写，再翻面')}</p>}</div> : <div className="w-full"><WordCard w={w} /></div>}</div>
    <div className="sticky bottom-[calc(var(--nav)+env(safe-area-inset-bottom))] bg-bg py-3 lg:bottom-0">{flip ? <div className="grid grid-cols-4 gap-2">{([['Again', '重来'], ['Hard', '困难'], ['Good', '记得'], ['Easy', '简单']] as const).map((x, i) => <button key={i} className={'btn flex-col !gap-0 ' + (i === 2 ? 'go' : '')} onClick={() => rate(i + 1 as any)}>{t(x[0], x[1])}{!cram && <span className="text-xs font-normal opacity-80">{pv[i]}</span>}</button>)}</div> : <button className="btn go w-full" onClick={() => sf(true)}>{t('Show answer', '翻面')}</button>}</div></main>
}
/* ---------------- mistakes ---------------- */
export const CAT: Record<string, [string, string]> = { tone: ['Tones', '声调'], character: ['Similar characters', '形近音近字'], vocabulary: ['Word choice', '词汇'], order: ['Word order', '语序'], particle: ['Particles', '助词'], measure: ['Measure words', '量词'], aspect: ['了 过 着', '了过着'], listening: ['Listening', '听力'], pinyin: ['Pinyin spelling', '拼写'], reading: ['Reading', '阅读'], natural: ['Unnatural phrasing', '不地道'] }
export function Mistakes({ go }: { go?: boolean }) {
  const ms = useLive(async () => (await db.mistakes.toArray()).filter(m => m.count > 0).sort((a, b) => b.last - a.last), [], null as MistakeRow[] | null), [cat, sc] = useState('all'), [run, sr] = useState(!!go), [old, so] = useState(false)
  const open = useMemo(() => (ms ?? []).filter(m => m.resolved === old && (cat === 'all' || m.cat === cat)), [ms, cat, old])
  if (!ms) return <Loading />
  if (run) return <Session make={async () => { const q = shuffle((await db.mistakes.toArray()).filter(m => !m.resolved && (cat === 'all' || m.cat === cat)).sort((a, b) => b.count - a.count).slice(0, 15).map(m => m.ex)); if (!q.length) await finishBlock('mistakes'); return q }} onEnd={() => finishBlock('mistakes')} />
  const cats = [...new Set(ms.filter(m => m.resolved === old).map(m => m.cat))]
  return <Page en="Mistake notebook" zh="错题本" up="#/practice"><Seg label="state" v={old ? 1 : 0} set={v => so(!!v)} opts={[[0, t('To clear', '未解决')], [1, t('Resolved', '已解决')]]} />
    {!!cats.length && <div className="my-3 flex flex-wrap gap-2"><button className="chip !py-1.5" style={cat === 'all' ? { background: 'var(--jade)', color: 'var(--jade-ink)' } : {}} onClick={() => sc('all')}>{t('All', '全部')}</button>{cats.map(c => <button key={c} className="chip !py-1.5" style={cat === c ? { background: 'var(--jade)', color: 'var(--jade-ink)' } : {}} onClick={() => sc(c)}>{t(...CAT[c])} {ms.filter(m => m.cat === c && m.resolved === old).length}</button>)}</div>}
    {open.length ? <>{!old && <button className="btn go my-3 w-full" onClick={() => sr(true)}>{t(`Practice ${Math.min(15, open.length)} of these`, `练习 ${Math.min(15, open.length)} 道`)}</button>}<div className="card rows">{open.slice(0, 100).map(m => <details key={m.id} className="border-b border-line px-4 py-3 last:border-0"><summary className="cursor-pointer list-none"><Zh x={m.ex.type === 'type' || m.ex.type === 'order' ? m.ex.accept[0] : m.ex.zh ?? m.ex.say ?? ''} cls="sm" /><span className="small muted block">{t(...CAT[m.cat])} · {t(`wrong ${m.count}×`, `错 ${m.count} 次`)} · {t(`${m.okDays.length} of 3 days right`, `答对 ${m.okDays.length}/3 天`)}</span></summary><div className="small mt-2 grid gap-1"><p className="muted">{t(...m.ex.label)}{m.ex.en ? `: ${m.ex.en}` : ''}</p><p>{t('You: ', '你：')}<s className="text-red">{m.given || '—'}</s></p>{'accept' in m.ex && <p>{t('Answer: ', '答案：')}{m.ex.accept.join(' / ')}</p>}{m.ex.type === 'choice' && <p>{t('Answer: ', '答案：')}{m.ex.options[m.ex.answer].text}</p>}{m.ex.why && <p>{m.ex.why}</p>}{m.ex.gram && <a className="text-jade" href={`#/grammar/${m.ex.gram}`}>{C.gById.get(m.ex.gram)?.title}</a>}<p className="muted">{new Date(m.last).toLocaleDateString()}</p></div></details>)}</div></> : <div className="mt-4"><Empty en={old ? 'Nothing resolved yet. A mistake clears after right answers on three different days.' : 'No open mistakes. They appear here as you practice.'} zh="这里还是空的。" /></div>}</Page>
}
/* ---------------- speaking prompts ---------------- */
export function SpeakPage() {
  return <Session opts={{ srs: false }} make={async () => { const done = await db.progress.toArray(), ids = [...new Set(done.map(d => d.id.split(':')[0]))].filter(i => /^h/.test(i)), us = await Promise.all(sample(ids.length >= 2 ? ids : C.plan.filter(u => u.ready && u.level === 1).map(u => u.id), 3).map(getUnit)), ws = sample(await met(), 3); return shuffle([...us.flatMap(u => u.speak.slice(0, 1).map((l, i): Ex => ({ key: `${u.id}/sp${i}`, skill: 'spk', type: 'open', mode: 'speak', label: ['Answer out loud', '开口说'], en: l.en, model: l.zh, say: l.zh, cat: 'vocabulary' }))), ...ws.map((w): Ex => ({ key: `${w.id}/sp`, skill: 'spk', type: 'open', mode: 'speak', label: ['Say this in Chinese, out loud', '用中文说出来'], en: w.ex, model: w.zh, say: w.zh, cat: 'vocabulary' }))]) }} onEnd={() => finishBlock('speak')} />
}
/* ---------------- handwriting ---------------- */
export function WritePage({ w, due }: { w?: string; due?: boolean }) {
  const s = useSettings(), [i, si] = useState(0), [mode, sm] = useState<'watch' | 'trace' | 'fade' | 'memory'>('watch'), [run, sr] = useState(0), [last, sl] = useState<string>(''), [q, sq] = useState(w ?? '')
  const list = useLive(async () => (await db.cards.where('id').above('').toArray()).filter(c => c.skill === 'wri' && c.due < Date.now()).slice(0, 12).map(c => C.byId.get(c.word)?.w).filter(Boolean) as string[], [], [])
  if (due) return <Session make={async () => { const r = await reviewQueue(8, c => c.skill === 'wri'); return r.length ? r : DRILLS.hand.make() }} onEnd={() => finishBlock('write')} />
  const cs = [...(w ?? '')].filter(c => HAN.test(c)), c = cs[i], word = w ? C.byText.get(w)?.[0] : undefined
  if (!c) return <Page en="Character writing" zh="写字" up="#/practice"><form className="flex gap-2" onSubmit={e => { e.preventDefault(); if ([...q].some(c => HAN.test(c))) location.hash = `#/write/${encodeURIComponent(q)}` }}><input className="field text-xl" lang="zh-CN" value={q} onChange={e => sq(e.target.value)} placeholder={t('Type characters to practice', '输入汉字')} aria-label={t('Characters', '汉字')} /><button className="btn go">{t('Write', '写')}</button></form>
    {!!list.length && <><H en="Due by hand" zh="待手写" /><div className="flex flex-wrap gap-2">{list.map((x, i) => <a key={i} className="tile grid place-items-center" href={`#/write/${encodeURIComponent(x)}`} lang="zh">{x}</a>)}</div><a className="btn go mt-4" href="#/write?due=1">{t('Write them from memory', '开始默写')}</a></>}
    <H en="By level" zh="按级别" /><p className="small muted mb-2">{t('The official list asks for handwriting of far fewer characters than reading. Those are listed first.', '大纲要求手写的字少于认读的字，先列出手写字。')}</p><CharGrid /></Page>
  return <Page en="Character writing" zh="写字" up="#/write"><div className="mx-auto max-w-sm"><div className="mb-3 flex items-center justify-center gap-2">{cs.map((x, k) => <button key={k} className={'h-12 w-12 rounded-lg text-2xl ' + (k === i ? 'bg-sage' : '')} lang="zh" onClick={() => { si(k); sr(0) }}>{x}</button>)}{word && <Speak text={word.w} />}</div>{word && <p className="mb-3 text-center"><span className="text-jade">{word.py}</span> {word.en}</p>}
    <Seg label={t('Mode', '模式')} v={mode} set={m => { sm(m); sr(r => r + 1); sl('') }} opts={[['watch', t('Watch', '观看')], ['trace', t('Trace', '描红')], ['fade', t('Fading', '淡出')], ['memory', t('Memory', '默写')]]} /><div className="mt-4"><Hand key={i} c={c} mode={mode} run={run} size={Math.min(320, innerWidth - 40)} onDone={(m, n) => { if (mode === 'watch') return; sl(m === 0 ? t('Every stroke right', '全部正确') : t(`${m} strokes needed another try (of ${n})`, `${n} 笔中错 ${m} 次`)); db.notes.put({ id: `hand:${c}:${Date.now()}`, text: `${mode}:${m}/${n}`, updated: Date.now() }); if (mode === 'memory' && word && cs.length === 1) review(word.id, 'wri', m <= Math.max(1, n * .2) ? 3 : 1) }} /></div><p className="text-center" role="status">{last}</p>
    <div className="mt-2 flex justify-center gap-2"><button className="btn" onClick={() => { sr(r => r + 1); sl('') }}>{t('Again', '再来')}</button>{i + 1 < cs.length && <button className="btn go" onClick={() => { si(i + 1); sl('') }}>{t('Next character', '下一个字')}</button>}</div><a className="btn quiet mt-3 w-full" href={`#/char/${encodeURIComponent(c)}`}>{t(`About ${c}`, `关于“${c}”`)}</a><p className="small muted text-center">{s.hand === 'pen' ? t('Stylus only is on: fingers and palm are ignored.', '仅限手写笔。') : ''}</p></div></Page>
}
export function CharGrid() { const { v } = useLoad(getChars, []), [l, sl] = useState(1); if (!v) return <Loading />; const cs = Object.entries(v).filter(([, c]) => c.l === l).sort((a, b) => +b[1].hand - +a[1].hand); return <><Seg label={t('Level', '级别')} v={l} set={sl} opts={[1, 2, 3, 4].map(x => [x, 'HSK ' + x])} /><div className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(3.1rem,1fr))] gap-1.5">{cs.map(([c, i]) => <a key={c} href={`#/char/${encodeURIComponent(c)}`} className={'grid aspect-square place-items-center rounded-lg text-2xl ' + (i.hand ? 'card' : '')} lang="zh">{c}</a>)}</div></> }
