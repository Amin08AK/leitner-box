import test from 'node:test'
import assert from 'node:assert/strict'
import { filterCards, nameError, newCard, removeDeck, replaceCards } from '../src/library.ts'
import { startSession } from '../src/review.ts'

function example() {
  const decks = [{ id: 'a', name: 'Web' }, { id: 'b', name: 'Geography' }]
  const cards = [
    { ...newCard('a', '  REACT  ', 'A UI library'), dueAt: 10 },
    { ...newCard('a', 'Which library?', 'React'), dueAt: 20 },
    { ...newCard('b', 'Capital of Iran', 'Tehran'), dueAt: 30 },
  ]
  const data = { decks, cards, session: null, settings: { practice: false } }
  return { ...data, session: startSession(data, 'a', false, 25, 's') }
}

test('names ignore case and surrounding whitespace except on the deck itself', () => {
  const { decks } = example()
  assert.ok(nameError(decks, '   '))
  assert.ok(nameError(decks, ' weB '))
  assert.equal(nameError(decks, 'Web', 'a'), '')
})

test('combining text and status filters never replaces the source array', () => {
  const { cards } = example()
  assert.equal(cards[0].question, 'REACT')
  assert.equal(cards[0].box, 1)
  assert.deepEqual(filterCards(cards, 'rEaCt', 'due', 10), [cards[0]])
  assert.deepEqual(filterCards(cards, 'rEaCt', 'later', 10), [cards[1]])
  assert.equal(filterCards(cards, '', 'all', 10).length, 3)
})

test('deleting a deck removes its session and leaves the other deck intact', () => {
  const data = example()
  assert.equal(removeDeck(data, 'b').session, data.session)
  const next = removeDeck(data, 'a')
  assert.equal(next.session, null)
  assert.deepEqual(next.cards, [data.cards[2]])
  assert.deepEqual(next.decks, [data.decks[1]])
})

test('removing the current card hides the next answer and clears an empty queue', () => {
  const data = example()
  data.session.revealed = true
  const next = replaceCards(data, [data.cards[0]], [])
  assert.deepEqual(next.session.remaining, [data.cards[1].id])
  assert.equal(next.session.revealed, false)
  assert.equal(replaceCards(next, [data.cards[1]], []).session, null)
})
