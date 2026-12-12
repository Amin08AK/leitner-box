export type Box = 1 | 2 | 3 | 4 | 5

export interface Deck {
  id: string
  name: string
}

export interface Flashcard {
  id: string
  deckId: string
  question: string
  answer: string
  box: Box
  dueAt: number
  cloze?: { groupId: string; text: string; index: number }
}

export interface Session {
  id: string
  deckId: string
  remaining: string[]
  revealed: boolean
  timed: boolean
  startedAt: number
  correct: number
  wrong: number
  changed: number
  timedOut: number
}

export interface Settings {
  practice: boolean
}

export interface Library {
  decks: Deck[]
  cards: Flashcard[]
}

export interface StudyData extends Library {
  settings: Settings
  session: Session | null
}
