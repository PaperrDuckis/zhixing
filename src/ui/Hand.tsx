import { useEffect, useRef, useState } from 'react'
import HanziWriter from 'hanzi-writer'
import { strokeData } from '../lib/content'
import { t, useSettings } from '../lib/store'
export const Lines = ({ g }: { g: 'tian' | 'mi' | 'blank' }) => g === 'blank' ? null : <svg className="lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden><line x1="50" y1="0" x2="50" y2="100" /><line x1="0" y1="50" x2="100" y2="50" />{g === 'mi' && <><line x1="0" y1="0" x2="100" y2="100" /><line x1="100" y1="0" x2="0" y2="100" /></>}</svg>
export type HandMode = 'watch' | 'trace' | 'fade' | 'memory'
export function Hand({ c, mode, onDone, onNone, size = 280, run = 0 }: { onNone?: () => void; c: string; mode: HandMode; onDone?: (mistakes: number, total: number) => void; size?: number; run?: number }) {
  const ref = useRef<HTMLDivElement>(null), w = useRef<HanziWriter | null>(null), s = useSettings(), [none, sn] = useState(false), [msg, sm] = useState('')
  useEffect(() => {
    let off = false; const el = ref.current!; el.innerHTML = ''; sn(false); sm('')
    strokeData(c).then(d => {
      if (off) return; if (!d) { onNone?.(); return sn(true) }
      const css = getComputedStyle(document.documentElement), v = (n: string) => css.getPropertyValue(n).trim()
      const h = HanziWriter.create(el, c, { width: size, height: size, padding: size * .07, charDataLoader: () => d, showOutline: mode === 'trace' || mode === 'watch', showCharacter: false, strokeColor: v('--ink'), outlineColor: mode === 'fade' ? v('--sunk') : v('--line'), radicalColor: v('--jade'), drawingColor: v('--ink'), drawingWidth: size * .075, highlightColor: v('--jade'), strokeAnimationSpeed: 1.1, delayBetweenStrokes: 130, showHintAfterMisses: mode === 'memory' ? 3 : 2, highlightOnComplete: true })
      w.current = h
      if (mode === 'watch') { h.animateCharacter({ onComplete: () => !off && onDone?.(0, d.strokes.length) }); return }
      if (mode === 'fade') { h.showOutline(); setTimeout(() => !off && h.hideOutline({ duration: 900 }), 1100) }
      h.quiz({ onMistake: x => sm(t(`Stroke ${x.strokeNum + 1}: not quite`, `第 ${x.strokeNum + 1} 笔不对`)), onCorrectStroke: () => sm(''), onComplete: x => { sm(''); onDone?.(x.totalMistakes, d.strokes.length) } })
    }, () => { if (!off) { sn(true); onNone?.() } })
    return () => { off = true; try { w.current?.cancelQuiz() } catch { } }
  }, [c, mode, size, run])
  // palm rejection: once "stylus only" is on, finger touches never reach the writer
  const block = (e: any) => { if (s.hand === 'pen' && e.pointerType === 'touch') { e.stopPropagation(); e.preventDefault() } }, touch = (e: any) => { if (s.hand === 'pen' && [...e.changedTouches].some((x: any) => x.touchType === 'direct')) { e.stopPropagation(); e.preventDefault() } }
  return <div className="mx-auto" style={{ width: size }}><div className="grid-cell" onPointerDownCapture={block} onTouchStartCapture={touch} style={{ width: size, height: size }}><Lines g={s.grid} /><div className="ink" ref={ref} aria-label={t(`Writing area for ${c}`, '书写区')} /></div>{none && <p className="small muted mt-1 text-center">{t('No stroke data for this character yet. Connect once to load it.', '没有笔顺数据，请联网加载。')}</p>}<p className="small h-5 text-center text-red" role="status">{msg}</p></div>
}
