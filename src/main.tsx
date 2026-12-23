import { Component, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { boot } from './lib/content'
import { bootSettings, t } from './lib/store'
import { bootAudio } from './lib/audio'
import { refreshKnown } from './ui/Zh'
class Guard extends Component<{ children: ReactNode }, { e?: Error }> { state: { e?: Error } = {}; static getDerivedStateFromError(e: Error) { return { e } } render() { return this.state.e ? <div className="page"><h1 className="mb-2 mt-10 text-2xl">{t('This screen crashed', '页面出错了')}</h1><p className="muted mb-4">{t('Your saved progress isn’t affected.', '已保存的进度不受影响。')} {this.state.e.message}</p><a className="btn go" href="#/" onClick={() => setTimeout(() => location.reload(), 50)}>{t('Back to today', '回到今日')}</a></div> : this.props.children } }
navigator.storage?.persist?.() // ask once at start: without it iOS and Chrome may clear progress when space runs short
const root = createRoot(document.getElementById('root')!)
Promise.all([bootSettings(), boot(), bootAudio()]).then(refreshKnown).then(() => root.render(<Guard><App /></Guard>), (e: Error) => root.render(<div className="page"><h1 className="mb-2 mt-10 text-2xl">知行 couldn’t start</h1><p className="mb-4">The lesson files didn’t load. Connect to the internet once so they can be stored. ({e.message})</p><button className="btn go" onClick={() => location.reload()}>Try again</button></div>))
