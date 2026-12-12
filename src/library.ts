import type { Deck, Flashcard, StudyData } from './model.ts'

export function nameError(decks: Deck[], name: string, except?: string) {
  const clean = name.trim().toLowerCase()
  if (!clean) return 'نامی برای مجموعه بنویس.'
  if (decks.some(d => d.id !== except && d.name.trim().toLowerCase() === clean)) {
    return 'این نام را قبلاً برای یک مجموعه استفاده کرده‌ای.'
  }
  return ''
}

export function newCard(deckId: string, question: string, answer: string): Flashcard {
  return {
    id: crypto.randomUUID(), deckId, question: question.trim(), answer: answer.trim(),
    box: 1, dueAt: Date.now(),
  }
}

export function removeDeck(data: StudyData, deckId: string): StudyData {
  return {
    ...data,
    decks: data.decks.filter(d => d.id !== deckId),
    cards: data.cards.filter(c => c.deckId !== deckId),
    session: data.session?.deckId === deckId ? null : data.session,
  }
}

// A cloze edit can remove some cards and add others. Only keep IDs from the original queue.
export function replaceCards(data: StudyData, old: Flashcard[], next: Flashcard[]): StudyData {
  const replaced = new Set(old.map(c => c.id))
  const cards = data.cards.filter(c => !replaced.has(c.id)).concat(next)
  const { session } = data
  if (!session || !session.remaining.some(id => replaced.has(id))) return { ...data, cards }

  const available = new Set(cards.map(c => c.id))
  const remaining = session.remaining.filter(id => available.has(id))
  const revealed = session.revealed && remaining[0] === session.remaining[0]
  return {
    ...data, cards,
    session: remaining.length ? { ...session, remaining, revealed } : null,
  }
}

export function filterCards(cards: Flashcard[], query: string, status: string, now: number) {
  const text = query.trim().toLowerCase()
  return cards.filter(card => {
    const matches = card.question.toLowerCase().includes(text) || card.answer.toLowerCase().includes(text)
    return matches && (status === 'all' || (card.dueAt <= now) === (status === 'due'))
  })
}
