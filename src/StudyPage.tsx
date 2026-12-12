import { useState } from 'react'
import { ArrowRight, BookOpen, Check, CircleCheck, Eye, PenLine, Redo2, Timer, Undo2, X } from 'lucide-react'
import { duration, fa, when } from './format'
import { dueCards, type StudyResult } from './review'
import { deckLink, Empty } from './shared'
import type { Deck, StudyData } from './model'
import type { Study } from './useStudy'

function Summary({ result, close }: { result: StudyResult; close: () => void }) {
  const { correct, wrong, changed, timedOut, timed, startedAt, endedAt, remaining } = result
  const answered = correct + wrong
  return <section className="study-wrap panel study-card stack">
    <CircleCheck size={52} className="good" />
    <h1>نتیجهٔ مطالعه</h1>
    <p>{answered ? fa(100 * correct / answered) + '٪ پاسخ درست' : 'پاسخی ثبت نشد.'}</p>
    <dl className="results">
      <div><dt>درست</dt><dd className="good">{fa(correct)}</dd></div>
      <div><dt>غلط</dt><dd className="bad">{fa(wrong)}</dd></div>
      {timed && <div><dt>از این تعداد، اتمام وقت</dt><dd>{fa(timedOut)}</dd></div>}
      <div><dt>کارت با تغییر جعبه</dt><dd>{fa(changed)}</dd></div>
      <div><dt>مدت جلسه</dt><dd>{duration(endedAt - startedAt)}</dd></div>
    </dl>
    {remaining.length > 0 && <p className="muted">{fa(remaining.length)} کارت بی‌پاسخ ماند. موعد آن‌ها تغییری نکرد.</p>}
    <div className="row actions-inline">
      <button className="button primary" onClick={close}>مطالعهٔ دوباره</button>
      <a className="button secondary" href={deckLink(result.deckId)} onClick={close}>دیدن کارت‌ها</a>
    </div>
  </section>
}

function ActiveStudy({ data, study }: { data: StudyData; study: Study }) {
  const { session } = data
  const card = data.cards.find(c => c.id === session?.remaining[0])
  if (!session || !card) return null
  const { correct, wrong, remaining, timed, revealed } = session
  const done = correct + wrong
  const total = done + remaining.length

  return <section className="study-wrap stack">
    <div className="row study-heading">
      <h1>{data.decks.find(d => d.id === session.deckId)?.name}</h1>
      <button className="text-btn" onClick={study.finish}>پایان زودتر</button>
    </div>
    <div>
      <div className="row progress-label">
        <span>کارت {fa(done + 1)} از {fa(total)}</span>
        <span className="good">{fa(correct)} درست</span>
        <span className="bad">{fa(wrong)} غلط</span>
      </div>
      <progress value={done} max={total} aria-label="پیشرفت مطالعه" />
    </div>
    <div className="panel study-card stack" key={card.id}>
      <div className="row">
        <span className="badge">جعبهٔ {fa(card.box)}</span>
        {timed && <strong role="timer" className={'timer' + (study.seconds <= 5 ? ' urgent' : '')}>
          <Timer /> {fa(study.seconds)} ثانیه
        </strong>}
      </div>
      <div className="prompt" aria-live="polite">
        <h2 dir="auto">{card.cloze && revealed
          ? card.cloze.text.replace(/\[\[([^\[\]]+)\]\]/g, '$1') : card.question}</h2>
        {revealed && <div className="solution"><small>پاسخ</small><p dir="auto">{card.answer}</p></div>}
      </div>
      {revealed ? <div className="grading">
        <button className="button primary" onClick={e => { if (e.detail <= 1) study.answer(true) }}><Check /> بلد بودم</button>
        <button className="button negative" onClick={e => { if (e.detail <= 1) study.answer(false) }}><X /> بلد نبودم</button>
      </div> : <button className="button primary" onClick={e => { if (e.detail <= 1) study.reveal() }}><Eye /> نمایش پاسخ</button>}
    </div>
    {!timed && <div className="row history">
      <button className="text-btn" disabled={!study.canUndo} onClick={study.undo}><Undo2 /> بازگرداندن پاسخ</button>
      <button className="text-btn" disabled={!study.canRedo} onClick={study.redo}>اعمال دوباره <Redo2 /></button>
    </div>}
  </section>
}

export function StudyPage({ data, study, deck, now }: {
  data: StudyData
  study: Study
  deck?: Deck
  now: number
}) {
  const [timed, setTimed] = useState(false)
  if (data.session) return <ActiveStudy data={data} study={study} />
  if (study.result && (!deck || deck.id === study.result.deckId) &&
      data.decks.some(d => d.id === study.result?.deckId)) {
    return <Summary result={study.result} close={study.clearResult} />
  }

  return <section className="study-wrap stack">
    {deck && <a className="back" href={deckLink(deck.id)}><ArrowRight /> بازگشت به کارت‌ها</a>}
    <h1>{deck ? deck.name : 'جلسهٔ مطالعه'}</h1>
    {!data.decks.length ? <Empty icon={<BookOpen />} title="برای مطالعه یک مجموعه بساز">
      <a className="button primary" href="#home">رفتن به مجموعه‌ها</a>
    </Empty> : <>
      <div className="segmented">
        <button aria-pressed={!timed} onClick={() => setTimed(false)}><BookOpen /> عادی</button>
        <button aria-pressed={timed} onClick={() => setTimed(true)}><Timer /> زمان‌دار</button>
      </div>
      <p className="muted">{timed ? 'برای هر کارت ۱۵ ثانیه وقت داری. تمام شدن وقت یک پاسخ غلط حساب می‌شود.'
        : 'کارت‌ها را از قدیمی‌ترین موعد مرور می‌کنی. بعد از دیدن پاسخ، مشخص کن آن را بلد بودی یا نه.'}</p>
      {(deck ? [deck] : data.decks).map(d => {
        const ready = dueCards(data.cards, d.id, now)
        const cards = data.cards.filter(c => c.deckId === d.id)
        const next = cards.reduce((min, card) => Math.min(min, card.dueAt), Infinity)
        return <article className="panel select-deck stack" key={d.id}>
          <div className="row">
            <div>
              <h2><a href={deckLink(d.id)}>{d.name}</a></h2>
              <p className="muted">{ready.length ? fa(ready.length) + ' کارت آمادهٔ مرور'
                : cards.length ? 'نزدیک‌ترین مرور ' + when(next) : 'هنوز کارتی ندارد.'}</p>
            </div>
            {cards.length ? <button className="button primary" disabled={!ready.length}
              onClick={() => study.start(d.id, timed)}>شروع جلسه</button>
              : <a className="button secondary" href={deckLink(d.id)}>افزودن کارت</a>}
          </div>
          {cards.length > 0 && <a className="text-btn" href={'#quiz/' + encodeURIComponent(d.id)}><PenLine /> آزمون نوشتاری از همهٔ کارت‌ها</a>}
        </article>
      })}
    </>}
  </section>
}
