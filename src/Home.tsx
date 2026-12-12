import { useState, type Dispatch, type SetStateAction } from 'react'
import { ArrowLeft, ArrowUpLeft, BookOpen, Check, Clock3, CodeXml, Earth, Languages,
  Layers3, Notebook, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react'
import { fa, when } from './format'
import { nameError, removeDeck } from './library'
import { samples, sampleDeck } from './samples'
import { Confirm, deckLink, Dialog } from './shared'
import type { Deck, StudyData } from './model'

interface HomeProps {
  data: StudyData
  setData: Dispatch<SetStateAction<StudyData>>
  now: number
}

const covers = [Languages, CodeXml, Earth, BookOpen, Notebook, Layers3]

function DeckCover({ index }: { index: number }) {
  const Icon = covers[index % covers.length]
  return <span className={'cover color-' + index % 6}><Icon /></span>
}

function DeckForm({ decks, deck, save, close }: {
  decks: Deck[]
  deck: Deck | null
  save: (deck: Deck) => void
  close: () => void
}) {
  const [name, setName] = useState(deck?.name ?? '')
  const [error, setError] = useState('')
  return <Dialog title={deck ? 'ویرایش مجموعه' : 'مجموعهٔ جدید'} close={close}>
    <form onSubmit={e => {
      e.preventDefault()
      const message = nameError(decks, name, deck?.id)
      if (message) return setError(message)
      save({ id: deck?.id ?? crypto.randomUUID(), name: name.trim() })
    }}>
      <label htmlFor="deck-name">نام مجموعه</label>
      <input id="deck-name" dir="auto" autoFocus value={name} placeholder="مثلاً زبان انگلیسی"
        onChange={e => { setName(e.target.value); setError('') }} />
      {error && <p className="bad" role="alert">{error}</p>}
      <div className="actions">
        <button type="button" className="button secondary" onClick={close}>انصراف</button>
        <button className="button primary">{deck ? 'ذخیرهٔ تغییرات' : 'ساخت مجموعه'}</button>
      </div>
    </form>
  </Dialog>
}

export function Home({ data, setData, now }: HomeProps) {
  const { decks, cards, session } = data
  const [editing, setEditing] = useState<Deck | null | undefined>()
  const [deleting, setDeleting] = useState<Deck | null>(null)
  const [showSamples, setShowSamples] = useState(false)
  const [sample, setSample] = useState<number | null>(null)

  const due = cards.filter(c => c.dueAt <= now).length
  const nearest = cards.reduce((first, c) => Math.min(first, c.dueAt), Infinity)
  const pending = decks.find(d => d.id === session?.deckId)
  const empty = decks.length === 0

  function save(deck: Deck) {
    setData(prev => ({ ...prev, decks: editing
      ? prev.decks.map(d => d.id === deck.id ? deck : d)
      : [...prev.decks, deck] }))
    setEditing(undefined)
    if (!editing) window.location.hash = deckLink(deck.id)
  }

  function addSample(index: number) {
    const example = sampleDeck(index)
    setData(prev => ({
      ...prev, decks: [...prev.decks, ...example.decks], cards: [...prev.cards, ...example.cards],
    }))
    setSample(null)
    setShowSamples(false)
    window.location.hash = deckLink(example.decks[0].id)
  }

  return <>
    <section className="hero">
      <div className="hero-copy">
        <span className="eyebrow"><Sparkles size={18} /> {empty ? 'جعبهٔ لایتنر' : 'مرور امروز'}</span>
        {empty ? <>
          <h1>از یک مجموعه شروع کن</h1>
          <p>سؤال و جواب را بنویس. ورق زمان مرور هر کارت را حساب می‌کند.</p>
          <button className="button sunshine" onClick={() => setEditing(null)}><Plus /> ساخت مجموعه</button>
        </> : pending && session ? <>
          <h1>مرورت را ادامه بده</h1>
          <p>{fa(session.remaining.length)} کارت از مجموعهٔ «{pending.name}» باقی مانده.</p>
          <a className="button sunshine" href="#study">ادامهٔ جلسه <ArrowLeft /></a>
        </> : cards.length === 0 ? <>
          <h1>وقت ساختن اولین کارت است</h1>
          <p>یک سؤال و جواب کوتاه به مجموعه‌ات اضافه کن.</p>
          <a className="button sunshine" href={deckLink(decks[0].id)}>رفتن به مجموعه <ArrowLeft /></a>
        </> : <>
          <h1>{due ? fa(due) + ' کارت آمادهٔ مرور' : 'مرورهایت به‌روز است'}</h1>
          <p>{due ? 'از بین ' + fa(cards.length) + ' کارت در ' + fa(decks.length) + ' مجموعه' : 'نزدیک‌ترین مرور در ' + when(nearest)}</p>
          <a className="button sunshine" href={due ? '#study' : '#cards'}>
            {due ? 'شروع مطالعه' : 'دیدن همهٔ کارت‌ها'} <ArrowLeft />
          </a>
        </>}
      </div>
      <img className="hero-art" alt="" src="./review.svg" />
    </section>

    {!empty && <>
      <div className="section-title">
        <h2>مجموعه‌های من <span className="count">{fa(decks.length)}</span></h2>
        <button className="button primary" onClick={() => setEditing(null)}><Plus /> مجموعهٔ جدید</button>
      </div>
      <div className="decks">
        {decks.map((deck, i) => {
          const items = cards.filter(c => c.deckId === deck.id)
          const ready = items.filter(c => c.dueAt <= now).length
          const index = samples.findIndex(s => s.name === deck.name)
          return <article className="deck panel" key={deck.id}>
            <div className="row">
              <DeckCover index={index < 0 ? i + samples.length : index} />
              <div className="row tools">
                <button className="icon-btn" aria-label={'ویرایش ' + deck.name} onClick={() => setEditing(deck)}><Pencil /></button>
                <button className="icon-btn delete" aria-label={'حذف ' + deck.name} onClick={() => setDeleting(deck)}><Trash2 /></button>
              </div>
            </div>
            <h3><a className="stretch" href={deckLink(deck.id)}>{deck.name}</a></h3>
            <div className="deck-foot">
              <span><Layers3 /> {fa(items.length)} کارت</span>
              <span className={ready ? 'good' : ''}><Clock3 /> {fa(ready)} آمادهٔ مرور</span>
              <ArrowUpLeft className="go" />
            </div>
          </article>
        })}
      </div>
    </>}
    {empty || showSamples ? <>
      <div className="section-title">
        <h2>مجموعه‌های نمونه</h2>
        {empty ? <span className="muted hint">یکی را انتخاب کن تا کارت‌هایش را ببینی.</span>
          : <button className="text-btn" onClick={() => setShowSamples(false)}>بستن نمونه‌ها</button>}
      </div>
      <div className="decks">
        {samples.map((s, i) => {
          const existing = decks.find(d => d.name === s.name)
          return <article key={s.name} className="deck panel sample">
            <div className="row">
              <DeckCover index={i} />
              <span className="muted"><Layers3 size={16} /> {fa(s.pairs.length)} کارت</span>
            </div>
            <h3>{s.name}</h3>
            <button className="text-btn stretch" onClick={() => {
              if (existing) window.location.hash = deckLink(existing.id)
              else setSample(i)
            }}>{existing ? 'رفتن به مجموعه' : 'دیدن نمونه'} <ArrowLeft /></button>
          </article>
        })}
      </div>
    </> : <button className="text-btn sample-link" onClick={() => setShowSamples(true)}>دیدن مجموعه‌های نمونه</button>}

    {editing !== undefined && <DeckForm deck={editing} decks={decks} save={save} close={() => setEditing(undefined)} />}
    {deleting && <Confirm title="حذف مجموعه" cancel={() => setDeleting(null)} accept={() => {
      setData(prev => removeDeck(prev, deleting.id))
      setDeleting(null)
    }}>مجموعهٔ «{deleting.name}» با تمام کارت‌ها و جلسهٔ نیمه‌تمامش حذف شود؟</Confirm>}
    {sample !== null && <Dialog title={samples[sample].name} close={() => setSample(null)}>
      <div className="preview-list">
        {samples[sample].pairs.map(([q, a]) => <div key={q}><strong dir="auto">{q}</strong><p dir="auto">{a}</p></div>)}
      </div>
      <div className="actions"><button className="button primary" onClick={() => addSample(sample)}>
        <Check /> افزودن به مجموعه‌ها
      </button></div>
    </Dialog>}
  </>
}
