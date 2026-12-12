import assert from 'node:assert/strict'
import test from 'node:test'
import { dueCards, emptyHistory, reviewCard, schedule, startSession } from '../src/review.ts'

const now = 1_800_000_000_000
const card = { id: 'a', deckId: 'math', question: '2 + 2', answer: '4', box: 1, dueAt: now }

function library() {
  return {
    decks: [{ id: 'math', name: 'Math' }],
    cards: [card, { ...card, id: 'b', box: 5 }, { ...card, id: 'c', box: 3 }],
    settings: { practice: true },
    session: null,
  }
}

function open(timed = false) {
  const data = library()
  data.session = startSession(data, 'math', timed, now, 'session-1')
  return data
}

test('all ten transitions follow the destination box in days and in minutes', () => {
  for (const [from, to, interval] of [[1, 2, 2], [2, 3, 4], [3, 4, 8], [4, 5, 16], [5, 5, 16]]) {
    const original = Object.freeze({ ...card, box: from })
    for (const [practice, unit] of [[false, 86_400_000], [true, 60_000]]) {
      assert.deepEqual(schedule(original, true, practice, now), { ...card, box: to, dueAt: now + unit * interval })
      assert.deepEqual(schedule(original, false, practice, now), { ...card, box: 1, dueAt: now + unit })
    }
  }
})

test('only due cards in the chosen deck, oldest first, including the exact deadline', () => {
  const cards = [
    card, { ...card, id: 'b', dueAt: now - 1 }, { ...card, id: 'c', dueAt: now + 1 },
    { ...card, id: 'd', deckId: 'history' },
  ]
  assert.deepEqual(dueCards(cards, 'math', now).map(c => c.id), ['b', 'a'])
  assert.equal(cards[0], card)
  assert.equal(startSession(library(), 'math', false, now - 1, 'empty'), null)
  assert.equal(startSession(open(), 'math', false, now, 'second'), null)
})

test('a timeout before reveal counts once, and a stale click cannot grade the next card', () => {
  const data = open(true)
  assert.equal(reviewCard(data, emptyHistory(), 'correct', 'a', now), null)
  const step = reviewCard(data, emptyHistory(), 'timeout', 'a', now)
  assert.equal(step.session.wrong, 1)
  assert.equal(step.session.timedOut, 1)
  assert.equal(step.session.changed, 0)
  assert.equal(step.cards[0].dueAt, now + 60_000)
  assert.equal(step.cards[1], data.cards[1])
  assert.deepEqual(step.history, emptyHistory())
  const next = { ...data, ...step }
  assert.equal(reviewCard(next, step.history, 'timeout', 'a', now), null)
  assert.equal(reviewCard(next, step.history, 'undo', 'b', now), null)
})

test('undo restores the exact card and counts, redo preserves the original review time', () => {
  const data = open()
  data.session.revealed = true
  assert.equal(reviewCard(data, emptyHistory(), 'timeout', 'a', now), null)
  const first = reviewCard(data, emptyHistory(), 'correct', 'a', now)
  assert.equal(first.session.correct, 1)
  assert.equal(first.session.changed, 1)
  assert.equal(first.session.revealed, false)
  const undo = reviewCard({ ...data, ...first }, first.history, 'undo', 'b', now + 100)
  assert.deepEqual(undo.cards, data.cards)
  assert.deepEqual(undo.session, data.session)
  const redo = reviewCard({ ...data, ...undo }, undo.history, 'redo', 'a', now + 200)
  assert.deepEqual(redo, first)
  const different = reviewCard({ ...data, ...undo }, undo.history, 'wrong', 'a', now + 300)
  assert.equal(different.session.wrong, 1)
  assert.equal(different.history.future.length, 0)
})

test('a complete session counts actual moves and drops its history', () => {
  const data = open()
  let history = emptyHistory()
  for (const [id, grade] of [['a', 'correct'], ['b', 'correct'], ['c', 'wrong']]) {
    data.session.revealed = true
    const step = reviewCard(data, history, grade, id, now)
    data.cards = step.cards
    data.session = step.session
    history = step.history
  }
  assert.deepEqual(data.cards.map(c => c.box), [2, 5, 1])
  assert.equal(data.session.changed, 2)
  assert.equal(data.session.correct, 2)
  assert.equal(data.session.wrong, 1)
  assert.deepEqual(data.session.remaining, [])
  assert.deepEqual(history, emptyHistory())
})
