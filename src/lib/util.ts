export const HAN = /[\u3400-\u9fff]/
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const DAY = 864e5
export const dayAgo = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return today(d) }
export function rng(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
export function shuffle<T>(a: readonly T[], r: () => number = Math.random): T[] { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }
export const sample = <T,>(a: readonly T[], n: number, r?: () => number) => shuffle(a, r).slice(0, n)
export const uid = () => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8)
export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
/** two 32-bit FNV-1a passes; tools/audio-jobs.mjs uses the same function to name clips */
export function hash(s: string) { let a = 0x811c9dc5, b = 0x1234567; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ (c + i), 0x01000193) } return (a >>> 0).toString(36).padStart(7, '0') + (b >>> 0).toString(36).padStart(7, '0') }
const M: Record<string, [string, number]> = {}
'āáǎà,ēéěè,īíǐì,ōóǒò,ūúǔù,ǖǘǚǜ'.split(',').forEach((g, i) => [...g].forEach((c, t) => { M[c] = ['aeiouü'[i], t + 1] }))
M['ń'] = ['n', 2]; M['ň'] = ['n', 3]; M['ǹ'] = ['n', 4]
/** pinyin with marks → [{plain, tone}] per syllable */
export function syllables(py: string): { s: string; tone: number; mark: string }[] {
  const p = py.replace(/['’\s-]/g, ' ').split(' ').filter(Boolean), out: { s: string; tone: number; mark: string }[] = []
  for (const chunk of p) {
    const flat = [...chunk.toLowerCase()].map(c => M[c]?.[0] ?? c).join('')
    if (/^ng?$/.test(flat)) { out.push({ s: flat, tone: M[chunk[0].toLowerCase()]?.[1] ?? 5, mark: chunk }); continue } // 嗯 ǹg, the one word without a vowel
    let i = 0
    while (i < flat.length) {
      const m = flat.slice(i).match(/^(?:zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])?(?:iang|iong|uang|ueng|ang|eng|ing|ong|ian|iao|uai|uan|üan|ai|ei|ao|ou|an|en|er|ia|ie|iu|in|ua|uo|ui|un|üe|ue|ün|a|o|e|i|u|ü)r?/)
      if (!m) { i++; continue }
      let L = m[0].length
      // don't swallow a consonant that starts the next syllable: xi|an handled by ', fan|gan etc.
      while (L > 1 && /[ngr]$/.test(flat.slice(i, i + L)) && /^[aeiouü]/.test(flat.slice(i + L)) && /[aeiouü]/.test(flat.slice(i, i + L - 1))) L--
      const mark = chunk.slice(i, i + L); let tone = 5
      for (const c of mark.toLowerCase()) if (M[c]) tone = M[c][1]
      out.push({ s: flat.slice(i, i + L), tone, mark }); i += L
    }
  }
  return out
}
export const plainPy = (py: string) => syllables(py).map(x => x.s).join('')
/** accepts tone marks, tone numbers (ni3hao3), v for ü */
export function samePinyin(given: string, want: string): 'yes' | 'tones' | 'no' {
  const g = given.toLowerCase().replace(/v|u:/g, 'ü').trim(), w = syllables(want)
  const plain = w.map(x => x.s).join('')
  const flat = [...g].map(c => M[c]?.[0] ?? c).join('').replace(/[^a-zü]/g, '')
  if (flat !== plain && flat.replace(/ü/g, 'u') !== plain.replace(/ü/g, 'u')) return 'no'
  let tones: number[]
  if (/[1-5]/.test(g)) { let rest = g.replace(/[\s'’-]/g, ''); tones = w.map(x => { rest = rest.slice(x.s.length); const m = rest.match(/^[0-5]/); if (m) { rest = rest.slice(1); return +m[0] || 5 } return 5 }) }
  else tones = syllables(g).map(x => x.tone)
  return tones.length === w.length && tones.every((t, i) => t === w[i].tone) ? 'yes' : 'tones'
}
export const fmtMin = (s: number) => s < 60 ? `${Math.round(s)}s` : `${Math.round(s / 60)} min`
