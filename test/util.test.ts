import { describe, expect, it } from 'vitest'
import { hash, plainPy, samePinyin, syllables } from '../src/lib/util'
import { clean, gradeText } from '../src/lib/grade'
import { hash as jobHash } from '../tools/audio-jobs.mjs'
import { sayOf, split, digits } from '../tools/say.mjs'
describe('pinyin', () => {
  it('splits syllables and reads tones', () => {
    const t = (p: string) => syllables(p).map(x => x.s + x.tone).join(' ')
    expect(t('nǐhǎo')).toBe('ni3 hao3'); expect(t("nǚ'ér")).toBe('nü3 er2'); expect(t('yīdiǎnr')).toBe('yi1 dianr3'); expect(t('péngyou')).toBe('peng2 you5'); expect(t("Xī'ān")).toBe('xi1 an1'); expect(t('shēngrì')).toBe('sheng1 ri4'); expect(t('zhōngguó')).toBe('zhong1 guo2'); expect(t('xuéxí')).toBe('xue2 xi2'); expect(plainPy('lǚyóu')).toBe('lüyou')
  })
  it('accepts marks, numbers and v, and tells tone slips from wrong syllables', () => {
    expect(samePinyin('nǐ hǎo', 'nǐhǎo')).toBe('yes'); expect(samePinyin('ni3hao3', 'nǐhǎo')).toBe('yes'); expect(samePinyin('ni2hao3', 'nǐhǎo')).toBe('tones'); expect(samePinyin('nihao', 'nǐhǎo')).toBe('tones'); expect(samePinyin('nv3', 'nǚ')).toBe('yes'); expect(samePinyin('li3hao3', 'nǐhǎo')).toBe('no'); expect(samePinyin('peng2you5', 'péngyou')).toBe('yes'); expect(samePinyin('peng2you', 'péngyou')).toBe('yes')
  })
})
describe('grading typed Chinese', () => {
  it('ignores punctuation, spaces and 儿', () => { expect(gradeText('我 已经吃了', ['我已经吃了。']).ok).toBe(true); expect(gradeText('便宜一点吧', ['便宜一点儿吧。']).ok).toBe(true); expect(gradeText('我有女', ['我有女儿']).ok).toBe(false) })
  it('names the kind of error', () => {
    expect(gradeText('我昨天去学校', ['我昨天去了学校']).cat).toBe('aspect'); expect(gradeText('我去昨天学校', ['我昨天去学校']).cat).toBe('order'); expect(gradeText('三本人', ['三个人']).cat).toBe('measure'); expect(gradeText('他跑的很快', ['他跑得很快']).cat).toBe('particle'); expect(gradeText('ni hao', ['你好']).note).toBe('pinyin'); expect(gradeText('', ['你好']).ok).toBe(false)
  })
  it('shows the nearest accepted answer', () => { expect(gradeText('太贵了，能便宜吗', ['这个多少钱？', '太贵了，能便宜一点儿吗？']).best).toContain('能便宜'); expect(clean('“你好！”')).toBe('你好') })
})
describe('speech text', () => {
  it('names clips the way the app asks for them', () => { for (const s of ['|你好', '林安|我要两个！', '|' + '长'.repeat(200)]) expect(jobHash(s)).toBe(hash(s)) })
  it('splits joined pinyin to one syllable per character', () => { expect(split('méiyǒu', 2)).toEqual(['mei2', 'you3']); expect(split('yīdiǎnr', 3)).toEqual(['yi1', 'dian3', 'r']); expect(split("nǚ'ér", 2)).toEqual(['nv3', 'er2']); expect(split('fānyì', 2)).toEqual(['fan1', 'yi4']); expect(split('dānrènwu', 3)).toEqual(['dan1', 'ren4', 'wu5']) })
  it('applies tone sandhi', () => {
    const s = (t: [string, string?][]) => sayOf(t).say.join(' ')
    expect(s([['你好', 'nǐhǎo']])).toBe('ni2 hao3'); expect(s([['不', 'bù'], ['是', 'shì']])).toBe('bu2 shi4'); expect(s([['不', 'bù'], ['好', 'hǎo']])).toBe('bu4 hao3'); expect(s([['一', 'yī'], ['个', 'gè']])).toBe('yi2 ge4'); expect(s([['一', 'yī'], ['杯', 'bēi']])).toBe('yi4 bei1'); expect(s([['星期一', 'xīngqīyī']])).toBe('xing1 qi1 yi1'); expect(s([['第一', 'dìyī'], ['天', 'tiān']])).toBe('di4 yi1 tian1'); expect(s([['我', 'wǒ'], ['很', 'hěn'], ['好', 'hǎo']])).toBe('wo2 hen2 hao3'); expect(s([['好', 'hǎo'], ['，'], ['我', 'wǒ']])).toBe('hao3 , wo3'); expect(s([['有点儿', 'yǒudiǎnr']])).toBe('you2 dianr3')
  })
  it('reads numbers', () => { expect(digits('11:45')).toBe('十一点四十五分'); expect(digits('30%')).toBe('百分之三十'); expect(digits('2026', '年')).toBe('二零二六'); expect(digits('119', '', '打')).toBe('幺幺九'); expect(digits('105', '个')).toBe('一百零五'); expect(digits('2500')).toBe('二千五百') })
})
