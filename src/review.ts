import type { Box, Flashcard, Session, StudyData } from './model.ts'

const nextBox: Record<Box, Box> = { 1: 2, 2: 3, 3: 4, 4: 5, 5: 5 }
const intervals: Record<Box, number> = { 1: 1, 2: 2, 3: 4, 4: 8, 5: 16 }

export function schedule(card: Flashcard, correct: boolean, practice: boolean, now: number): Flashcard {
  const box = correct ? nextBox[card.box] : 1
  const unit = practice ? 60_000 : 86_400_000
  return { ...card, box, dueAt: now + intervals[box] * unit }
}

export function dueCards(cards: Flashcard[], deckId: string, now: number) {
  return cards
    .filter(card => card.deckId === deckId && card.dueAt <= now)
    .sort((a, b) => a.dueAt - b.dueAt)
}

export function startSession(data: StudyData, deckId: string, timed: boolean, now: number, id: string): Session | null {
  if (data.session) return null
  const remaining = dueCards(data.cards, deckId, now).map(card => card.id)
  if (!remaining.length) return null

  return {
    id, deckId, timed, remaining, startedAt: now, revealed: false,
    correct: 0, wrong: 0, changed: 0, timedOut: 0,
  }
}

export type StudyResult = Session & { endedAt: number }
export type Action = 'correct' | 'wrong' | 'timeout' | 'undo' | 'redo'

// Keep only the affected card, so a long session doesn't retain a copy of the library per answer.
interface Turn {
  before: Flashcard
  after: Flashcard
  correct: boolean
}

export interface History {
  past: Turn[]
  future: Turn[]
}

export function emptyHistory(): History {
  return { past: [], future: [] }
}

export function reviewCard(data: StudyData, history: History, action: Action, cardId: string, now: number) {
  const { session, cards } = data
  if (!session || session.remaining[0] !== cardId) return null
  const { past, future } = history
  const undo = action === 'undo'
  let turn: Turn
  let nextHistory: History

  if (undo || action === 'redo') {
    const saved = (undo ? past : future).at(-1)
    if (session.timed || !saved || (!undo && saved.before.id !== cardId)) return null
    turn = saved
    nextHistory = undo
      ? { past: past.slice(0, -1), future: [...future, turn] }
      : { past: [...past, turn], future: future.slice(0, -1) }
  } else {
    if (action === 'timeout' ? !session.timed : !session.revealed) return null
    const before = cards.find(card => card.id === cardId)
    if (!before) return null
    const correct = action === 'correct'
    turn = { before, after: schedule(before, correct, data.settings.practice, now), correct }
    nextHistory = session.timed ? emptyHistory() : { past: [...past, turn], future: [] }
  }

  const step = undo ? -1 : 1
  const card = undo ? turn.before : turn.after
  const updated: Session = {
    ...session,
    remaining: undo ? [card.id, ...session.remaining] : session.remaining.slice(1),
    revealed: undo,
    correct: session.correct + (turn.correct ? step : 0),
    wrong: session.wrong + (turn.correct ? 0 : step),
    changed: session.changed + (turn.before.box === turn.after.box ? 0 : step),
    timedOut: session.timedOut + (action === 'timeout' ? 1 : 0),
  }
  return {
    cards: cards.map(item => item.id === card.id ? card : item),
    session: updated,
    history: updated.remaining.length ? nextHistory : emptyHistory(),
  }
}
