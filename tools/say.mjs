// Turn compiled tokens [[word, pinyin?], …] into what the voice should say: numbered syllables with tone sandhi, punctuation, Latin words.
import fs from 'node:fs'
import path from 'node:path'
const SYL = new Set(fs.readFileSync(path.join(import.meta.dirname, 'syllables.txt'), 'utf8').split('\n').filter(Boolean))
const M = { ā: 'a1', á: 'a2', ǎ: 'a3', à: 'a4', ē: 'e1', é: 'e2', ě: 'e3', è: 'e4', ī: 'i1', í: 'i2', ǐ: 'i3', ì: 'i4', ō: 'o1', ó: 'o2', ǒ: 'o3', ò: 'o4', ū: 'u1', ú: 'u2', ǔ: 'u3', ù: 'u4', ǖ: 'v1', ǘ: 'v2', ǚ: 'v3', ǜ: 'v4', ü: 'v0', ń: 'n2', ň: 'n3', ǹ: 'n4' }
const HAN = /[\u3400-\u9fff]/
/** "méiyǒu", 2 → ["mei2","you3"]; final r of an erhua word becomes ["dian3","r"] */
export function split(py, n) {
  const cs = [...py.normalize('NFC').toLowerCase()].filter(c => !/[·\-]/.test(c)).map(c => M[c] ? [M[c][0], +M[c][1]] : /['’\s]/.test(c) ? ["'", 0] : [c, 0])
  const go = (i, k) => {
    while (cs[i]?.[0] === "'") i++
    if (i === cs.length) return k === 0 ? [] : null
    if (k <= 0) return null
    for (let L = Math.min(6, cs.length - i); L > 0; L--) {
      const part = cs.slice(i, i + L), s = part.map(c => c[0]).join(''), ts = part.filter(c => c[1])
      if (ts.length > 1 || !SYL.has(s)) continue
      const r = go(i + L, k - 1); if (r) return [s + (ts[0]?.[1] ?? 5), ...r]
    }
    return cs[i][0] === 'r' ? (r => r && ['r', ...r])(go(i + 1, k - 1)) : null
  }
  return go(0, n)
}
const D = '零一二三四五六七八九', num = n => { n = +n; if (n < 10) return D[n]; let s = ''; for (const [v, u] of [[1e4, '万'], [1e3, '千'], [100, '百'], [10, '十']]) { const q = Math.floor(n / v); if (q) { s += (v === 10 && q === 1 && !s ? '' : num(q)) + u; n %= v; if (n && n < v / 10) s += '零' } } return s + (n ? D[n] : '') }
const DY = { 零: 'ling2', 一: 'yi1', 二: 'er4', 三: 'san1', 四: 'si4', 五: 'wu3', 六: 'liu4', 七: 'qi1', 八: 'ba1', 九: 'jiu3', 十: 'shi2', 百: 'bai3', 千: 'qian1', 万: 'wan4', 点: 'dian3', 分: 'fen1', 之: 'zhi1', 半: 'ban4', 年: 'nian2', 幺: 'yao1' }
/** 11:45 → 十一点四十五分, 30% → 百分之三十, 2019年 → digits, 0017 → digits */
export function digits(t, next = '', prev = '') {
  let m
  if (/^1[12][09]$/.test(t) && /[打拨]$/.test(prev)) return [...t].map(d => d === '1' ? '幺' : D[d]).join('') // emergency numbers: yāo
  if (/^[1-9]0[1-9]$/.test(t) && !/^[个块元人页次本天年%]/.test(next)) return [...t].map(d => D[d]).join('')
  if ((m = t.match(/^(\d+):(\d\d)$/))) return num(m[1]) + '点' + (m[2] === '00' ? '' : (m[2][0] === '0' ? '零' : '') + num(m[2]) + '分')
  if ((m = t.match(/^(\d+)%$/))) return '百分之' + num(m[1])
  if ((m = t.match(/^(\d+)\.(\d+)$/))) return num(m[1]) + '点' + [...m[2]].map(d => D[d]).join('')
  if (/^\d+$/.test(t)) return t[0] === '0' && t.length > 1 || t.length > 4 || t.length === 4 && next[0] === '年' ? [...t].map(d => D[d]).join('') : num(t)
  return null
}
const PUNC = { '，': ',', '、': ',', '；': ',', '：': ',', '。': '.', '？': '?', '！': '!', '…': ',', '—': ',', '\u3000': ',', '/': ',' }
/** → {say: [...], bad: [words whose pinyin could not be split]} */
export function sayOf(tokens) {
  const ws = [], bad = []
  tokens = tokens.flatMap(([w, py]) => /^[A-Za-z]+\d+$|^\d+[A-Za-z]+$/.test(w) ? w.match(/\d+|[A-Za-z]+/g).map(x => [x]) : [[w, py]])
  tokens.forEach(([w, py], i) => {
    if (py && HAN.test(w)) { py = py.replace(/[,，]/g, ''); const n = [...w].filter(c => HAN.test(c)).length, s = split(py, n) ?? split(py, n - (w.endsWith('儿') ? 1 : 0)); if (s) ws.push({ s, w }); else { bad.push(`${w}=${py}`); ws.push({ s: [], w }) } return }
    if (PUNC[w[0]]) { if (ws.at(-1)?.p !== PUNC[w[0]]) ws.push({ p: PUNC[w[0]] }); return }
    const d = digits(w.replace(/,/g, ''), tokens[i + 1]?.[0], tokens[i - 1]?.[0]); if (d) { ws.push({ s: [...d].map(c => DY[c]), w: d, digit: true }); return }
    if (/[A-Za-z]/.test(w)) ws.push({ latin: w.replace(/[^A-Za-z']/g, ' ').trim() })
  })
  const f = [] // flat syllables with the character and word index
  ws.forEach((x, i) => { if (!x.s) { f.push({ i, x: x.p ?? x.latin, stop: true }); return } const cs = [...x.w]; x.s.forEach((y, k) => f.push({ i, y, c: cs[k] ?? '', digit: x.digit })) })
  const tone = a => a?.y ? +a.y.slice(-1) || 0 : 0, set = (a, t) => { a.y = a.y.slice(0, -1) + t }
  f.forEach((a, k) => {
    if (a.stop || a.digit) return
    const n = f[k + 1], p = f[k - 1], nt = tone(n)
    if (a.c === '不' && a.y === 'bu4' && nt === 4) set(a, 2)
    if (a.c === '一' && a.y === 'yi1') {
      const num = c => '零一二三四五六七八九十百千万第初两押'.includes(c || '#')
      if (!n || n.stop || num(p?.c) && !'百千万'.includes(n?.c) || '二三四五六七八九零月号楼层班'.includes(n.c) && n.c || p?.c === '期') return
      set(a, nt === 4 || n.c === '个' ? 2 : nt ? 4 : 1)
    }
  })
  // third tones: inside a word from the right, then across words, never over punctuation
  for (let k = f.length - 2; k >= 0; k--) if (f[k].i === f[k + 1].i && tone(f[k]) === 3 && tone(f[k + 1]) === 3) set(f[k], 2)
  for (let k = 0; k < f.length - 1; k++) if (f[k].i !== f[k + 1].i && tone(f[k]) === 3 && tone(f[k + 1]) === 3) set(f[k], 2)
  const out = []
  for (const a of f) if (a.stop) out.push(a.x); else if (a.y === 'r') { const l = out.at(-1); if (/^[a-z]+\d$/.test(l ?? '')) out[out.length - 1] = l.slice(0, -1) + 'r' + l.slice(-1) } else out.push(a.y)
  return { say: out, bad }
}
