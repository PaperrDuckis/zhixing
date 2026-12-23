// Segmentation + pinyin for authored Chinese. Build-time only.
import fs from 'node:fs'
import path from 'node:path'
import { pinyin } from 'pinyin-pro'
export const ROOT = path.resolve(import.meta.dirname, '..')
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8')
export const HAN = /[\u3400-\u9fff]/
export const hanCount = s => [...s].filter(c => HAN.test(c)).length

export const NAMES = {
  林安: 'Lín Ān', 陈雨欣: 'Chén Yǔxīn', 雨欣: 'Yǔxīn', 王浩: 'Wáng Hào', 李老师: 'Lǐ lǎoshī', 张阿姨: 'Zhāng āyí', 周经理: 'Zhōu jīnglǐ',
  刘杰: 'Liú Jié', 苏菲: 'Sūfēi', 陈叔叔: 'Chén shūshu', 林美: 'Lín Měi', 新月家居: 'Xīnyuè Jiājū', 老张面馆: 'Lǎo Zhāng Miànguǎn',
  上海: 'Shànghǎi', 北京: 'Běijīng', 杭州: 'Hángzhōu', 苏州: 'Sūzhōu', 宁波: 'Níngbō', 厦门: 'Xiàmén', 成都: 'Chéngdū', 哈尔滨: "Hā'ěrbīn",
  芝加哥: 'Zhījiāgē', 浦东: 'Pǔdōng', 虹口: 'Hóngkǒu', 外滩: 'Wàitān', 西湖: 'Xī Hú', 长城: 'Chángchéng', 故宫: 'Gùgōng', 南京: 'Nánjīng', 西安: "Xī'ān",
  广州: 'Guǎngzhōu', 深圳: 'Shēnzhèn', 美国: 'Měiguó', 法国: 'Fǎguó', 巴黎: 'Bālí', 英国: 'Yīngguó', 英语: 'Yīngyǔ', 同济大学: 'Tóngjì Dàxué', 旁白: 'pángbái', 春节: 'Chūnjié', 微信: 'Wēixìn', 支付宝: 'Zhīfùbǎo',
  中国: 'Zhōngguó', 中文: 'Zhōngwén', 英文: 'Yīngwén', 汉语: 'Hànyǔ', 法语: 'Fǎyǔ', 日语: 'Rìyǔ', 日本: 'Rìběn', 韩国: 'Hánguó', 德国: 'Déguó', 亚洲: 'Yàzhōu', 欧洲: 'Ōuzhōu', 四川: 'Sìchuān', 云南: 'Yúnnán', 东京: 'Dōngjīng', 纽约: 'Niǔyuē', 广东: 'Guǎngdōng', 台湾: 'Táiwān', 香港: 'Xiānggǎng', 重庆: 'Chóngqìng', 长江: 'Chángjiāng', 黄河: 'Huánghé', 黄浦江: 'Huángpǔ Jiāng', 淮海路: 'Huáihǎi Lù', 南京路: 'Nánjīng Lù', 人民广场: 'Rénmín Guǎngchǎng', 陆家嘴: 'Lùjiāzuǐ', 端午节: 'Duānwǔjié', 中秋节: 'Zhōngqiūjié', 国庆节: 'Guóqìngjié',
}

/** strip the syllabus's sense digits and optional brackets: 会1→会, 有（一）点儿→有点儿, 没（有）→没有 */
export function surface(w) {
  return w.replace(/[0-9]+$/, '').replace(/[（(].*?[）)]/g, m => ({ '（一）': '一', '（有）': '有', '（候）': '候' }[m] ?? ''))
}
export const variants = w => {
  const b = w.replace(/[0-9]+$/, '')
  return [...new Set([b.replace(/[（(](.*?)[）)]/g, '$1'), b.replace(/[（(].*?[）)]/g, '')])]
}

export function loadSyllabus() {
  const words = []
  for (const l of [1, 2, 3, 4]) {
    const seen = new Set()
    for (const raw of read(`syllabus/words-${l}.txt`).split('\n').map(s => s.trim()).filter(Boolean)) {
      if (seen.has(raw)) continue
      seen.add(raw); words.push({ raw, level: l, text: surface(raw) })
    }
  }
  return words
}

