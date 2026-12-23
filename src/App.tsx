import { Suspense, lazy, useEffect, useState, type ComponentType } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { addTime, setKv } from './lib/db'
import { syncNow } from './lib/sync'
import { activity } from './lib/audio'
import { bootSettings, callHelp, helping, pledged, t, useSettings } from './lib/store'
import { WordSheet } from './ui/Zh'
import { Empty, Loading, Page } from './ui/ui'
import Today from './pages/Today'
import Learn, { StepPage, UnitPage } from './pages/Learn'
import Practice, { Cards, Decks, Drill, Mistakes, Review, SpeakPage, WritePage } from './pages/Practice'
const L = <M,>(f: () => Promise<M>, k: keyof M) => lazy<ComponentType<any>>(async () => ({ default: (await f())[k] as any }))
const im = () => import('./pages/Immerse'), li = () => import('./pages/Library'), so = () => import('./pages/Sound'), te = () => import('./pages/Tests'), sh = () => import('./pages/Shanghai'), se = () => import('./pages/Settings'), st = () => import('./pages/Stats')
const Immerse = L(im, 'default'), ReadUnit = L(im, 'ReadUnit'), ItemPage = L(im, 'ItemPage'), Reading = L(im, 'Reading'), Listening = L(im, 'Listening'), LibList = L(im, 'LibList'), TalkList = L(im, 'TalkList'), Talk = L(im, 'Talk'), Pledge = L(im, 'Pledge')
const Library = L(li, 'default'), Search = L(li, 'Search'), GrammarList = L(li, 'GrammarList'), Compare = L(li, 'Compare'), GrammarPage = L(li, 'GrammarPage'), Words = L(li, 'Words'), CharPage = L(li, 'CharPage'), Radicals = L(li, 'Radicals'), Notes = L(li, 'Notes'), Storyline = L(li, 'Storyline')
const Sound = L(so, 'default'), Pair = L(so, 'Pair'), Ear = L(so, 'Ear'), Say = L(so, 'Say'), Placement = L(te, 'Placement'), Exams = L(te, 'Exams'), ExamPage = L(te, 'ExamPage'), Shanghai = L(sh, 'Shanghai'), MissionPage = L(sh, 'MissionPage')
const Settings = L(se, 'default'), Install = L(se, 'Install'), About = L(se, 'About'), Stats = L(st, 'default'), MonthReport = L(st, 'MonthReport'), Certificate = L(st, 'Certificate'), Departure = lazy(() => import('./pages/Departure')), Tutor = lazy(() => import('./pages/Tutor'))
export function route(hash: string) { const [p, q = ''] = hash.replace(/^#\/?/, '').split('?'); return { p: p.split('/').map(x => { try { return decodeURIComponent(x) } catch { return x } }), q: new URLSearchParams(q) } }
function View({ p: [a, b, c], q }: ReturnType<typeof route>) {
  switch (a) {
    case '': return <Today />
    case 'learn': return <Learn />; case 'unit': return c ? <StepPage id={b} step={c} /> : <UnitPage id={b} />
    case 'practice': return <Practice />; case 'drill': return <Drill k={b} />; case 'review': return <Review min={+(q.get('min') ?? 10)} />; case 'decks': return <Decks />; case 'cards': return <Cards id={b} />; case 'mistakes': return <Mistakes go={q.get('go') === '1'} />; case 'speak': return <SpeakPage />; case 'write': return <WritePage w={b} due={q.get('due') === '1'} />
    case 'immerse': return <Immerse />; case 'listen': return <ReadUnit id={b} listen />; case 'read': return <ReadUnit id={b} />; case 'item': return <ItemPage id={b} listen={q.get('listen') === '1'} />; case 'reading': return <Reading />; case 'listening': return <Listening />; case 'business': return <LibList kind="business" />; case 'lib': return <LibList kind="culture" />; case 'talk': return b ? <Talk id={b} /> : <TalkList />; case 'pledge': return <Pledge />; case 'shanghai': return <Shanghai />; case 'mission': return <MissionPage id={b} step={c} />
    case 'library': return <Library />; case 'search': return <Search />; case 'grammar': return b ? <GrammarPage id={b} /> : <GrammarList />; case 'compare': return <Compare />; case 'words': return <Words />; case 'char': return <CharPage c={b} />; case 'radicals': return <Radicals />; case 'notes': return <Notes />; case 'storyline': return <Storyline />
    case 'sound': return <Sound />; case 'pair': return <Pair k={b} />; case 'ear': return <Ear kind={b} />; case 'say': return <Say w={b} />
    case 'placement': return <Placement />; case 'exams': return <Exams />; case 'exam': return <ExamPage id={b} />
    case 'settings': return <Settings />; case 'install': return <Install />; case 'about': return <About />; case 'stats': return <Stats />; case 'report': return <MonthReport m={b} />; case 'certificate': return <Certificate l={+b} />; case 'departure': return <Departure />; case 'tutor': return <Tutor />
  }
  return <Page en="Not found" zh="没有找到" up="#/"><Empty en="There's nothing at this address." zh="这个地址没有内容。"><a className="btn go" href="#/">{t('Go to today', '回到今日')}</a></Empty></Page>
}
const TABS: [string, string, string, string, string[]][] = [['', '今', 'Today', '今日', ['', 'settings', 'stats', 'departure', 'tutor', 'placement', 'install', 'about', 'report', 'certificate', 'pledge']], ['learn', '学', 'Learn', '学习', ['learn', 'unit']], ['practice', '练', 'Practice', '练习', ['practice', 'drill', 'review', 'decks', 'cards', 'mistakes', 'speak', 'write', 'sound', 'pair', 'ear', 'say', 'exams', 'exam']], ['immerse', '沉', 'Immerse', '沉浸', ['immerse', 'listen', 'read', 'item', 'reading', 'listening', 'business', 'lib', 'talk', 'shanghai', 'mission']], ['library', '库', 'Library', '资料库', ['library', 'search', 'grammar', 'compare', 'words', 'char', 'radicals', 'notes', 'storyline']]]
const RESUME = ['unit', 'read', 'listen', 'item', 'talk', 'mission']
export default function App() {
  useSettings(); const [h, sh] = useState(location.hash), r = route(h)
  useEffect(() => { const f = () => sh(location.hash); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  useEffect(() => { if (RESUME.includes(r.p[0]) && r.p[1]) { const k = setTimeout(() => setKv('last', { href: h, title: document.title.replace(' · 知行', '') }), 4000); return () => clearTimeout(k) } }, [h])
  useEffect(() => { // study time: counts only while the page is visible and touched within the last 90 seconds
    let last = Date.now(), act = Date.now(); const poke = () => { act = Date.now() }, evs = ['pointerdown', 'keydown', 'scroll'] as const; evs.forEach(e => addEventListener(e, poke, { passive: true, capture: true }));
    const iv = setInterval(() => { const n = Date.now(), d = (n - last) / 1000; last = n; if (!document.hidden && n - Math.max(act, activity.at) < 90_000 && d < 30) addTime(Math.round(d)) }, 10_000)
    const sync = () => { if (navigator.onLine) syncNow().then(r => r?.down ? bootSettings() : undefined).catch(() => { }) }, vis = () => { if (document.hidden) sync(); else last = Date.now() }; sync(); const s = setInterval(sync, 300_000); document.addEventListener('visibilitychange', vis); addEventListener('online', sync)
    return () => { clearInterval(iv); clearInterval(s); evs.forEach(e => removeEventListener(e, poke, true)); document.removeEventListener('visibilitychange', vis); removeEventListener('online', sync) }
  }, [])
  const { needRefresh: [need], updateServiceWorker } = useRegisterSW()
  return <div className="shell"><a className="sr-only focus:not-sr-only" href="#main" onClick={e => { e.preventDefault(); document.querySelector<HTMLElement>('main')?.focus() }}>{t('Skip to content', '跳到内容')}</a><nav className="tabs" aria-label={t('Main', '主导航')}><span className="mark" aria-hidden>知行</span>{TABS.map(([k, g, en, zh, own]) => <a key={k} href={'#/' + k} aria-current={own.includes(r.p[0]) ? 'page' : undefined}><b lang="zh" aria-hidden>{g}</b><span>{t(en, zh)}</span></a>)}</nav>
    <Suspense fallback={<Loading />}><View key={h} {...r} /></Suspense><WordSheet />
    {pledged() && !helping() && <button className="btn fixed right-3 z-40 !bg-goldbg" style={{ bottom: 'calc(var(--nav) + env(safe-area-inset-bottom) + .75rem)' }} onClick={callHelp}>帮帮我</button>}
    {need && <div className="card fixed inset-x-3 top-3 z-50 mx-auto flex max-w-md items-center gap-3 p-3 shadow-lg" role="status"><span className="flex-1 pl-1">{t('A new version is ready. Your progress stays.', '有新版本，进度会保留。')}</span><button className="btn sm go" onClick={() => updateServiceWorker(true)}>{t('Update', '更新')}</button></div>}</div>
}
