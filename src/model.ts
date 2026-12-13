export type Box = 1 | 2 | 3 | 4 | 5

export interface Deck {
  readonly id: string
  name: string
}

interface Cloze {
  readonly groupId: string
  text: string
  index: number
}

export interface Flashcard {
  readonly id: string
  deckId: string
  question: string
  answer: string
  box: Box
  dueAt: number
  cloze?: Cloze
}

export interface Session {
  readonly id: string
  readonly deckId: string
  remaining: readonly string[]
  revealed: boolean
  readonly timed: boolean
  readonly startedAt: number
  correct: number
  wrong: number
  changed: number
  timedOut: number
}

export interface StudyResult extends Session {
  readonly endedAt: number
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
