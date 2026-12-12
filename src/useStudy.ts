import { useEffectEvent, useLayoutEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import type { StudyData } from './model.ts'
import { emptyHistory, reviewCard, startSession, type Action, type StudyResult } from './review.ts'

const limit = 15

export function useStudy(data: StudyData, setData: Dispatch<SetStateAction<StudyData>>) {
  const { session, cards } = data
  const sessionId = session?.id
  const cardId = session?.remaining[0]
  const timed = session?.timed
  const [result, setResult] = useState<StudyResult | null>(null)
  const [saved, setSaved] = useState({ cards, sessionId, history: emptyHistory() })
  const history = saved.cards === cards && saved.sessionId === sessionId ? saved.history : emptyHistory()
  const [seconds, setSeconds] = useState(limit)
  const deadline = useRef(0)

  // A click and a timer tick may both arrive before React commits the next card.
  const active = useRef(session)
  useLayoutEffect(() => { active.current = session }, [session])

  function start(deckId: string, timed: boolean) {
    if (active.current) return
    const next = startSession(data, deckId, timed, Date.now(), crypto.randomUUID())
    if (!next) return
    active.current = next
    setResult(null)
    setData({ ...data, session: next })
  }

  function advance(action: Action | 'reveal' | 'finish') {
    if (!session || !cardId || active.current !== session) return
    const now = Date.now()
    const ending = action === 'finish'
    if (timed && now >= deadline.current) action = 'timeout'

    if (action === 'reveal') {
      if (session.revealed) return
      active.current = { ...session, revealed: true }
      setData({ ...data, session: active.current })
      return
    }

    let updated = { cards, session, history }
    if (action !== 'finish') {
      const step = reviewCard(data, history, action, cardId, now)
      if (!step) return
      updated = step
    }
    const done = ending || !updated.session.remaining.length
    if (done) setResult({ ...updated.session, endedAt: now })
    active.current = done ? null : updated.session
    setData({ ...data, cards: updated.cards, session: active.current })
    setSaved({ cards: updated.cards, sessionId, history: done ? emptyHistory() : updated.history })
  }

  const tick = useEffectEvent(() => {
    const left = Math.ceil((deadline.current - Date.now()) / 1000)
    if (left <= 0) advance('timeout')
    else setSeconds(left)
  })

  // Revealing the answer doesn't change either ID, so the same deadline still applies.
  useLayoutEffect(() => {
    if (!timed || !cardId) return
    deadline.current = Date.now() + limit * 1000
    setSeconds(limit)
    const timer = window.setInterval(tick, 100)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [sessionId, cardId, timed])

  return {
    start,
    reveal: () => advance('reveal'),
    answer: (correct: boolean) => advance(correct ? 'correct' : 'wrong'),
    finish: () => advance('finish'),
    undo: () => advance('undo'),
    redo: () => advance('redo'),
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    seconds, result,
    clearResult: () => setResult(null),
  }
}

export type Study = ReturnType<typeof useStudy>
