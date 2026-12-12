import { useState, type Dispatch, type SetStateAction } from 'react'
import { ArrowRight, BookOpen, FileQuestion, Layers3, Pencil, PenLine, Plus, Search, Trash2 } from 'lucide-react'
import { makeClozeCards, removeClozeBlank } from './cloze'
import { fa, when } from './format'
import { filterCards, newCard, replaceCards } from './library'
import { Confirm, deckLink, Dialog, Empty } from './shared'
import type { Deck, Flashcard, StudyData } from './model'

function CardForm({ deck, card, group, save, close }: {
  deck: Deck
  card: Flashcard | null
  group: Flashcard[]
  save: (cards: Flashcard[]) => void
  close: () => void
}) {
  const [cloze, setCloze] = useState(Boolean(card?.cloze))
  const [text, setText] = useState(card?.cloze?.text ?? '')
  const [question, setQuestion] = useState(card?.question ?? '')
  const [answer, setAnswer] = useState(card?.answer ?? '')
  const [error, setError] = useState('')

  function submit() {
    if (cloze) {
      try {
        save(makeClozeCards(deck.id, text.trim(), group, Date.now()))
      } catch (e) {
        setError(e instanceof Error ? e.message : 'متن جای خالی معتبر نیست.')
      }
      return
    }
    if (!question.trim() || !answer.trim()) return setError('هم سؤال و هم جواب را بنویس.')
    save([card ? { ...group[0], question: question.trim(), answer: answer.trim() }
      : newCard(deck.id, question, answer)])
  }

  return <Dialog title={card ? 'ویرایش کارت' : 'کارت جدید'} close={close}>
    <form onSubmit={e => { e.preventDefault(); submit() }} onChange={() => setError('')}>
      {!card && <div className="segmented">
        <button type="button" aria-pressed={!cloze} onClick={() => { setCloze(false); setError('') }}>پرسش و پاسخ</button>
        <button type="button" aria-pressed={cloze} onClick={() => { setCloze(true); setError('') }}>جای خالی</button>
      </div>}
      {cloze ? <>
        <label htmlFor="text">متن جای خالی</label>
        <textarea id="text" autoFocus rows={4} dir="auto" value={text} onChange={e => setText(e.target.value)}
          placeholder="پایتخت [[ایران]]، شهر [[تهران]] است." />
        <p className="muted">هر عبارت بین <bdi>[[ ]]</bdi> یک کارت می‌سازد. {card && 'با حذف کروشه‌ها، کارت همان عبارت حذف می‌شود.'}</p>
      </> : <>
        <label htmlFor="question">سؤال</label>
        <textarea id="question" autoFocus rows={3} dir="auto" value={question} onChange={e => setQuestion(e.target.value)} />
        <label htmlFor="answer">پاسخ</label>
        <textarea id="answer" rows={3} dir="auto" value={answer} onChange={e => setAnswer(e.target.value)} />
      </>}
      {error && <p className="bad" role="alert">{error}</p>}
      <div className="actions">
        <button type="button" className="button secondary" onClick={close}>انصراف</button>
        <button className="button primary">{card ? 'ذخیرهٔ تغییرات' : 'افزودن کارت'}</button>
      </div>
    </form>
  </Dialog>
}

