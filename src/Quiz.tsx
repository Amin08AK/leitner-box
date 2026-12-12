import { useState } from 'react'
import { fa } from './format'
import type { Deck, Flashcard } from './model'

interface QuizProps {
  deck: Deck
  cards: Flashcard[]
  onExit: () => void
}

export function Quiz({ deck, cards: initialCards, onExit }: QuizProps) {
  const [cards] = useState(initialCards)
  const [index, setIndex] = useState(0)
  const [draft, setDraft] = useState('')
  const [answers, setAnswers] = useState<string[]>([])
  const card = cards[index]
  const submitted = answers[index]

  if (!card) {
    const mistakes = answers
      .map((answer, i) => ({ answer, card: cards[i] }))
      .filter(({ answer, card }) => answer !== card.answer.trim())

    return (
      <section className="study-wrap stack">
        <h1 className="study-heading">نتیجهٔ آزمون «{deck.name}»</h1>
        <div className="panel study-card stack">
          <div className="row">
            <strong className="good">{fa(answers.length - mistakes.length)} درست</strong>
            <strong className="bad">{fa(mistakes.length)} غلط</strong>
          </div>
          {mistakes.length === 0 && <p>همهٔ پاسخ‌ها درست بود!</p>}
          {mistakes.map(({ answer, card }) => (
            <article key={card.id}>
              <h3 dir="auto">{card.question}</h3>
              <p>پاسخ شما <bdi className="bad">{answer}</bdi></p>
              <p>پاسخ درست <bdi className="good">{card.answer}</bdi></p>
            </article>
          ))}
          <div className="row">
            <button className="button primary" autoFocus onClick={() => {
              setAnswers([])
              setIndex(0)
            }}>آزمون دوباره</button>
            <button className="button secondary" onClick={onExit}>بازگشت به مجموعه</button>
          </div>
        </div>
      </section>
    )
  }

  const correct = submitted === card.answer.trim()
  return (
    <section className="study-wrap stack">
      <div className="study-heading row">
        <h1>آزمون نوشتاری «{deck.name}»</h1>
        <button className="button secondary" onClick={onExit}>خروج از آزمون</button>
      </div>
      <div className="panel study-card stack" key={card.id}>
        <p className="muted">سؤال {fa(index + 1)} از {fa(cards.length)}</p>
        <h2 dir="auto">{card.question}</h2>
        {submitted === undefined ? (
          <form className="stack" onSubmit={event => {
            event.preventDefault()
            if (draft.trim()) setAnswers([...answers, draft.trim()])
          }}>
            <label htmlFor="quiz-answer">پاسخ شما</label>
            <textarea id="quiz-answer" dir="auto" autoFocus required rows={3}
              value={draft} onChange={event => setDraft(event.target.value)}
              onKeyDown={event => {
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault()
                  event.currentTarget.form?.requestSubmit()
                }
              }}
            />
            <small className="muted">برای رفتن به خط بعد از <bdi>Shift + Enter</bdi> استفاده کنید.</small>
            <button className="button primary" disabled={!draft.trim()}>ثبت پاسخ</button>
          </form>
        ) : (
          <>
            <div role="status">
              <strong className={correct ? 'good' : 'bad'}>{correct ? 'درست بود' : 'اشتباه بود'}</strong>
              {!correct && <p>پاسخ شما <bdi>{submitted}</bdi></p>}
              <p>پاسخ درست <bdi className="good">{card.answer}</bdi></p>
            </div>
            <button className="button primary" autoFocus onClick={event => {
              if (event.detail > 1) return
              setDraft('')
              setIndex(index + 1)
            }}>
              {index + 1 === cards.length ? 'دیدن نتیجه' : 'سؤال بعدی'}
            </button>
          </>
        )}
      </div>
    </section>
  )
}
