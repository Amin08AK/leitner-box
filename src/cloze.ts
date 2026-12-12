import type { Flashcard } from './model.ts'

const blankPattern = /\[\[([^\[\]]*)\]\]/g
const mask = '[…]'

export function clozeQuestions(text: string) {
  // Split keeps the captured answers at odd positions between the visible pieces.
  const parts = text.split(blankPattern)
  if (/\[\[\[|\]\]\]/.test(text) || parts.some(part => /\[\[|\]\]/.test(part))) {
    throw new Error('کروشه‌ها باید جفت باشند و داخل هم قرار نگیرند.')
  }
  if (parts.length === 1) throw new Error('دست‌کم یک عبارت را بین [[ و ]] بگذار.')

  for (let i = 1; i < parts.length; i += 2) {
    parts[i] = parts[i].trim()
    if (!parts[i]) throw new Error('بین کروشه‌ها باید پاسخی بنویسی.')
  }
  const questions = []
  for (let i = 1; i < parts.length; i += 2) {
    const question = parts.slice(0, i).join('') + mask + parts.slice(i + 1).join('')
    questions.push({ question, answer: parts[i] })
  }
  return questions
}

function commonStart(a: string, b: string) {
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  return i
}

// Equal answers can occur more than once. Compare the words on either side first.
function contextScore(first: string, second: string) {
  const [left, right] = first.split(mask)
  const [oldLeft, oldRight] = second.split(mask)
  const reverse = (s: string) => [...s].reverse().join('')
  return commonStart(reverse(left), reverse(oldLeft)) + commonStart(right, oldRight)
}

export function makeClozeCards(
  deckId: string, text: string, previous: Flashcard[], now: number,
): Flashcard[] {
  const blanks = clozeQuestions(text)
  const groupId = previous[0]?.cloze?.groupId ?? crypto.randomUUID()
  const matches = new Map<number, Flashcard>()
  const unused = new Set(previous)
  const candidates = blanks.flatMap(({ question, answer }, index) =>
    previous.filter(card => card.answer === answer).map(card => ({
      index, card, score: contextScore(question, card.question),
    })),
  )

  for (const { index, card } of candidates.sort((a, b) => b.score - a.score)) {
    if (!matches.has(index) && unused.delete(card)) matches.set(index, card)
  }

  // A single correction in place, with no insertion or deletion.
  if (blanks.length === previous.length && unused.size === 1) {
    const [card] = unused
    const index = card.cloze?.index
    if (index !== undefined && !matches.has(index) && blanks[index].question === card.question) {
      matches.set(index, card)
    }
  }

  return blanks.map(({ question, answer }, index) => {
    const old = matches.get(index)
    return {
      id: old?.id ?? crypto.randomUUID(), deckId, question, answer,
      box: old?.box ?? 1, dueAt: old?.dueAt ?? now,
      cloze: { groupId, text, index },
    }
  })
}

export function removeClozeBlank(card: Flashcard, group: Flashcard[]): Flashcard[] {
  const target = card.cloze
  const others = group.filter(item => item.id !== card.id)
  if (!target || !others.length) return others
  let index = 0
  const text = target.text.replace(blankPattern, (match, answer: string) =>
    index++ === target.index ? answer.trim() : match,
  )
  return makeClozeCards(card.deckId, text, others, card.dueAt)
}