export function Cards({ data, setData, deck, now }: {
  data: StudyData
  setData: Dispatch<SetStateAction<StudyData>>
  deck?: Deck
  now: number
}) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [editing, setEditing] = useState<Flashcard | null | undefined>()
  const [deleting, setDeleting] = useState<Flashcard | null>(null)
  const all = deck ? data.cards.filter(c => c.deckId === deck.id) : data.cards
  const shown = filterCards(all, query, status, now)
  const due = all.filter(c => c.dueAt <= now).length
  const next = all.reduce((min, card) => Math.min(min, card.dueAt), Infinity)
  const owners = new Map(data.decks.map(d => [d.id, d]))
  const owner = editing ? owners.get(editing.deckId) : deck

  function groupOf(card: Flashcard | null) {
    if (!card) return []
    if (!card.cloze) return [card]
    return all.filter(c => c.cloze?.groupId === card.cloze?.groupId)
      .sort((a, b) => (a.cloze?.index ?? 0) - (b.cloze?.index ?? 0))
  }

  return <>
    {deck && <a className="back" href="#home"><ArrowRight /> مجموعه‌ها</a>}
    <div className="page-heading row">
      <div>
        <h1>{deck?.name ?? 'همهٔ کارت‌ها'}</h1>
        <p className="muted">{fa(all.length)} کارت · {fa(due)} آمادهٔ مرور
          {!due && !!all.length && ' · نزدیک‌ترین مرور ' + when(next)}</p>
      </div>
      {deck && <div className="row actions-inline">
        {all.length > 0 && <>
          <a className="button secondary" href={'#quiz/' + encodeURIComponent(deck.id)}><PenLine /> آزمون نوشتاری</a>
          <a className="button secondary" href={'#study/' + encodeURIComponent(deck.id)}><BookOpen /> مطالعه</a>
        </>}
        <button className="button primary" onClick={() => setEditing(null)}><Plus /> کارت جدید</button>
      </div>}
    </div>

    {all.length ? <>
      <div className="filters">
        <div className="search"><Search />
          <input type="search" aria-label="جست‌وجو در سؤال و پاسخ" placeholder="جست‌وجو در سؤال و پاسخ…"
            value={query} onChange={e => setQuery(e.target.value)} />
        </div>
        <div className="segmented">
          {[['all', 'همه'], ['due', 'سررسیده'], ['later', 'موعد نرسیده']].map(([value, name]) =>
            <button key={value} aria-pressed={value === status} onClick={() => setStatus(value)}>{name}</button>)}
        </div>
      </div>
      {shown.length ? <div className="panel card-list">{shown.map(card =>
        <article className="card-row" key={card.id}>
          <div className="card-body">
            {!deck && <a className="deck-tag" href={deckLink(card.deckId)}>{owners.get(card.deckId)?.name}</a>}
            <h3 dir="auto">{card.question}</h3>
            <p dir="auto">{card.answer}</p>
          </div>
          <div className="card-time">
            <span className="badge">جعبهٔ {fa(card.box)}</span>
            <span className={card.dueAt <= now ? 'good' : 'muted'}>
              {card.dueAt <= now ? 'آمادهٔ مرور' : when(card.dueAt)}
            </span>
          </div>
          <div className="row tools">
            <button className="icon-btn" aria-label="ویرایش کارت" onClick={() => setEditing(card)}><Pencil /></button>
            <button className="icon-btn delete" aria-label="حذف کارت" onClick={() => setDeleting(card)}><Trash2 /></button>
          </div>
        </article>)}</div>
        : <Empty icon={<Search />} title="کارتی با این مشخصات پیدا نشد">
          <button className="text-btn" onClick={() => { setStatus('all'); setQuery('') }}>پاک کردن جست‌وجو و فیلتر</button>
        </Empty>}
    </> : <Empty icon={deck ? <FileQuestion /> : <Layers3 />} title={deck ? 'این مجموعه هنوز کارتی ندارد' : 'هنوز کارتی نساخته‌ای'}>
      {deck ? <p className="muted">با «کارت جدید» یک سؤال یا متن جای خالی اضافه کن.</p>
        : <a className="button primary" href="#home">رفتن به مجموعه‌ها</a>}
    </Empty>}

    {editing !== undefined && owner && <CardForm deck={owner} card={editing} group={groupOf(editing)}
      close={() => setEditing(undefined)} save={cards => {
        const previous = groupOf(editing)
        setData(prev => replaceCards(prev, previous, cards))
        setEditing(undefined)
        setQuery('')
        setStatus('all')
      }} />}
    {deleting && <Confirm title="حذف کارت" cancel={() => setDeleting(null)} accept={() => {
      const group = groupOf(deleting)
      const others = deleting.cloze ? removeClozeBlank(deleting, group) : []
      setData(prev => replaceCards(prev, group, others))
      setDeleting(null)
    }}>کارت «{deleting.question}» حذف شود؟ {deleting.cloze && 'بقیهٔ جای خالی‌ها حفظ می‌شوند.'}</Confirm>}
  </>
}
