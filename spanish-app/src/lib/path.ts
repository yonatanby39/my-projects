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
