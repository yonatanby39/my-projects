/**
 * Combine two copies of the learner's progress (this device and the cloud) without losing work.
 * Each piece keeps whichever side has more practice behind it. Settings stay as on this device.
 */
import type { CardState } from './srs'
import type { AppState, DailyLog } from './storage'

function newerCard(a: CardState, b: CardState): CardState {
  const ra = a.lastReviewed ?? ''
  const rb = b.lastReviewed ?? ''
  if (ra !== rb) return ra > rb ? a : b
  const wa = a.repetitions + a.lapses
  const wb = b.repetitions + b.lapses
  return wb > wa ? b : a
}

function mergeDaily(a: DailyLog, b: DailyLog): DailyLog {
  return {
    newWords: Math.max(a.newWords, b.newWords),
    reviews: Math.max(a.reviews, b.reviews),
    xp: Math.max(a.xp ?? 0, b.xp ?? 0),
  }
}

function mergeRecords<T>(a: Record<string, T>, b: Record<string, T>, pick: (x: T, y: T) => T): Record<string, T> {
  const out: Record<string, T> = { ...a }
  for (const [key, value] of Object.entries(b)) out[key] = key in out ? pick(out[key], value) : value
  return out
}

export function mergeStates(local: AppState, remote: AppState): AppState {
  const la = local.streak.lastActiveDate ?? ''
  const ra = remote.streak.lastActiveDate ?? ''
  const latest = ra > la || (ra === la && remote.streak.current > local.streak.current) ? remote.streak : local.streak
  return {
    ...local,
    cards: mergeRecords(local.cards, remote.cards, newerCard),
    daily: mergeRecords(local.daily, remote.daily, mergeDaily),
    streak: { ...latest, longest: Math.max(local.streak.longest, remote.streak.longest) },
    skillStats: mergeRecords(local.skillStats, remote.skillStats, (x, y) => (y && x && y.total > x.total ? y : x)),
    conversations: mergeRecords(local.conversations, remote.conversations, (x, y) => ({
      completed: Math.max(x.completed, y.completed),
      bestMistakes: Math.min(x.bestMistakes, y.bestMistakes),
    })),
    stories: mergeRecords(local.stories, remote.stories, (x, y) => ({
      completed: Math.max(x.completed, y.completed),
      bestCorrect: Math.max(x.bestCorrect, y.bestCorrect),
    })),
  }
}
