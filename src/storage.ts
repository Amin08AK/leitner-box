import { clozeQuestions } from './cloze.ts'
import type { Deck, Flashcard, Library, Session, StudyData } from './model.ts'

export const STORAGE_KEY = 'varagh.v1'

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function nonempty(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function count(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function timestamp(value: unknown): value is number {
  return count(value) && Number.isFinite(new Date(value).getTime())
}

function isDeck(value: unknown): value is Deck {
  // Deck IDs go into the URL. An unpaired surrogate would break encodeURIComponent.
  return isObject(value) && nonempty(value.id) && !/[\uD800-\uDFFF]/u.test(value.id) && nonempty(value.name)
}

function isCard(value: unknown): value is Flashcard {
  if (!isObject(value) || !nonempty(value.id) || !nonempty(value.deckId)
    || !nonempty(value.question) || !nonempty(value.answer)
    || !count(value.box) || value.box < 1 || value.box > 5 || !timestamp(value.dueAt)) {
    return false
  }
  const { cloze } = value
  return cloze === undefined || (isObject(cloze) && nonempty(cloze.groupId)
    && nonempty(cloze.text) && count(cloze.index))
}

function validGroups(cards: Flashcard[]) {
  const groups = new Map<string, Flashcard[]>()
  for (const card of cards) {
    if (!card.cloze) continue
    const { groupId } = card.cloze
    const group = groups.get(groupId) ?? []
    group.push(card)
    groups.set(groupId, group)
  }
  for (const group of groups.values()) {
    const { cloze, deckId } = group[0]
    if (!cloze) return false
    const blanks = clozeQuestions(cloze.text)
    if (blanks.length !== group.length) return false
    const seen = new Set<number>()
    for (const card of group) {
      if (card.deckId !== deckId || card.cloze?.text !== cloze.text) return false
      const { index } = card.cloze
      const blank = blanks[index]
      if (!blank || seen.has(index) || card.question !== blank.question || card.answer !== blank.answer) {
        return false
      }
      seen.add(index)
    }
  }
  return true
}

function readLibrary(value: unknown): Library {
  if (!isObject(value) || !Array.isArray(value.decks) || !value.decks.every(isDeck)
    || !Array.isArray(value.cards) || !value.cards.every(isCard)) {
    throw new Error('اطلاعات مجموعه‌ها یا کارت‌ها ناقص است.')
  }
  const { cards } = value
  const decks = value.decks.map(d => ({ id: d.id, name: d.name.trim() }))
  const deckIds = new Set(decks.map(deck => deck.id))
  const names = new Set(decks.map(deck => deck.name.toLowerCase()))
  if (deckIds.size !== decks.length || names.size !== decks.length) {
    throw new Error('نام یا شناسهٔ مجموعه تکراری است.')
  }
  if (new Set(cards.map(card => card.id)).size !== cards.length
    || cards.some(card => !deckIds.has(card.deckId))) {
    throw new Error('شناسهٔ کارت تکراری است یا مجموعهٔ آن پیدا نشد.')
  }
  if (!validGroups(cards)) throw new Error('کارت‌های جای خالی با متن اصلی مطابقت ندارند.')
  return { decks, cards }
}

export function parseBackup(text: string): Library {
  let value: unknown
  try {
    value = JSON.parse(text.trim())
  } catch {
    throw new Error('فایل JSON خوانا نیست. یک خروجی سالم از ورق انتخاب کن.')
  }
  return readLibrary(value)
}

function isSession(value: unknown, cards: Flashcard[]): value is Session {
  if (!isObject(value) || !nonempty(value.id) || !nonempty(value.deckId)
    || typeof value.revealed !== 'boolean' || typeof value.timed !== 'boolean'
    || !timestamp(value.startedAt) || !count(value.correct) || !count(value.wrong)
    || !count(value.changed) || value.changed > value.correct + value.wrong
    || !count(value.timedOut) || value.timedOut > value.wrong
    || (!value.timed && value.timedOut !== 0)) return false

  const { deckId, remaining, startedAt } = value
  if (!Array.isArray(remaining) || !remaining.length) return false
  const due = new Map(cards.filter(c => c.deckId === deckId).map(c => [c.id, c.dueAt]))
  let previous = 0
  for (const id of remaining) {
    if (!nonempty(id)) return false
    const time = due.get(id)
    if (time === undefined || time > startedAt || time < previous) return false
    previous = time
    due.delete(id)
  }
  return true
}

export function loadData(): { data: StudyData; warning: string } {
  const data: StudyData = { decks: [], cards: [], settings: { practice: false }, session: null }
  let warning = ''
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw === null) return { data, warning }
    const value: unknown = JSON.parse(raw)
    const library = readLibrary(value)
    if (isObject(value)) {
      data.decks = library.decks
      data.cards = library.cards
      if (isObject(value.settings) && typeof value.settings.practice === 'boolean') {
        data.settings.practice = value.settings.practice
      }
      if (isSession(value.session, data.cards)) data.session = value.session
      else if (value.session != null) warning = 'کارت‌ها بازیابی شدند ولی جلسهٔ قبلی قابل ادامه نیست.'
    }
  } catch {
    warning = 'خواندن اطلاعات مرورگر ممکن نشد. اگر فایل پشتیبان داری، آن را در تنظیمات وارد کن.'
  }
  return { data, warning }
}

export function saveData(data: StudyData): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}
