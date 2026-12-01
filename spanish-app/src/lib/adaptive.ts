/**
 * Personalization: how strong each learned word is, which skills (vocabulary, listening,
 * sentences) are weak, and choosing practice so weak things come up more often.
 */
import type { Word } from './content'
import type { Exercise } from './exercises'
import type { Rng } from './random'
import type { CardState } from './srs'

export type Skill = 'vocab' | 'listening' | 'sentences' | 'conversation' | 'writing' | 'speaking'

export const SKILL_LABELS: Record<Skill, string> = {
  vocab: 'אוצר מילים',
  listening: 'הבנת הנשמע',
  sentences: 'בניית משפטים',
  conversation: 'שיחה',
  writing: 'כתיבה',
  speaking: 'דיבור',
}

/** Running accuracy per skill. Old results fade out so the numbers follow recent progress. */
export interface SkillStat {
  right: number
  total: number
}
export type SkillStats = Partial<Record<Skill, SkillStat>>

export const SKILL_DECAY = 0.97

/** The skill an exercise trains, or null for exercises that are not graded. */
export function skillOf(ex: Exercise): Skill | null {
  switch (ex.type) {
    case 'intro':
      return null
    case 'choice':
    case 'match':
      return 'vocab'
    case 'listen':
    case 'dictation':
      return 'listening'
    case 'build':
      return ex.listen ? 'listening' : 'sentences'
    case 'fill':
      return 'sentences'
    case 'typing':
      return 'writing'
    case 'speak':
      return 'speaking'
  }
}

export function recordSkill(stats: SkillStats, skill: Skill, correct: boolean): SkillStats {
  const s = stats[skill] ?? { right: 0, total: 0 }
  return {
    ...stats,
    [skill]: { right: s.right * SKILL_DECAY + (correct ? 1 : 0), total: s.total * SKILL_DECAY + 1 },
  }
}

/** Accuracy 0..1, or null with too little data. */
export function skillAccuracy(stats: SkillStats, skill: Skill): number | null {
  const s = stats[skill]
  if (!s || s.total < 3) return null
  return s.right / s.total
}

/** Practice weight for a skill: weak skills (low accuracy) get up to 2× more practice. */
export function skillWeight(stats: SkillStats, skill: Skill): number {
  const acc = skillAccuracy(stats, skill)
  return acc === null ? 1 : 0.5 + 1.5 * (1 - acc)
}

/** 0 (weak) .. 1 (strong) for a learned word, from its spaced-repetition state. */
export function wordStrength(card: CardState): number {
  const ease = Math.min(1, Math.max(0, (card.ease - 1.3) / (2.7 - 1.3)))
  const reps = Math.min(card.repetitions, 5) / 5
  const value = 0.55 * ease + 0.45 * reps - 0.12 * card.lapses
  return Math.min(1, Math.max(0, value))
}

export const WEAK_THRESHOLD = 0.45
export const STRONG_THRESHOLD = 0.75

/** Learned words from weakest to strongest. */
export function wordsByStrength(cards: Record<string, CardState>): { id: string; strength: number }[] {
  return Object.values(cards)
    .map((c) => ({ id: c.cardId, strength: wordStrength(c) }))
    .sort((a, b) => a.strength - b.strength || a.id.localeCompare(b.id))
}

export function weakWordIds(cards: Record<string, CardState>, limit: number): string[] {
  return wordsByStrength(cards)
    .filter((w) => w.strength < WEAK_THRESHOLD)
    .slice(0, limit)
    .map((w) => w.id)
}

export function strongWordIds(cards: Record<string, CardState>, limit = Infinity): string[] {
  return wordsByStrength(cards)
    .filter((w) => w.strength >= STRONG_THRESHOLD)
    .reverse()
    .slice(0, limit)
    .map((w) => w.id)
}

/**
 * Words for a personal practice session: mostly the weakest words, plus a few strong ones
 * to keep them fresh.
 */
export function practiceWordIds(cards: Record<string, CardState>, count: number, rng: Rng): string[] {
  const ranked = wordsByStrength(cards)
  const weakCount = Math.ceil(count * 0.7)
  const weak = ranked.slice(0, weakCount).map((w) => w.id)
  const rest = ranked.slice(weakCount)
  const strong: string[] = []
  const pool = [...rest]
  while (strong.length < count - weak.length && pool.length > 0) {
    const i = Math.floor(rng() * pool.length)
    strong.push(pool.splice(i, 1)[0].id)
  }
  return [...weak, ...strong]
}

/** Which exercise types train which skill (names used by the builders in exercises.ts). */
export const TYPE_SKILL: Record<string, Skill> = {
  'choice-es-he': 'vocab',
  'choice-he-es': 'vocab',
  listen: 'listening',
  'listen-build': 'listening',
  dictation: 'listening',
  build: 'sentences',
  fill: 'sentences',
  typing: 'writing',
  speak: 'speaking',
}

/**
 * Orders exercise types so weak skills come first more often (weighted random order).
 * Harder types for strong words: callers pass a different type list per word strength.
 */
export function weightedOrder(types: readonly string[], stats: SkillStats, rng: Rng): string[] {
  return types
    .map((t) => ({ t, key: Math.pow(rng(), 1 / skillWeight(stats, TYPE_SKILL[t] ?? 'vocab')) }))
    .sort((a, b) => b.key - a.key)
    .map((x) => x.t)
}

/** Word lists split for the "strengths" panel. */
export function strengthSummary(cards: Record<string, CardState>, wordsById: ReadonlyMap<string, Word>) {
  const ranked = wordsByStrength(cards)
  const pick = (ids: string[]) => ids.flatMap((id) => wordsById.get(id) ?? [])
  return {
    weak: pick(ranked.filter((w) => w.strength < WEAK_THRESHOLD).map((w) => w.id)),
    strong: pick(ranked.filter((w) => w.strength >= STRONG_THRESHOLD).map((w) => w.id).reverse()),
    total: ranked.length,
  }
}