const MARKS = { ā: 'a1', á: 'a2', ǎ: 'a3', à: 'a4', ē: 'e1', é: 'e2', ě: 'e3', è: 'e4', ī: 'i1', í: 'i2', ǐ: 'i3', ì: 'i4', ō: 'o1', ó: 'o2', ǒ: 'o3', ò: 'o4', ū: 'u1', ú: 'u2', ǔ: 'u3', ù: 'u4', ǖ: 'ü1', ǘ: 'ü2', ǚ: 'ü3', ǜ: 'ü4', ń: 'n2', ň: 'n3', ǹ: 'n4' }
export const plain = p => [...p.toLowerCase()].map(c => MARKS[c]?.[0] ?? c).join('').replace(/[^a-zü]/g, '')
export const tonesOf = p => { // tone per syllable, only when syllables are space separated
  return p.trim().split(/\s+/).map(s => { for (const c of s.toLowerCase()) if (MARKS[c]) return +MARKS[c][1]; return 5 })
}
export const norm = p => p.toLowerCase().replace(/[\s'’\-·]/g, '')

export class Lang {
  constructor(extra = {}) {
    this.dict = JSON.parse(read('data-src/complete.json'))
    this.byWord = new Map()
    for (const e of this.dict) this.byWord.set(e.simplified, e)
    this.words = new Map() // word → cost
    for (const e of this.dict) this.words.set(e.simplified, 1 + Math.min(e.frequency || 60000, 60000) / 200000)
    for (const w of loadSyllabus()) for (const v of variants(w.raw)) this.words.set(v, 1)
    for (const n of Object.keys(NAMES)) this.words.set(n, 0.5)
    this.ctx = fs.readdirSync(path.join(ROOT, 'content/readings')).flatMap(f => read('content/readings/' + f).split('\n')).map(l => l.split('|').map(s => s.trim())).filter(l => l.length === 3)
    this.py = new Map() // multi-char reading overrides
    for (const [k, v] of Object.entries(NAMES)) this.py.set(k, v)
    for (const [k, v] of Object.entries({ 点儿: 'diǎnr', 好好儿: 'hǎohāor', 天天: 'tiāntiān', 哪个: 'nǎge', 这个: 'zhège', 那个: 'nàge', 女人: 'nǚrén' })) this.py.set(k, v)
    this.words.set('点儿', 1); this.words.set('好好儿', 1); this.words.set('天天', 1)
    for (const [k, v] of Object.entries(extra)) if ([...k].length > 1) { this.py.set(k, v); if (!this.words.has(k)) this.words.set(k, 1) }
    for (const k of ['老外', '室友', '学姐', '学长', '爆米花', '泡面', '外卖员', '拜拜']) if (!this.words.has(k)) this.words.set(k, 1)
    for (const w of ['过头', '就是说']) this.words.delete(w)
    // words the greedy lexicon glues together wrongly in running text
    for (const w of ['多种', '个人', '上来', '天下', '中的', '还给', '有时', '开花', '上学', '好听']) if (!['上来', '有时', '开花', '上学', '好听'].includes(w)) this.words.delete(w)
  }
  segment(text) {
    const c = [...text], n = c.length, best = Array(n + 1).fill(Infinity), prev = Array(n + 1).fill(0)
    best[0] = 0
    for (let i = 0; i < n; i++) {
      if (best[i] === Infinity) continue
      if (!HAN.test(c[i])) { // run of non-Han
        let j = i + 1
        if (/[A-Za-z0-9.%]/.test(c[i])) while (j < n && /[A-Za-z0-9.:%]/.test(c[j])) j++
        if (best[i] < best[j]) { best[j] = best[i]; prev[j] = i }
        continue
      }
      for (let L = 1; L <= 8 && i + L <= n; L++) {
        const w = c.slice(i, i + L).join('')
        const cost = this.words.get(w) ?? (L === 1 ? 2 : null)
        if (cost == null) continue
        if (best[i] + cost < best[i + L]) { best[i + L] = best[i] + cost; prev[i + L] = i }
      }
    }
    const out = []
    for (let j = n; j > 0; j = prev[j]) out.unshift(c.slice(prev[j], j).join(''))
    return out
  }
  /** → [[token, pinyin?], …]; force = {word: pinyin} applies to this sentence only */
  tokens(text, force = {}) {
    const chars = [...text]
    const arr = pinyin(text, { type: 'array', toneSandhi: false })
    const syl = arr.length === chars.length ? arr : null
    let i = 0
    for (const [frag, c, p] of this.ctx) if (text.includes(frag)) { if ([...c].length > 1 || !syl) force = { ...force, [c]: p }; else syl[[...text.slice(0, text.indexOf(frag) + frag.indexOf(c))].length] = p }
    const pinned = new Set(this.ctx.filter(([f, c]) => text.includes(f) && [...c].length === 1).map(([f, c]) => [...text.slice(0, text.indexOf(f) + f.indexOf(c))].length))
    let before = ''
    const out = this.segment(text).map(w => { const r = one.call(this, w); before = w; return r })
    // doubled verbs: the second syllable is light (看看 kànkan)
    for (let k = 0; k < out.length; k++) { const [w, p] = out[k]; if (!DOUBLE.has([...w][0])) continue; if ([...w].length === 1 && out[k + 1]?.[0] === w) { out.splice(k, 2, [w + w, p + bare(p)]) } else if ([...w].length === 2 && w[0] === w[1]) { const h = p.replace(/[\s']/g, ''); out[k] = [w, h.slice(0, h.length / 2) + bare(h.slice(h.length / 2))] } }
    return out
    function one(w) {
      const L = [...w].length, start = i; i += L
      if (!HAN.test(w)) return [w]
      if (L === 1 && pinned.has(start)) return [w, syl[start]]
      if (force[w]) return [w, force[w]]
      if (this.py.has(w)) return [w, this.py.get(w)]
      const free = !HAN.test(before) || FREE.test(before)
      if (w === '得') return [w, free ? 'děi' : 'de']
      if (w === '过' && !free) return [w, 'guo']
      if (w === '着' && !free) return [w, chars[start + 1] === '急' ? 'zháo' : 'zhe']
      if (w === '了' && !/[不得]/.test(chars[start - 1] ?? '') && !/^一了百了/.test(chars.slice(start - 1, start + 3).join('')) && !/一了百了$/.test(chars.slice(start - 3, start + 1).join(''))) return [w, 'le']
      let p = syl ? syl.slice(start, start + L) : pinyin(w, { type: 'array', toneSandhi: false })
      // use pinyin-pro in context, fix the frequent polyphones it gets wrong
      p = p.map((s, k) => fixChar(chars, start + k, s))
      if (L > 1) { // dictionary knows the neutral tones pinyin-pro spells out in full
        const j = plain(joinSyl(p)), fs = (this.byWord.get(w)?.forms ?? []).map(f => f.transcriptions.pinyin).filter(x => plain(x).replace(/er$/, 'r') === j.replace(/er$/, 'r') && x[0] === x[0].toLowerCase())
        if (fs.length) { const f = fs.find(x => norm(x) === norm(joinSyl(p))) && !fs.some(x => tonesOf(x).includes(5)) ? joinSyl(p) : joinSyl((fs.find(x => tonesOf(x).includes(5)) ?? fs[0]).split(' ')); return [w, w.endsWith('儿') && L > 2 || /^[哪那这]儿$/.test(w) ? f.replace(/'?[eé]r$/, 'r') : f] }
      }
      return [w, joinSyl(p)]
    }
  }
}
const DOUBLE = new Set('看试听说想等走问找尝聊谈用写读坐玩学笑穿洗逛猜算查帮练讲转歇摸闻停数动量翻教')
const bare = p => [...p].map(c => MARKS[c]?.[0] ?? c).join('')
const FREE = /^([我你您他她它咱]们?|大家|谁|林安|陈雨欣|雨欣|王浩|苏菲|刘杰|李老师|张阿姨|周经理|陈叔叔|还|也|都|就|总|又|再|不|没|没有|要|想|会|能|可以|今天|明天|昨天|现在|以后|可能|正在|在|应该|需要|所以|但是|可是|那|一定)$/
export function joinSyl(p) {
  let out = ''
  for (const s of p) { if (s === 'r' || s === 'er' && out && false) out += 'r'; else out += out && /^[aāáǎàoōóǒòeēéěè]/.test(s) ? "'" + s : s }
  return out
}
function fixChar(chars, i, s) {
  const c = chars[i], p = chars[i - 1] ?? '', n = chars[i + 1] ?? ''
  if (c === '儿' && p && '点哪那这会玩块面孩事'.includes(p) && !HAN_NEXT_ER.has(p + c + n)) return 'r'
  if (c === '长' && /[得大高]/.test(n) && s === 'cháng' && !/[很太多]/.test(p)) return 'zhǎng'
  if (c === '地' && s === 'dì' && /[慢快高地]/.test(p) && HAN.test(n) && p === chars[i - 2]) return 'de'
  return s
}
const HAN_NEXT_ER = new Set()
