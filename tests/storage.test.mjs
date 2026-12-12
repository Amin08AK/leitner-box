import test from 'node:test'
import assert from 'node:assert/strict'
import { makeClozeCards } from '../src/cloze.ts'
import { loadData, parseBackup, saveData, STORAGE_KEY } from '../src/storage.ts'

const deck = { id: 'web', name: 'Web' }
const card = { id: 'q1', deckId: deck.id, question: '2 + 2', answer: '4', box: 1, dueAt: 0 }
const library = { decks: [deck], cards: [card] }
const data = {
  ...library, settings: { practice: true },
  session: {
    id: 's1', deckId: deck.id, remaining: [card.id], revealed: true, timed: true,
    startedAt: 100, correct: 1, wrong: 1, changed: 1, timedOut: 1,
  },
}

function mockStorage(t, stored) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: stored })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  })
}

test('round trip preserves settings, current card, revealed answer and counters', t => {
  const values = new Map()
  mockStorage(t, {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  })
  assert.equal(loadData().warning, '')
  assert.ok(saveData(data))
  assert.deepEqual(loadData(), { data, warning: '' })
  assert.deepEqual(parseBackup(values.get(STORAGE_KEY)), library)
  assert.throws(() => parseBackup('{"decks": []}'))
  assert.deepEqual(loadData().data, data)
})

test('a malformed record or missing box does not crash startup or trigger a write', t => {
  let raw = '{'
  let writes = 0
  mockStorage(t, { getItem: () => raw, setItem: () => writes++ })
  assert.ok(loadData().warning)
  raw = JSON.stringify({ ...data, cards: [{ ...card, box: undefined }] })
  assert.ok(loadData().warning)
  assert.equal(writes, 0)
})

test('invalid sessions do not erase otherwise valid cards', t => {
  let session
  mockStorage(t, { getItem: () => JSON.stringify({ ...data, session }) })
  for (const bad of [{ remaining: ['gone'] }, { remaining: ['q1', 'q1'] }, { timedOut: 2 }, { wrong: -1 }]) {
    session = { ...data.session, ...bad }
    const restored = loadData()
    assert.equal(restored.data.session, null)
    assert.deepEqual(restored.data.cards, [card])
    assert.ok(restored.warning)
  }
})

test('storage access and quota errors are reported without crashing', t => {
  mockStorage(t, {
    getItem() { throw new Error('denied') },
    setItem() { throw new Error('full') },
  })
  assert.ok(loadData().warning)
  assert.equal(saveData(data), false)
})

test('import trims deck names and rejects an ID that cannot be used in a link', () => {
  const parse = d => parseBackup(JSON.stringify({ decks: [d], cards: [] }))
  assert.equal(parse({ ...deck, name: '  Web  ' }).decks[0].name, 'Web')
  assert.throws(() => parse({ ...deck, id: '\ud800' }))
})

test('the restored queue must have been due in chronological order', t => {
  const cards = [card, { ...card, id: 'q2', dueAt: 50 }, { ...card, id: 'q3', dueAt: 101 }]
  let remaining
  mockStorage(t, { getItem: () => JSON.stringify({ ...data, cards, session: { ...data.session, remaining } }) })
  for (remaining of [['q2', 'q1'], ['q1', 'q3']]) {
    const recovered = loadData().data
    assert.equal(recovered.session, null)
    assert.deepEqual(recovered.cards, cards)
  }
})

test('backup validation rejects malformed records, duplicate names, IDs and orphan cards', () => {
  assert.throws(() => parseBackup('{'))
  const rejects = value => assert.throws(() => parseBackup(JSON.stringify(value)))
  rejects({ decks: [deck, { id: 'd2', name: ' web ' }], cards: [] })
  rejects({ decks: [deck, { id: deck.id, name: 'Math' }], cards: [] })
  rejects({ ...library, cards: [card, card] })
  for (const bad of [
    { box: 0 }, { box: 1.5 }, { box: 6 }, { box: '2' }, { answer: ' ' }, { dueAt: -1 },
    { dueAt: 9e15 }, { deckId: 'math' }, { id: '' }, { cloze: {} },
  ]) rejects({ ...library, cards: [{ ...card, ...bad }] })
})

test('a backup must contain a complete and consistent cloze group in any order', () => {
  const [a, b] = makeClozeCards(deck.id, '[[A]] + [[B]]', [], 0)
  const parse = cards => parseBackup(JSON.stringify({ decks: [deck], cards }))
  assert.deepEqual(parse([b, a]).cards, [b, a])
  assert.throws(() => parse([a]))
  assert.throws(() => parse([a, { ...b, answer: 'C' }]))
  assert.throws(() => parse([a, { ...b, cloze: a.cloze }]))
})
