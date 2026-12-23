import { useEffect, useRef, useState } from 'react'
import { C } from '../lib/content'
import { db, getKv, setKv } from '../lib/db'
import type { Profile } from '../lib/study'
import { strength } from '../lib/srs'
import { DAY } from '../lib/util'
import { t, useLive } from '../lib/store'
import { H, Icon, Page, Row, Seg } from '../ui/ui'
import { Speak, Zh } from '../ui/Zh'
export type Mode = 'gentle' | 'standard' | 'strict' | 'immersion'
export const MODES: [Mode, string, string, string, string][] = [['gentle', 'Gentle', '温和', 'Fixes only what blocks understanding', '只改影响理解的错误'], ['standard', 'Standard', '标准', 'One key correction per turn', '每次改一个重点'], ['strict', 'Strict', '严格', 'Every error, with reasons', '所有错误都改'], ['immersion', 'Immersion', '沉浸', 'Chinese only', '只用中文']]
const TOPICS: [string, string][] = [['Small talk about my day', '聊聊今天'], ['Ordering food and changing my mind', '点菜和换菜'], ['Job interview at a Shanghai company', '上海公司面试'], ['Explaining American university life', '介绍美国大学'], ['Disagreeing politely with a classmate', '礼貌地表达不同意见'], ['Renting an apartment', '租房']]
const API: string = (import.meta as any).env?.VITE_TUTOR_URL || './api/tutor'
type Msg = { role: 'user' | 'assistant'; content: string }
/** words that came up wrong or are fading, so practice elsewhere targets them too */
async function targets() { const ms = (await db.mistakes.toArray()).filter(m => !m.resolved).sort((a, b) => b.last - a.last).map(m => m.ex.word), cs = (await db.cards.toArray()).filter(c => c.skill === 'rcl' && c.last).sort((a, b) => strength(a) - strength(b)).map(c => c.word); return [...new Set([...ms, ...cs].filter(Boolean))].slice(0, 12).map(id => C.byId.get(id!)?.w).filter(Boolean) as string[] }
export default function Tutor() {
  const [mode, sm] = useState<Mode>('standard'), [topic, st] = useState(''), [log, sl] = useState<Msg[]>([]), [text, sx] = useState(''), [busy, sb] = useState(false), [err, se] = useState(''), [server, ss] = useState<boolean | null>(null), [code, sc] = useState(''), [copied, scp] = useState(false), ws = useLive(targets, [], [] as string[]), prof = useLive(() => getKv<Profile | null>('profile', null), [], null), end = useRef<HTMLDivElement>(null), ac = useRef<AbortController | null>(null)
  useEffect(() => { fetch(API).then(async r => ss(r.ok && (await r.json()).ready === true)).catch(() => ss(false)); getKv('device', {} as any).then(d => sc(d.code ?? '')); getKv<any>('tutor', null).then(x => { if (x && Date.now() - x.at < DAY) { sl(x.log); st(x.topic); sm(x.mode) } }); return () => ac.current?.abort() }, [])
  useEffect(() => end.current?.scrollIntoView({ block: 'end' }), [log])
  const level = Math.max(1, Math.min(4, prof?.levels.rcl || prof?.levels.rec || 1))
  const send = async (say: string) => {
    if (!say.trim() || busy) return; const base: Msg[] = [...log, { role: 'user', content: say.trim() }]; sl(base); sx(''); se(''); sb(true); ac.current = new AbortController()
    try {
      const r = await fetch(API, { method: 'POST', signal: ac.current.signal, headers: { 'content-type': 'application/json', 'x-tutor-passcode': code }, body: JSON.stringify({ mode, level, topic, words: ws.join('、'), messages: base.slice(-(base.length % 2 ? 39 : 40)) }) })
      if (!r.ok) throw new Error((await r.json().catch(() => null))?.error ?? `Error ${r.status}`)
      const rd = r.body!.pipeThrough(new TextDecoderStream()).getReader(); let out = ''
      for (;;) { const { done, value } = await rd.read(); if (done) break; out += value; sl([...base, { role: 'assistant', content: out }]) }
      if (!out.trim()) throw new Error(t('No answer came back. Try again.', '没有收到回复，请重试。'))
      const full: Msg[] = [...base, { role: 'assistant', content: out }]; await setKv('tutor', { log: full, topic, mode, at: Date.now() }); await setKv('device', { code })
    } catch (e: any) { if (e.name !== 'AbortError') { se(e.message); sl(log); sx(say) } } finally { sb(false) }
  }
  const prompt = `You are my Mandarin conversation partner. I'm an American university student at about HSK ${level}, preparing for a semester in Shanghai. ${topic ? `Scene: ${topic}. ` : ''}Use mainland standard Mandarin in simplified characters. Keep each turn to one to three sentences and ask me one question at a time. ${{ gentle: 'Correct only mistakes that block understanding, by recasting them.', standard: 'After each reply, correct my most important mistake in one short line of English.', strict: 'After each reply, correct every mistake and say why.', immersion: 'Use only Chinese, even when I am stuck.' }[mode]}${ws.length ? ` Work in these words I keep forgetting: ${ws.join('、')}.` : ''} Start by greeting me.`
  const chat = log.length > 0
  return <Page en="Tutor" zh="老师" up="#/">
    {!chat && <><Seg label={t('Correction style', '纠错方式')} v={mode} set={sm} opts={MODES.map(m => [m[0], t(m[1], m[2])])} /><p className="small muted mt-2">{t(...(MODES.find(m => m[0] === mode)!.slice(3) as [string, string]))}</p><label className="mt-5 block"><span className="mb-1 block font-medium">{t('What do you want to talk about?', '想聊什么？')}</span><input className="field" value={topic} onChange={e => st(e.target.value)} placeholder={t('Anything, or pick one below', '随便写，或选一个')} /></label><div className="mt-2 flex flex-wrap gap-2">{TOPICS.map(([en, zh]) => <button key={en} className="btn sm !font-normal" onClick={() => st(en)}>{t(en, zh)}</button>)}</div></>}
    {server && <section className="mt-6">{!chat && <label className="mb-4 block"><span className="small muted">{t('Tutor passcode (set on your server)', '老师口令')}</span><input className="field mt-1" type="password" autoComplete="off" value={code} onChange={e => sc(e.target.value)} /></label>}
      <div className="grid gap-3" aria-live="polite">{log.map((m, i) => <div key={i} className={'max-w-[88%] rounded-2xl px-4 py-2 ' + (m.role === 'user' ? 'ml-auto rounded-br-md bg-sage' : 'card rounded-bl-md')}>{m.content.split('\n').filter(Boolean).map((l, k) => <p key={k} className={l.startsWith('✎') ? 'small mt-1 text-gold' : ''}>{/[\u4e00-\u9fff]/.test(l) && !l.startsWith('✎') ? <Zh x={l} cls="sm" /> : l}</p>)}{m.role === 'assistant' && !busy && <Speak text={m.content.split('\n').filter(l => !l.startsWith('✎')).join('').replace(/[（(][^）)]*[A-Za-z][^）)]*[）)]/g, '')} small />}</div>)}</div>
      {busy && log[log.length - 1]?.role === 'user' && <p className="muted mt-2">李老师…</p>}{err && <p className="mt-3 text-red">{err}</p>}
      {chat ? <form className="sticky bottom-20 mt-4 flex gap-2" onSubmit={e => { e.preventDefault(); send(text) }}><input className="field" lang="zh-CN" value={text} onChange={e => sx(e.target.value)} aria-label={t('Your message', '你的话')} placeholder={t('Type or dictate in Chinese', '用中文输入或听写')} /><button className="btn go" disabled={busy || !text.trim()}>{t('Send', '发送')}</button></form> : <button className="btn go w-full" disabled={busy || !code} onClick={() => send(level < 2 ? '你好，李老师！' : '李老师好！我们开始吧。')}>{t('Start talking', '开始聊天')}</button>}
      {chat && !busy && <button className="btn quiet" onClick={async () => { sl([]); await db.kv.delete('tutor') }}>{t('Start over', '重新开始')}</button>}<div ref={end} /></section>}
    {server === false && <section className="mt-7"><div className="card p-5"><h2 className="text-lg">{t('Practice in an AI app you already have', '用你已有的 AI 应用练习')}</h2><p className="muted mt-1">{t('The built-in tutor needs a server with an API key, which this copy doesn’t have. It costs nothing to paste this prompt into any AI chat app instead. It includes your level and the words you keep missing.', '内置老师需要服务器。你可以把下面的提示复制到任何 AI 应用，免费。')}</p><p className="small mt-3 rounded-lg bg-sunk p-3">{prompt}</p><button className="btn go mt-3" onClick={async () => { try { await navigator.clipboard.writeText(prompt); scp(true) } catch { se(t('Copying was blocked. Select the text instead.', '无法复制，请手动选择。')) } }}><Icon n={copied ? 'check' : 'next'} />{copied ? t('Copied', '已复制') : t('Copy the prompt', '复制提示')}</button>{err && <p className="small mt-2 text-red">{err}</p>}</div></section>}
    {!chat && <><H en="Without any AI" zh="不用 AI" /><div className="card rows"><Row href="#/talk" title={t('Branching conversations', '分支对话')} sub={t('Feedback on every reply, works offline', '每句都有反馈，可离线')} /><Row href="#/speak" title={t('Speaking prompts', '口语题')} sub={t('Record, then compare with a model answer', '录音后对比')} /><Row href="#/mistakes" title={t('Mistake notebook', '错题本')} /></div></>}</Page>
}
