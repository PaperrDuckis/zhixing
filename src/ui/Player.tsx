import { useEffect, useRef, useState } from 'react'
import type { Line } from '../lib/types'
import type { Aid } from '../lib/db'
import { play, stop } from '../lib/audio'
import { set, t, useSettings } from '../lib/store'
import { db } from '../lib/db'
import { Icon, IconBtn, Seg } from './ui'
import { Zh } from './Zh'
import { Recorder } from './Runner'
export const RATES = [.6, .75, .9, 1, 1.25]
/** Story and reading player: sentence highlighting, speed, sentence pauses, repeat, shadowing, hidden transcript, highlights and bookmarks. */
export function Player({ lines, prose, first, id, mark, split }: { mark?: string; lines: Line[]; prose?: boolean; first?: boolean; id?: string; split?: boolean }) {
  const s = useSettings(), [at, sa] = useState(-1), [on, so] = useState(false), [hide, sh] = useState(!!first), [aid, sd] = useState<Aid>(s.aid), [mode, sm] = useState<'flow' | 'pause' | 'loop' | 'shadow'>('flow'), [en, se] = useState<number[]>([]), run = useRef(0), M = useRef(mode), [none, sn] = useState(false), [loop, sl] = useState<[number, number] | null>(null)
  M.current = mode; const LP = useRef(loop); LP.current = loop
  useEffect(() => () => { run.current++; stop() }, [])
  const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
  const from = async (i: number) => {
    const me = ++run.current; so(true)
    while (i < lines.length && run.current === me) {
      sa(i); document.getElementById('ln' + i)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); const t0 = performance.now(), r = await play(lines[i].zh, { who: lines[i].who }); if (run.current !== me) return; if (r === 'none') sn(true); if (r === 'none' || r === 'blocked' || r === 'stopped') break
      const dur = performance.now() - t0; if (M.current === 'loop') { await wait(500); continue }
      await wait(M.current === 'shadow' ? dur * 1.3 + 400 : M.current === 'pause' ? 1800 : 320)
      const L = LP.current; i = L && i >= L[1] ? L[0] : i + 1
    }
    if (run.current === me) { so(false) }
  }
  const halt = () => { run.current++; stop(); so(false) }
  const jump = (d: number) => from(Math.min(lines.length - 1, Math.max(0, at + d)))
  const marks = (l: Line) => id ? () => db.notes.put({ id: `mark:${mark ?? id}:${lines.indexOf(l)}`, text: l.zh, updated: Date.now() }) : undefined
  const body = lines.map((l, i) => { const show = aid === 'english' || aid === 'both' || en.includes(i), cls = 'rounded-lg transition-colors ' + (i === at && (on || !prose) ? 'bg-sage' : loop && i >= loop[0] && i <= loop[1] ? 'bg-goldbg' : ''); return prose
    ? <span key={i} id={'ln' + i} className={cls} onDoubleClick={() => from(i)}><Zh tk={l.t} aid={aid} />{show && <span className="small muted block pb-2">{l.en}</span>}</span>
    : <div key={i} id={'ln' + i} className={'flex items-start gap-1 px-1 py-1 ' + cls}><button className="icon !h-9 !w-9" aria-label={t('Play from here', '从这里播放')} onClick={() => from(i)}><Icon n="play" s={15} /></button><div className="min-w-0 flex-1">{l.who && <span className={'small mr-2 font-semibold ' + (l.who === '旁白' ? 'muted' : 'text-jade')}>{l.who === '旁白' ? t('Narrator', '旁白') : l.who}</span>}<Zh tk={l.t} aid={aid} />{show ? <p className="small muted">{l.en}</p> : null}</div>{!show && <IconBtn n="eye" s={16} label={t('Show English', '显示英文')} onClick={() => se([...en, i])} />}{id && <IconBtn n="flag" s={16} label={t('Bookmark this sentence', '收藏句子')} onClick={() => marks(l)!()} />}</div> })
  const controls = <div className="card sticky top-[env(safe-area-inset-top)] z-20 mb-4 p-2.5"><div className="flex items-center justify-between gap-1"><IconBtn n="back5" label={t('Previous sentence', '上一句')} onClick={() => jump(-1)} /><IconBtn n="redo" label={t('Repeat sentence', '重复')} onClick={() => from(Math.max(0, at))} /><button className="btn go !min-w-24" onClick={on ? halt : () => from(at < 0 || at >= lines.length - 1 ? 0 : at)}><Icon n={on ? 'stop' : 'play'} />{on ? t('Stop', '停') : t('Play', '播放')}</button><IconBtn n="next" label={t('Next sentence', '下一句')} onClick={() => jump(1)} /><IconBtn n="eye" on={!hide} label={hide ? t('Show text', '显示原文') : t('Hide text', '隐藏原文')} onClick={() => sh(!hide)} /></div>
    <details className="small"><summary className="muted cursor-pointer px-2 pt-2">{t('Speed, repeats and reading help', '速度、重复与辅助')}</summary><div className="grid gap-2 pt-2"><Seg label={t('Speed', '速度')} v={s.rate} set={rate => set({ rate })} opts={RATES.map(r => [r, r + '×'])} /><Seg label={t('Mode', '模式')} v={mode} set={sm} opts={[['flow', t('Straight through', '连续')], ['pause', t('Pause', '停顿')], ['loop', t('Repeat one', '单句')], ['shadow', t('Shadow', '跟读')]]} /><Seg label={t('Reading help', '辅助')} v={aid} set={sd} opts={[['chars', '汉字'], ['smart', t('Pinyin if new', '生词拼音')], ['pinyin', t('Pinyin', '拼音')], ['english', 'English'], ['both', t('Both', '全部')]]} /><button className="btn sm" onClick={() => sl(loop ? null : [Math.max(0, at), Math.min(lines.length - 1, Math.max(0, at) + 2)])}>{loop ? t('Stop repeating the section', '取消段落重复') : t('Repeat three sentences from here', '重复这三句')}</button></div></details></div>
  return <div>{controls}{none && <p className="small mb-3 rounded-lg bg-goldbg p-3">{t('No audio clip here and no Mandarin voice on this device. On iPhone: Settings › Accessibility › Spoken Content › Voices › Chinese.', '没有音频，设备也没有中文语音。')}</p>}
    {hide ? <div className="card px-5 py-9 text-center"><p>{t('Listen once before you read. How much can you follow?', '先听一遍，再看原文。')}</p><button className="btn mt-4" onClick={() => sh(false)}>{t('Show the text', '显示原文')}</button></div> : split ? body : prose ? <div className="leading-loose">{body}</div> : body}
    {mode === 'shadow' && <div className="mt-4"><Recorder /></div>}</div>
}
