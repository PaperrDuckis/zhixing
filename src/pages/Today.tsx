import { useEffect } from 'react'
import { byDay, db, getKv } from '../lib/db'
import { C } from '../lib/content'
import { coverage, skillMap, streak, todaysPlan, weakest, type Profile } from '../lib/study'
import { t, useLive, useSettings, set, pledged } from '../lib/store'
import { SKILL_NAME } from '../lib/srs'
import { DAY, HAN, dayAgo, fmtMin, today } from '../lib/util'
import { Bar, H, IconBtn, Icon, Row } from '../ui/ui'
import { Speak, Zh, lookUp } from '../ui/Zh'
import { Lines } from '../ui/Hand'
export const GOALS = [5, 10, 15, 30, 45, 60, 90]
export default function Today() {
  const s = useSettings()
  const d = useLive(async () => {
    const [plan, time, profile, st, weak, map, leave, last] = await Promise.all([getKv<any>('today', null), db.time.toArray(), getKv<Profile | null>('profile', null), streak(), weakest(), skillMap(), getKv<string>('departure', ''), getKv<{ href: string; title: string } | null>('last', null)])
    const tm = byDay(time), now = Date.now(), due = await db.cards.where('due').below(now).count()
    return { plan, sec: tm.get(today()) ?? 0, week: Array.from({ length: 7 }, (_, i) => tm.get(dayAgo(6 - i)) ?? 0), profile, st, weak, cov: coverage(map), n: map.size, leave, last, due }
  }, [s.goal, s.path], null as any)
  const fresh = d?.plan?.day === today() && d.plan.min === s.goal && d.plan.path === s.path
  useEffect(() => { if (d && !fresh) todaysPlan() }, [d, fresh])
  if (!d?.plan) return null
  const h = new Date().getHours(), hi = h < 5 ? ['夜深了', 'Up late'] : h < 11 ? ['早上好', 'Good morning'] : h < 13 ? ['中午好', 'Good day'] : h < 18 ? ['下午好', 'Good afternoon'] : ['晚上好', 'Good evening']
  const next = d.plan.blocks.find((b: any) => !d.plan.done.includes(b.kind)), lv = Math.max(1, Math.min(4, d.profile?.levels.rec ?? 1)), pool = C.words.filter(w => w.l === lv && [...w.w].every(c => HAN.test(c))), w = pool[Math.floor(Date.now() / DAY) % Math.max(1, pool.length)]
  const days = d.leave ? Math.ceil((+new Date(d.leave + 'T00:00') - Date.now()) / DAY) : 0
  return <main id="main" tabIndex={-1} className="page wide">
    <header className="mb-6 flex items-start justify-between gap-2"><div><h1 className="text-[2.1rem]" lang="zh" style={{ fontFamily: 'var(--zhserif)' }}>{hi[0]}{s.name ? `，${s.name}` : ''}</h1><p className="muted">{t(hi[1] + '. ', '')}{fmtMin(d.sec)} / {s.goal} min{s.game && d.st > 0 ? t(` · ${d.st}-day streak`, ` · 连续 ${d.st} 天`) : ''}{days > 0 ? t(` · ${days} days to Shanghai`, ` · 离上海还有 ${days} 天`) : ''}</p></div><div className="flex"><a className="icon" href="#/search" aria-label={t('Search', '搜索')}><Icon n="search" /></a><a className="icon" href="#/settings" aria-label={t('Settings', '设置')}><Icon n="gear" /></a></div></header>
    {pledged() && <a href="#/pledge" className="mb-5 block rounded-xl bg-goldbg px-4 py-3">只说中文！{t('', '语言誓约进行中')}</a>}
    <div className="grid gap-x-8 lg:grid-cols-[3fr_2fr]"><div>
      {!d.profile && <section className="card mb-6 p-5"><h2 className="text-xl">{t('Find out what you still know', '先测测你的水平')}</h2><p className="muted mt-1 mb-4">{t('A 10–15 minute check of nine separate skills. It sets your starting unit and turns the words you still remember into reviews, so you skip what you don’t need.', '分九项测试，约十到十五分钟。结果决定起点，并把你还记得的词放进复习。')}</p><a className="btn go" href="#/placement">{t('Start the check', '开始测试')}</a></section>}
      <section><div className="mb-2 flex items-center justify-between"><h2 className="text-xl">{t('Today’s session', '今日学习')}</h2><label className="small muted flex items-center gap-1">{t('Daily goal', '每日目标')}<select className="rounded-lg border border-line bg-card px-2 py-1.5 text-ink" value={GOALS.includes(s.goal) ? s.goal : 'c'} onChange={e => { const v = e.target.value === 'c' ? +(prompt(t('Minutes per day', '每天几分钟'), '40') ?? 0) : +e.target.value; if (v >= 3 && v <= 600) set({ goal: v }) }}>{GOALS.map(g => <option key={g} value={g}>{g} min</option>)}<option value="c">{GOALS.includes(s.goal) ? t('Custom…', '自定义…') : `${s.goal} min`}</option></select></label></div>
        <div className="card rows">{d.plan.blocks.map((b: any) => { const ok = d.plan.done.includes(b.kind); return <Row key={b.kind} href={b.href} title={<span className={ok ? 'muted' : ''}>{t(...(b.title as [string, string]))}</span>} sub={t(...(b.note as [string, string]))} lead={<span className={'grid h-7 w-7 flex-none place-items-center rounded-full border-2 ' + (ok ? 'border-jade bg-jade text-bg' : b === next ? 'border-jade' : 'border-line')}>{ok && <Icon n="check" s={16} />}</span>} right={<span className="small muted">{b.min} min</span>} /> })}</div>
        {next ? <a className="btn go mt-3 w-full" href={next.href}>{d.plan.done.length ? t('Continue', '继续') : t('Start', '开始')}</a> : <p className="mt-3 rounded-xl bg-sage px-4 py-3">{t('Today’s session is done. Anything more is a bonus.', '今天的任务完成了！')}</p>}
        {d.last && <a className="btn quiet mt-1 w-full" href={d.last.href}>{t('Pick up where you left off: ', '继续上次：')}{d.last.title}</a>}
      </section>
    </div><div>
      {w && <section className="mt-8 lg:mt-0"><button className="card flex w-full items-center gap-4 p-4 text-left" onClick={() => lookUp(w.w)}><span className="flex flex-none">{[...w.w].slice(0, 3).map((c, i) => <span key={i} className="grid-cell grid h-[4.6rem] w-[4.6rem] place-items-center" style={{ marginLeft: i ? -1.5 : 0 }}><Lines g={s.grid} /><span className="relative text-[2.9rem] leading-none" lang="zh" style={{ fontFamily: 'var(--zhserif)' }}>{c}</span></span>)}</span><span className="min-w-0"><span className="block text-jade">{w.py}</span><span className="block">{w.en}</span><span className="small muted">{t('Word of the day', '每日一词')}</span></span></button><div className="mt-2 flex items-start"><Speak text={w.zh} small /><p className="pt-1.5"><Zh tk={w.tk} cls="sm" /></p></div></section>}
      <H en="Where you stand" zh="目前水平" right={<a className="small text-jade" href="#/stats">{t('All statistics', '全部统计')}</a>} />
      <div className="card p-4">{d.cov.map((c: any) => <div key={c.l} className="mb-3 last:mb-0"><div className="small mb-1 flex justify-between"><span>HSK {c.l}</span><span className="muted">{t(`${c.by.rec} recognized · ${c.by.rcl} produced · ${c.n} total`, `认读 ${c.by.rec} · 会说 ${c.by.rcl} · 共 ${c.n}`)}</span></div><Bar v={c.by.rec / c.n} label={`HSK ${c.l}`} /><div className="mt-1"><Bar v={c.by.rcl / c.n} label={`HSK ${c.l} produced`} /></div></div>)}<p className="small muted mt-2">{t('Upper bar: words you recognize. Lower bar: words you can produce. Only counts words recalled reliably a week or more apart.', '上条：认读；下条：主动说出。只计算间隔一周以上仍记得的词。')}</p></div>
      {d.weak && <p className="small mt-3">{t('Weakest lately: ', '近期最弱：')}<b>{t(...SKILL_NAME[d.weak as string])}</b>. {t('Today’s plan gives it more time.', '今天的计划会多练它。')}</p>}
      <div className="card rows mt-6"><Row href="#/departure" title={t('Shanghai countdown', '出发倒计时')} sub={d.leave ? t(`Leaving ${d.leave}`, `${d.leave} 出发`) : t('Set your departure date for a schedule', '设置出发日期')} /><Row href="#/tutor" title={t('Tutor', '老师')} /><Row href="#/pledge" title={t('Language pledge', '语言誓约')} sub={t('Everything in Chinese for a set time', '限时全中文')} /></div>
    </div></div></main>
}
