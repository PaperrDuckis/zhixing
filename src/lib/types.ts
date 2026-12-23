export type Tok = [string, string?]
export type Skill = 'rec' | 'lis' | 'rcl' | 'wri'
export interface Word { id: string; w: string; py: string; pos: string; en: string; l: number; u: string; tr: string; mw: string[]; old: number; col: string[]; zh: string; tk: Tok[]; ex: string; dict: string[]; more: { zh: string; en: string; t: Tok[] }[] }
export interface Quiz { zh: string; en: string; t: Tok[]; options: { zh: string; en: string; t: Tok[] }[]; answer: number; why: string }
export interface Line { who?: string; zh: string; en: string; t: Tok[] }
export interface Reading { zh: string; en: string; type: string; lines: Line[]; check: Quiz[] }
export interface PlanUnit { id: string; level: number; zh: string; en: string; story: string; grammar: string[]; ready: boolean; words: number; goals: string[]; reading?: { zh: string; en: string; type: string; chars: number }; storyChars: number }
export interface Natural { book: string; natural: string; en: string; note: string; bt: Tok[]; nt: Tok[] }
export interface Unit extends Omit<PlanUnit, 'words' | 'reading' | 'story'> { scene: string; words: string[]; mini: Partial<Record<string, { scene: string; lines: Line[]; check: Quiz[] }>>; story: Line[]; check: Quiz[]; natural: Natural[]; fix: { bad: string; good: string[]; why: string; t: Tok[] }[]; translate: { en: string; zh: string[]; t: Tok[] }[]; culture: { title: string; text: string }[]; speak: Line[]; write: Line[]; reading?: Reading; teach: { h?: string; x: string }[]; drills: { set: string; zh: string; py: string; en: string }[] }
export interface Grammar { id: string; level: number; title: string; pattern: string; explain: string[]; seg: { t: string; role: string }[]; ex: Line[]; wrong: { bad: string; good: string[]; why: string; t: Tok[] }[]; compare: string; drill: { en: string; zh: string[]; t: Tok[] }[]; cloze: { zh: string; answer: string; wrong: string[]; why: string; t: Tok[] }[]; order: { parts: string[]; en: string; t: Tok[] }[]; related: string[]; syllabus: string[] }
export interface Node { who: string; zh: string; en: string; t: Tok[]; end: boolean; outcome?: string; choices: { zh: string; en: string; t: Tok[]; score: number; next: string; fb: string }[] }
export interface Scenario { id: string; zh: string; en: string; place: string; cat: string; level: number; npc: string; background: string; goal: string; hint: string; words: { zh: string; en: string }[]; nodes: Record<string, Node> }
export interface LibItem { id: string; kind: 'business' | 'realia' | 'story' | 'culture' | 'audio'; level: number; scene: string; goals: string[]; culture: { title: string; text: string }[]; terms: { w: string; py: string; en: string; zh: string; ex: string; t: Tok[]; inHsk: boolean }[]; story: Line[]; check: Quiz[]; reading?: Reading; natural: Natural[]; write: Line[]; speak: Line[] }
export interface CharInfo { l: number; py: string[]; en: string; rad: string; dec: string; ety?: { type: string; hint?: string; phonetic?: string; semantic?: string }; n: number; hand: boolean }
export type DictEntry = [string, [string, string, string][], number]
export type ErrorCat = 'tone' | 'character' | 'vocabulary' | 'order' | 'particle' | 'measure' | 'aspect' | 'listening' | 'pinyin' | 'reading' | 'natural'
interface ExBase { key: string; skill: Skill | 'gra' | 'rea' | 'spk'; label: [string, string]; word?: string; gram?: string; en?: string; /** instruction that must be visible before answering */ ask?: string; zh?: string; t?: Tok[]; say?: string; who?: string; why?: string; cat: ErrorCat; blank?: string; hint?: string; passage?: Line[]; audio?: Line[] }
export type Ex = ExBase & (
  | { type: 'choice'; options: { text: string; sub?: string; t?: Tok[] }[]; answer: number }
  | { type: 'type'; accept: string[]; bad?: string }
  | { type: 'pinyin'; accept: string[] }
  | { type: 'order'; parts: string[]; accept: string[] }
  | { type: 'tone'; syllables: string[]; tones: number[] }
  | { type: 'match'; pairs: [string, string][] }
  | { type: 'write'; chars: string }
  | { type: 'open'; model: string; mode: 'write' | 'speak' })
