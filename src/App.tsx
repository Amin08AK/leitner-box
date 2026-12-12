import { useEffect, useEffectEvent, useState } from 'react'
import { BookOpen, CalendarDays, Layers3, LayoutGrid, Settings2, X } from 'lucide-react'
import { Cards } from './Cards'
import { Home } from './Home'
import { Quiz } from './Quiz'
import { Settings } from './Settings'
import { StudyPage } from './StudyPage'
import { deckLink, Empty } from './shared'
import { loadData, saveData } from './storage'
import { useStudy } from './useStudy'

const navigation = [
  { path: 'home', title: 'مجموعه‌ها', icon: LayoutGrid },
  { path: 'cards', title: 'همهٔ کارت‌ها', icon: Layers3 },
  { path: 'study', title: 'مطالعه', icon: BookOpen },
  { path: 'settings', title: 'تنظیمات', icon: Settings2 },
]
const today = new Intl.DateTimeFormat('fa-IR', { weekday: 'long', month: 'long', day: 'numeric' })

export function App() {
  const [initial] = useState(loadData)
  const [data, setData] = useState(initial.data)
  const [warning, setWarning] = useState(initial.warning)
  const [hash, setHash] = useState(location.hash)
  const [, refresh] = useState(0)
  const study = useStudy(data, setData)
  const now = Date.now()
  const [path = '', id] = (hash.slice(1) || 'home').split('/')
  const active = path === 'deck' ? 'home' : path === 'quiz' ? 'study' : path
  const deck = data.decks.find(d => encodeURIComponent(d.id) === id)
  const cards = data.cards.filter(c => c.deckId === deck?.id)

  useEffect(() => {
    if (data === initial.data) return
    setWarning(saveData(data) ? '' : 'ذخیره در مرورگر ممکن نشد. از بخش تنظیمات فایل پشتیبان بگیر.')
  }, [data, initial])

  const navigate = useEffectEvent(() => {
    if (path === 'study' && study.result) study.clearResult()
    setHash(location.hash)
    window.scrollTo(0, 0)
  })

  useEffect(() => {
    function updateClock() { refresh(n => n + 1) }
    const timer = window.setInterval(updateClock, 1000)
    window.addEventListener('hashchange', navigate)
    window.addEventListener('focus', updateClock)
    return () => {
      clearInterval(timer)
      window.removeEventListener('hashchange', navigate)
      window.removeEventListener('focus', updateClock)
    }
  }, [])

  function page() {
    if (path === 'home') return <Home data={data} setData={setData} now={now} />
    if (path === 'cards' || (path === 'deck' && deck)) {
      return <Cards key={hash} deck={path === 'deck' ? deck : undefined} data={data} setData={setData} now={now} />
    }
    if (path === 'study') return <StudyPage data={data} study={study} deck={deck} now={now} />
    if (path === 'quiz' && deck && cards.length) {
      return <Quiz key={deck.id} deck={deck} cards={cards} onExit={() => { location.hash = deckLink(deck.id) }} />
    }
    if (path === 'settings') return <Settings data={data} setData={setData} clearResult={study.clearResult} />
    return <Empty icon={<Layers3 />} title="این صفحه در دسترس نیست"><a href="#home" className="text-btn">بازگشت به مجموعه‌ها</a></Empty>
  }

  return <>
    <header className="site-header">
      <div className="container header-content">
        <a href="#home" className="brand"><img alt="" src="./varagh.svg" />ورق</a>
        <nav aria-label="منوی اصلی">
          {navigation.map(({ path, title, icon: Icon }) =>
            <a key={path} href={'#' + path} aria-current={path === active ? 'page' : undefined}>
              <Icon /> {title}{path === 'study' && data.session && <i className="dot" />}
            </a>)}
        </nav>
        <div className="date"><CalendarDays /> {today.format(now)}</div>
      </div>
    </header>
    <main className="container">
      {warning && <div className="notice warn" role="alert">{warning}
        <button className="icon-btn" aria-label="بستن هشدار" onClick={() => setWarning('')}><X /></button>
      </div>}
      {data.session && path !== 'study' && <a className="notice" href="#study">
        {data.session.timed ? 'جلسهٔ زمان‌دار در جریان است. ' + study.seconds.toLocaleString('fa-IR') + ' ثانیه باقی مانده.' : 'یک جلسهٔ نیمه‌تمام داری.'}
        <strong>ادامهٔ مطالعه</strong>
      </a>}
      {study.result && path !== 'study' && data.decks.some(d => d.id === study.result?.deckId) &&
        <a className="notice" href="#study">جلسهٔ مطالعه تمام شد.<strong>دیدن نتیجه</strong></a>}
      {page()}
    </main>
  </>
}
