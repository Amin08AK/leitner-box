import test from 'node:test'
import assert from 'node:assert/strict'
import { makeClozeCards, removeClozeBlank } from '../src/cloze.ts'

const create = text => makeClozeCards('cities', text, [], 100)
const promote = (card, i) => ({ ...card, box: 2 + i, dueAt: 1000 + i })
const state = card => [card.id, card.box, card.dueAt]

test('one question per blank, with all other answers visible', () => {
  const [a, b] = create('[[ تهران ]] و [[شیراز]]')
  assert.equal(a.question, '[…] و شیراز')
  assert.equal(b.question, 'تهران و […]')
  assert.equal(a.answer, 'تهران')
  assert.equal(b.answer, 'شیراز')
  assert.notEqual(a.id, b.id)
  assert.equal(a.cloze.groupId, b.cloze.groupId)
  assert.equal(a.box, 1)
  assert.equal(b.dueAt, 100)
})

test('plain text, missing delimiters, empty and nested answers are rejected', () => {
  for (const text of ['', 'a', '[[a]', '[[  ]]', '[[a [[b]] c]]', '[[a]] [[b', '[[[a]]]', '[[a]] ]]']) {
    assert.throws(() => create(text), Error, text)
  }
})

test('insertion, deletion and reordering keep the schedule of surviving answers', () => {
  const old = create('[[الف]] [[ب]] [[ج]]').map(promote)
  const next = makeClozeCards('cities', '[[د]] و [[ج]] و [[الف]]', old, 200)
  assert.deepEqual(state(next[2]), state(old[0]))
  assert.deepEqual(state(next[1]), state(old[2]))
  assert.deepEqual([next[0].box, next[0].dueAt], [1, 200])
  assert.ok(!next.some(card => card.id === old[1].id))
})

test('context distinguishes identical answers even if a duplicate is added at the start', () => {
  const old = create('نام اول [[علی]]، نام دوم [[علی]]').map(promote)
  const next = makeClozeCards('cities', 'دوست [[علی]]، نام اول [[علی]]، نام دوم [[علی]]', old, 200)
  assert.deepEqual(next.slice(1).map(state), old.map(state))
  assert.equal(next[0].box, 1)
  const shortened = makeClozeCards('cities', 'نام دوم [[علی]]', old, 300)
  assert.deepEqual(state(shortened[0]), state(old[1]))
})

test('editing a typo and unwrapping one blank leave other schedules intact', () => {
  const old = create('[[تهران]] و [[تهران]] و [[تبیز]]').map(promote)
  const next = makeClozeCards('cities', '[[تهران]] و [[تهران]] و [[تبریز]]', old, 200)
  assert.deepEqual(next.map(state), old.map(state))
  const remaining = removeClozeBlank(next[0], next)
  assert.deepEqual(remaining.map(state), old.slice(1).map(state))
  assert.equal(remaining[0].cloze.text, 'تهران و [[تهران]] و [[تبریز]]')
  assert.equal(remaining[0].cloze.index, 0)
  assert.deepEqual(removeClozeBlank(remaining[0], [remaining[0]]), [])
})

test('moving the brackets to another word is not a typo correction', () => {
  const old = create('[[تهران]] و شیراز').map(promote)
  const [next] = makeClozeCards('cities', 'تهران و [[شیراز]]', old, 200)
  assert.notEqual(next.id, old[0].id)
  assert.deepEqual([next.box, next.dueAt], [1, 200])
})
