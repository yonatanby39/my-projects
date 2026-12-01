/**
 * The learning path: units (topics) in order, each unlocked once the previous one is
 * mostly learned. Learners with a base start at level 2; basic units stay open on the side.
 */
import type { Topic, Word } from './content'
import type { CardState } from './srs'

export const UNLOCK_SHARE = 0.6

export interface Unit {
  topic: Topic
  learned: number
  total: number
  unlocked: boolean
  complete: boolean
  /** Part of the optional "basics" group (when skipping basics). */
  basic: boolean
}

export function buildPath(
  topics: readonly Topic[],
  words: readonly Word[],
  cards: Record<string, CardState>,
  skipBasics: boolean,
): { main: Unit[]; basics: Unit[] } {
  const stat = (t: Topic) => {
    const ws = words.filter((w) => w.topic === t.id)
    return { learned: ws.filter((w) => cards[w.id]).length, total: ws.length }
  }
  const sorted = [...topics].sort((a, b) => a.level - b.level || a.order - b.order)
  const mainTopics = skipBasics ? sorted.filter((t) => t.level > 1) : sorted
  const basicTopics = skipBasics ? sorted.filter((t) => t.level === 1) : []

  const main: Unit[] = []
  mainTopics.forEach((topic, i) => {
    const { learned, total } = stat(topic)
    const prev = main[i - 1]
    const unlocked = i === 0 || learned > 0 || (prev.unlocked && prev.learned >= prev.total * UNLOCK_SHARE)
    main.push({ topic, learned, total, unlocked, complete: learned >= total, basic: false })
  })
  const basics = basicTopics.map((topic) => {
    const { learned, total } = stat(topic)
    return { topic, learned, total, unlocked: true, complete: learned >= total, basic: true }
  })
  return { main, basics }
}

/** The unit to continue: first unlocked, unfinished unit on the main path, else any unfinished basic unit. */
export function currentUnit(path: { main: Unit[]; basics: Unit[] }): Unit | null {
  return path.main.find((u) => u.unlocked && !u.complete) ?? path.basics.find((u) => !u.complete) ?? null
}

/** Next unlearned words of a unit, in content order. */
export function nextWordsInUnit(topicId: string, words: readonly Word[], cards: Record<string, CardState>, count: number) {
  return words.filter((w) => w.topic === topicId && !cards[w.id]).slice(0, count)
}

/** New words a lesson takes from a unit of the other kind (vocabulary vs. phrases), for variety. */
export const LESSON_MIX = 2

/**
 * Words for the next lesson of a unit: mostly from that unit, plus a few from the next open unit
 * of the other kind, so a lesson mixes everyday words with phrases.
 */
export function lessonWords(
  topicId: string,
  topics: readonly Topic[],
  words: readonly Word[],
  cards: Record<string, CardState>,
  count: number,
  skipBasics: boolean,
): Word[] {
  const topic = topics.find((t) => t.id === topicId)
  const path = buildPath(topics, words, cards, skipBasics)
  const companion = [...path.main, ...path.basics].find(
    (u) => u.unlocked && !u.complete && u.topic.id !== topicId && u.topic.kind !== topic?.kind,
  )
  const own = nextWordsInUnit(topicId, words, cards, count)
  if (!companion) return own
  const extra = nextWordsInUnit(companion.topic.id, words, cards, count)
  const fromOwn = Math.max(count - LESSON_MIX, count - extra.length)
  const picked = own.slice(0, fromOwn)
  return [...picked, ...extra.slice(0, count - picked.length)]
}
