/** Fundamental frequency by normalised autocorrelation. Returns semitones relative to the speaker's own median, null where unvoiced.
 *  This is a measurement of pitch. It is not a pronunciation score. */
export function contour(x: Float32Array, sr: number, hop = 0.01): (number | null)[] {
  const step = Math.max(1, Math.floor(sr / 8000)), y = new Float32Array(Math.floor(x.length / step))
  for (let i = 0; i < y.length; i++) { let s = 0; for (let k = 0; k < step; k++) s += x[i * step + k]; y[i] = s / step }
  const r = sr / step, W = Math.floor(r * 0.032), lo = Math.floor(r / 420), hi = Math.floor(r / 70), H = Math.floor(r * hop), f0: number[] = []
  let peak = 0; for (const v of y) peak = Math.max(peak, Math.abs(v)); if (!peak) return []
  for (let s = 0; s + W + hi < y.length; s += H) {
    let e = 0; for (let i = 0; i < W; i++) e += y[s + i] ** 2
    if (Math.sqrt(e / W) < peak * 0.06) { f0.push(0); continue }
    const c: number[] = []; let best = 0, bl = 0
    for (let L = lo; L <= hi; L++) { let a = 0, b = 0; for (let i = 0; i < W; i++) { a += y[s + i] * y[s + i + L]; b += y[s + i + L] ** 2 } const v = a / Math.sqrt(e * b + 1e-12); c[L] = v; if (v > best) { best = v; bl = L } }
    if (best < 0.6) { f0.push(0); continue }
    for (let L = lo + 1; L < bl; L++) if (c[L] > best * 0.9 && c[L] >= c[L - 1] && c[L] >= c[L + 1]) { bl = L; break } // shortest strong period: avoids octave-down errors
    f0.push(r / bl)
  }
  for (let i = 1; i < f0.length - 1; i++) if (f0[i] && !f0[i - 1] && !f0[i + 1]) f0[i] = 0
  const v = f0.filter(Boolean).sort((a, b) => a - b); if (v.length < 4) return []
  const med = v[v.length >> 1], out = f0.map(f => f ? 12 * Math.log2(f / med) : null).map(s => s !== null && Math.abs(s) > 14 ? null : s)
  let a = out.findIndex(s => s !== null), b = out.length - 1; while (b > a && out[b] === null) b--
  return out.slice(a, b + 1)
}
