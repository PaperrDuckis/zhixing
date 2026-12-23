// Print sentences of a unit / library file with generated pinyin, for proofreading. node tools/show.mjs h3-05
import fs from 'node:fs'; import path from 'node:path'
import { Lang, ROOT, HAN, variants } from './lang.mjs'
const id = process.argv[2], f = ['units', 'library', 'grammar', 'scenarios'].map(d => path.join(ROOT, 'content', d, id + '.txt')).find(fs.existsSync)
const raw = fs.readFileSync(f, 'utf8').split('\n'), extra = {}
let sec = ''; for (const l of raw) { if (l.startsWith('## ')) sec = l.slice(3).trim(); else if (sec === 'words' && l.includes('|')) { const [w, p] = l.split('|'); for (const v of variants(w)) extra[v] = p } }
const lang = new Lang(extra), seen = new Set(); sec = ''
for (const l of raw) { if (l.startsWith('#')) { sec = l; console.log(l); continue } for (const part of l.replace(/^[\w@>?+=-]+[!:]?\s/, '').split(/[|/]/)) { const s = part.trim(); if (!HAN.test(s) || seen.has(s) || [...s].length < 2 || sec === '## words' && part === l.split('|')[6]) continue; seen.add(s); console.log('  ' + s + '\n    ' + lang.tokens(s).map(t => t[1] ?? t[0]).join(' ')) } }
